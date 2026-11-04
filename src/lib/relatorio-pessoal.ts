import { supabase } from '@/lib/supabase';
import { jsPDF } from 'jspdf';
import type { Venda, Cliente, Visita, Lead } from '@/types';

export interface ClienteRelatorio {
  nome: string;
  vendas: number;
  kg: number;
  valor: number;
}

export interface RelatorioPessoalPayload {
  userId: string;
  nome: string;
  username: string;
  mes: number;
  ano: number;
  mesChave: string;
  mesNome: string;
  geradoEm: string;

  // Clientes vendidos no mês
  clientes: ClienteRelatorio[];
  totalReais: number;
  totalKg: number;
  numVendas: number;
  numEmpresasVendidas: number;

  // Outras métricas
  novosClientes: number;
  visitasFeitas: number;

  // Financeiro (puxado do relatório do financeiro)
  salarioFixo: number;
  comissao: number;
  totalRecebido: number;

  // Prospecção
  prospeccaoRegistradas: number;   // empresas adicionadas ao quadro no mês
  prospeccaoResultados: number;    // empresas que importou resultado no mês
  progrediuParaLead: number;       // empresas progredidas para lead no mês
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// Extrai mês/ano de uma string ISO/Date sem depender de fuso horário
function mesAnoDeData(dataStr: string): { mes: number; ano: number } {
  if (!dataStr) return { mes: 0, ano: 0 };
  const partes = dataStr.split('T')[0].split('-');
  return { ano: parseInt(partes[0]), mes: parseInt(partes[1]) };
}

function doMes(dataStr: string, mes: number, ano: number): boolean {
  const { mes: m, ano: a } = mesAnoDeData(dataStr);
  return m === mes && a === ano;
}

/**
 * Busca remuneração (do Financeiro) + métricas de prospecção de um vendedor
 * para um determinado mês. Tabelas não-apagadas no reset mensal, então funcionam
 * também para meses passados.
 */
async function buscarFinanceiroEProspeccao(userId: string, mes: number, ano: number) {
  const mesChave = `${ano}-${String(mes).padStart(2, '0')}`;
  const inicio = `${mesChave}-01`;
  const fim = mes === 12 ? `${ano + 1}-01-01` : `${ano}-${String(mes + 1).padStart(2, '0')}-01`;

  // Remuneração (do relatório do financeiro)
  const { data: salRow } = await supabase
    .from('financeiro_salarios')
    .select('fixo, comissao')
    .eq('user_id', userId)
    .eq('mes_comissao', mesChave)
    .maybeSingle();
  const salarioFixo = Number(salRow?.fixo ?? 0);
  const comissao = Number(salRow?.comissao ?? 0);

  // Prospecção — registradas no mês
  const { count: prospeccaoRegistradas } = await supabase
    .from('prospeccao_empresas')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', userId)
    .gte('criado_em', inicio)
    .lt('criado_em', fim);

  // Prospecção — importou resultado no mês (resultado_em)
  const { count: prospeccaoResultados } = await supabase
    .from('prospeccao_empresas')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', userId)
    .in('status', ['sem_cadastro', 'inativa', 'ativa'])
    .gte('resultado_em', inicio)
    .lt('resultado_em', fim);

  // Progressões para lead no mês
  const { count: progrediuParaLead } = await supabase
    .from('prospeccao_progressoes')
    .select('id', { count: 'exact', head: true })
    .eq('usuario_id', userId)
    .gte('criado_em', inicio)
    .lt('criado_em', fim);

  return {
    salarioFixo,
    comissao,
    totalRecebido: salarioFixo + comissao,
    prospeccaoRegistradas: prospeccaoRegistradas ?? 0,
    prospeccaoResultados: prospeccaoResultados ?? 0,
    progrediuParaLead: progrediuParaLead ?? 0,
  };
}

/**
 * Monta o relatório individual de um vendedor para um determinado mês,
 * consultando vendas/clientes/visitas (passados via data) e financeiro/
 * prospecção/progressões (consultados no banco).
 */
export async function montarRelatorioPessoal(
  userId: string,
  nome: string,
  username: string,
  mes: number,
  ano: number,
  vendas: Venda[],
  clientes: Cliente[],
  visitas: Visita[],
  _leads: Lead[],
): Promise<RelatorioPessoalPayload> {
  const mesChave = `${ano}-${String(mes).padStart(2, '0')}`;

  // 1. Clientes vendidos no mês (agrupados por empresa)
  const vendasMes = vendas.filter(v => v.vendedorId === userId && doMes(v.dataEmissao, mes, ano));
  const mapa = new Map<string, ClienteRelatorio>();
  vendasMes.forEach(v => {
    const nomeEmp = v.clienteNome?.trim() || '—';
    const atual = mapa.get(nomeEmp) || { nome: nomeEmp, vendas: 0, kg: 0, valor: 0 };
    atual.vendas += 1;
    atual.kg += v.totalKg;
    atual.valor += v.valorTotal;
    mapa.set(nomeEmp, atual);
  });
  const clientesVendidos = Array.from(mapa.values()).sort((a, b) => b.valor - a.valor);

  // 2. Novos clientes abertos no mês
  const novosClientes = clientes.filter(
    c => c.responsavelId === userId && doMes(c.criadoEm, mes, ano),
  ).length;

  // 3. Visitas feitas (realizadas) no mês
  const visitasFeitas = visitas.filter(
    v => v.responsavelId === userId && doMes(v.data, mes, ano) && v.realizada,
  ).length;

  // 4–7. Financeiro + Prospecção (helper compartilhado)
  const fin = await buscarFinanceiroEProspeccao(userId, mes, ano);

  return {
    userId,
    nome,
    username,
    mes,
    ano,
    mesChave,
    mesNome: MESES[mes - 1],
    geradoEm: new Date().toISOString(),
    clientes: clientesVendidos,
    totalReais: vendasMes.reduce((s, v) => s + v.valorTotal, 0),
    totalKg: vendasMes.reduce((s, v) => s + v.totalKg, 0),
    numVendas: vendasMes.length,
    numEmpresasVendidas: clientesVendidos.length,
    novosClientes,
    visitasFeitas,
    ...fin,
  };
}

/**
 * Reconstrói o relatório individual a partir do relatório MENSAL agregado
 * (tabela `relatorios`), para meses passados cujos pedidos individuais já
 * foram consolidados (e os pedidos detalhados não existem mais). Os KPIs
 * (faturamento, volume, nº de vendas, novos clientes, visitas) vêm do
 * agregado por vendedor; a lista de empresas é o top-clientes daquele
 * vendedor (pode ser parcial — apenas os maiores do mês). A remuneração e
 * a prospecção vêm das tabelas que não são apagadas no reset.
 */
async function reconstruirDeRelatorioMensal(
  userId: string,
  nome: string,
  username: string,
  mes: number,
  ano: number,
): Promise<RelatorioPessoalPayload | null> {
  const mesChave = `${ano}-${String(mes).padStart(2, '0')}`;
  const { data: relRow } = await supabase
    .from('relatorios')
    .select('vendedores, top_clientes')
    .eq('mes', mes)
    .eq('ano', ano)
    .maybeSingle();
  if (!relRow) return null;

  const vendedores = (relRow.vendedores || []) as Array<{
    userId: string; nome: string; reais: number; kg: number;
    clientes: number; visitas: number; vendasFechadas: number;
  }>;
  const vend = vendedores.find(v => String(v.userId) === String(userId));
  if (!vend) return null;

  const topClientes = (relRow.top_clientes || []) as Array<{
    empresa: string; total: number; kg: number; vendedorNome: string;
  }>;
  const clientesDoVend = topClientes
    .filter(c => c.vendedorNome === nome)
    .map(c => ({
      nome: c.empresa,
      vendas: 0,
      kg: Number(c.kg) || 0,
      valor: Number(c.total) || 0,
    }));

  const fin = await buscarFinanceiroEProspeccao(userId, mes, ano);

  return {
    userId,
    nome,
    username,
    mes,
    ano,
    mesChave,
    mesNome: MESES[mes - 1],
    geradoEm: new Date().toISOString(),
    clientes: clientesDoVend,
    totalReais: Number(vend.reais) || 0,
    totalKg: Number(vend.kg) || 0,
    numVendas: Number(vend.vendasFechadas) || 0,
    numEmpresasVendidas: clientesDoVend.length,
    novosClientes: Number(vend.clientes) || 0,
    visitasFeitas: Number(vend.visitas) || 0,
    ...fin,
  };
}

/**
 * Ponto de entrada inteligente para obter o relatório individual de um mês.
 *
 * Como as vendas NÃO são mais apagadas no reset mensal, o histórico completo
 * de todos os meses continua disponível em `vendas`. Por isso SEMPRE
 * recalculamos o relatório ao vivo — assim o resultado inclui TODAS as vendas
 * do mês (dias 1 a 31, inclusive as dos dias 29-31 que antes ficavam de fora
 * quando o snapshot era congelado no dia 28).
 *
 * O snapshot salvo em `relatorios_pessoais` e o relatório mensal agregado
 * passam a ser usados apenas como fallback (quando não há vendas no mês e
 * ainda assim existem dados de remuneração/prospecção registrados).
 */
export async function obterRelatorioPessoal(
  userId: string,
  nome: string,
  username: string,
  mes: number,
  ano: number,
  vendas: Venda[],
  clientes: Cliente[],
  visitas: Visita[],
  leads: Lead[],
): Promise<RelatorioPessoalPayload> {
  const mesChave = `${ano}-${String(mes).padStart(2, '0')}`;

  // 1. Sempre recalcula ao vivo a partir das vendas reais do mês.
  const aoVivo = await montarRelatorioPessoal(userId, nome, username, mes, ano, vendas, clientes, visitas, leads);
  if (aoVivo.numVendas > 0 || aoVivo.totalKg > 0 || aoVivo.totalReais > 0) {
    return aoVivo;
  }

  // 2. Sem vendas no mês — tenta o snapshot pessoal (remuneração + prospecção)
  const { data: snap } = await supabase
    .from('relatorios_pessoais')
    .select('payload')
    .eq('user_id', userId)
    .eq('mes_chave', mesChave)
    .maybeSingle();
  if (snap?.payload) return snap.payload as RelatorioPessoalPayload;

  // 3. Sem snapshot — reconstrói do relatório mensal agregado
  const reconstruido = await reconstruirDeRelatorioMensal(userId, nome, username, mes, ano);
  if (reconstruido) return reconstruido;

  // 4. Último recurso: devolve o cálculo ao vivo (mesmo sem vendas)
  return aoVivo;
}

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}

/** Gera e baixa o PDF do relatório individual do vendedor. */
export function exportarRelatorioPessoalPDF(p: RelatorioPessoalPayload) {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  // Cabeçalho
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30);
  doc.text('Relatório Individual de Desempenho', margin, y);
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(110);
  doc.text(`${p.nome} (@${p.username})`, margin, y);
  y += 6;
  doc.setFontSize(10);
  doc.text(`Período: ${p.mesNome} de ${p.ano}`, margin, y);
  y += 5;
  doc.text(`Gerado em: ${new Date(p.geradoEm).toLocaleDateString('pt-BR')} às ${new Date(p.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`, margin, y);
  y += 4;
  doc.setDrawColor(210);
  doc.line(margin, y, pageW - margin, y);
  y += 8;
  doc.setTextColor(0);

  // Resumo de métricas (2 colunas)
  const metricas = [
    ['Vendas realizadas', String(p.numVendas)],
    ['Empresas vendidas', String(p.numEmpresasVendidas)],
    ['Faturamento total', formatCurrency(p.totalReais)],
    ['Volume total', formatKg(p.totalKg)],
    ['Novos clientes abertos', String(p.novosClientes)],
    ['Visitas feitas', String(p.visitasFeitas)],
    ['Prospecção — registradas', String(p.prospeccaoRegistradas)],
    ['Prospecção — importou resultado', String(p.prospeccaoResultados)],
    ['Prospecção — progrediu p/ lead', String(p.progrediuParaLead)],
  ];

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Resumo do mês', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  metricas.forEach(([label, val], i) => {
    if (y > pageH - 20) { doc.addPage(); y = 18; }
    const col = i % 2;
    const x = margin + col * (pageW / 2 - margin / 2);
    if (col === 0 && i > 0) y += 7;
    doc.setTextColor(120);
    doc.text(label + ':', x, y);
    doc.setTextColor(0);
    doc.text(val, x + 70, y);
  });
  y += 12;

  // Financeiro
  if (y > pageH - 30) { doc.addPage(); y = 18; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Remuneração (do Financeiro)', margin, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const fin = [
    ['Salário fixo', formatCurrency(p.salarioFixo)],
    ['Comissão', formatCurrency(p.comissao)],
    ['Total a receber', formatCurrency(p.totalRecebido)],
  ];
  fin.forEach(([label, val]) => {
    if (y > pageH - 20) { doc.addPage(); y = 18; }
    doc.setTextColor(120);
    doc.text(label + ':', margin, y);
    doc.setTextColor(0);
    doc.text(val, margin + 60, y);
    y += 6;
  });
  y += 6;

  // Tabela de clientes vendidos
  if (y > pageH - 30) { doc.addPage(); y = 18; }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Clientes vendidos no mês', margin, y);
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(120);
  doc.text('Empresa', margin, y);
  doc.text('Vendas', pageW - margin - 70, y, { align: 'right' });
  doc.text('Quantidade', pageW - margin - 38, y, { align: 'right' });
  doc.text('Valor (R$)', pageW - margin, y, { align: 'right' });
  y += 3;
  doc.setDrawColor(220);
  doc.line(margin, y, pageW - margin, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(0);

  if (p.clientes.length === 0) {
    doc.setFontSize(10);
    doc.setTextColor(150);
    doc.text('Nenhuma venda registrada no período.', margin, y);
    y += 6;
  } else {
    p.clientes.forEach(c => {
      if (y > pageH - 16) { doc.addPage(); y = 18; }
      doc.setFontSize(9);
      const nomeTrunc = doc.splitTextToSize(c.nome, pageW - margin - 130)[0];
      doc.text(nomeTrunc, margin, y);
      doc.text(String(c.vendas), pageW - margin - 70, y, { align: 'right' });
      doc.text(formatKg(c.kg), pageW - margin - 38, y, { align: 'right' });
      doc.text(formatCurrency(c.valor), pageW - margin, y, { align: 'right' });
      y += 6;
    });
  }

  // Rodapé
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(
    `Proconnect CRM — Relatório individual de ${p.nome} — ${p.mesNome}/${p.ano}`,
    pageW / 2, pageH - 8, { align: 'center' },
  );

  doc.save(`relatorio-${p.nome.replace(/\s+/g, '-').toLowerCase()}-${p.mesChave}.pdf`);
}
