import { jsPDF } from 'jspdf';
import type { Venda } from '@/types';

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}
function formatPct(v: number) {
  return `${v.toFixed(1)}%`;
}

// Linha de cliente vendido por um vendedor no mês
export interface ClienteVendidoLinha {
  empresa: string;
  vendas: number;   // quantidade de vendas do cliente
  kg: number;
  valor: number;
}

// Linha de uma negociação registrada (aprovada ou perdida) no mês.
// Usada tanto no relatório geral (por vendedor) quanto no pessoal.
export interface NegociacaoLinhaRelatorio {
  id: string;
  empresa: string;
  data: string;          // YYYY-MM-DD
  status: 'aprovada' | 'perdida';
  material: string;
  quantidade: number;
  valor: number;         // total (qtd x preço)
  motivo: string;
}

// Bloco consolidado de um vendedor no relatório geral
export interface BlocoVendedorRelatorio {
  userId: string;
  nome: string;
  reais: number;            // faturamento do vendedor
  kg: number;               // volume do vendedor
  pctReais: number;         // % do faturamento total do escritório
  pctKg: number;            // % do volume total do escritório
  novosClientes: number;    // clientes novos abertos no mês
  visitas: number;          // visitas feitas no mês
  fixo: number;            // salário fixo
  comissao: number;        // comissão
  remuneracaoTotal: number; // fixo + comissão
  clientes: ClienteVendidoLinha[];
  // Todas as negociações registradas (aprovadas + perdidas) deste vendedor
  // no mês — cada uma com data, material, quantidade, valor e status.
  negociacoes: NegociacaoLinhaRelatorio[];
}

export interface RelatorioGeralPDFPayload {
  mes: number;
  ano: number;
  mesNome: string;
  geradoEm: string;
  faturamentoTotal: number;
  kgTotal: number;
  vendedores: BlocoVendedorRelatorio[];
}

/**
 * Agrupa as vendas do mês por vendedor e por cliente, retornando um Map
 * userId -> { clientes[], totalReais, totalKg }.
 */
export function agruparClientesPorVendedor(
  vendasMes: Venda[],
): Map<string, { clientes: ClienteVendidoLinha[]; totalReais: number; totalKg: number }> {
  const mapa = new Map<string, { clientes: ClienteVendidoLinha[]; totalReais: number; totalKg: number }>();
  vendasMes.forEach(v => {
    if (!mapa.has(v.vendedorId)) {
      mapa.set(v.vendedorId, { clientes: [], totalReais: 0, totalKg: 0 });
    }
    const grupo = mapa.get(v.vendedorId)!;
    grupo.totalReais += v.valorTotal;
    grupo.totalKg += v.totalKg;

    const nomeEmp = (v.clienteNome?.trim() || '—');
    const existente = grupo.clientes.find(c => c.empresa === nomeEmp);
    if (existente) {
      existente.vendas += 1;
      existente.kg += v.totalKg;
      existente.valor += v.valorTotal;
    } else {
      grupo.clientes.push({ empresa: nomeEmp, vendas: 1, kg: v.totalKg, valor: v.valorTotal });
    }
  });
  // ordena clientes por valor desc
  mapa.forEach(g => g.clientes.sort((a, b) => b.valor - a.valor));
  return mapa;
}

/** Gera e baixa o PDF do relatório mensal geral do escritório. */
export function exportarRelatorioGeralPDF(p: RelatorioGeralPDFPayload) {
  const doc = new jsPDF();
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 14;
  let y = 18;

  const novaPaginaSePreciso = (espaco: number) => {
    if (y > pageH - espaco) { doc.addPage(); y = 18; }
  };

  // ── Cabeçalho ────────────────────────────────────────────────────────────
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(30);
  doc.text('Relatório Mensal do Escritório', margin, y);
  y += 8;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(110);
  doc.text(`Período: ${p.mesNome} de ${p.ano}`, margin, y);
  y += 6;
  doc.setFontSize(10);
  doc.text(
    `Gerado em: ${new Date(p.geradoEm).toLocaleDateString('pt-BR')} às ${new Date(p.geradoEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
    margin, y,
  );
  y += 4;
  doc.setDrawColor(210);
  doc.line(margin, y, pageW - margin, y);
  y += 9;
  doc.setTextColor(0);

  // ── Totais do escritório ──────────────────────────────────────────────────
  novaPaginaSePreciso(30);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(30);
  doc.text('Totais do Escritório', margin, y);
  y += 7;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(120);
  doc.text('Faturamento total:', margin, y);
  doc.setTextColor(0);
  doc.text(formatCurrency(p.faturamentoTotal), margin + 60, y);
  y += 6;
  doc.setTextColor(120);
  doc.text('Volume total:', margin, y);
  doc.setTextColor(0);
  doc.text(formatKg(p.kgTotal), margin + 60, y);
  y += 10;

  // ── Bloco por vendedor ────────────────────────────────────────────────────
  const vendedores = [...p.vendedores].sort((a, b) => b.reais - a.reais);

  vendedores.forEach((v, idx) => {
    novaPaginaSePreciso(46);

    // Nome do vendedor
    doc.setFillColor(240, 240, 245);
    doc.rect(margin, y - 4, pageW - margin * 2, 8, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(30);
    doc.text(`${idx + 1}. ${v.nome}`, margin + 2, y + 1.5);
    y += 8;

    // Métricas em 2 colunas
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const metricas: [string, string][] = [
      ['Faturamento', `${formatCurrency(v.reais)}  (${formatPct(v.pctReais)} do total)`],
      ['Volume', `${formatKg(v.kg)}  (${formatPct(v.pctKg)} do total)`],
      ['Clientes novos abertos', String(v.novosClientes)],
      ['Visitas feitas', String(v.visitas)],
      ['Salário fixo', formatCurrency(v.fixo)],
      ['Comissão', formatCurrency(v.comissao)],
      ['Remuneração total', formatCurrency(v.remuneracaoTotal)],
    ];
    metricas.forEach(([label, val], i) => {
      novaPaginaSePreciso(10);
      const col = i % 2;
      const x = margin + col * (pageW / 2 - margin / 2);
      if (col === 0 && i > 0) y += 6.5;
      doc.setTextColor(120);
      doc.text(label + ':', x, y);
      doc.setTextColor(0);
      doc.text(val, x + 56, y);
    });
    y += 11;

    // Tabela de clientes vendidos no mês
    novaPaginaSePreciso(20);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30);
    doc.text('Clientes vendidos no mês', margin, y);
    y += 5;

    // cabeçalho da tabela
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text('Empresa', margin, y);
    doc.text('Vendas', pageW - margin - 78, y, { align: 'right' });
    doc.text('Quantidade', pageW - margin - 40, y, { align: 'right' });
    doc.text('Valor (R$)', pageW - margin, y, { align: 'right' });
    y += 2;
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);

    if (v.clientes.length === 0) {
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text('Nenhuma venda registrada no período.', margin, y);
      y += 6;
    } else {
      v.clientes.forEach(c => {
        novaPaginaSePreciso(8);
        doc.setFontSize(9);
        const nomeTrunc = doc.splitTextToSize(c.empresa, pageW - margin - 140)[0];
        doc.text(nomeTrunc, margin, y);
        doc.text(String(c.vendas), pageW - margin - 78, y, { align: 'right' });
        doc.text(formatKg(c.kg), pageW - margin - 40, y, { align: 'right' });
        doc.text(formatCurrency(c.valor), pageW - margin, y, { align: 'right' });
        y += 6;
      });
    }
    y += 7;

    // Tabela de negociações registradas (aprovadas + perdidas) no mês
    novaPaginaSePreciso(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(30);
    doc.text('Negociações registradas no mês', margin, y);
    y += 5;

    // cabeçalho da tabela
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(120);
    doc.text('Data', margin, y);
    doc.text('Empresa', 40, y);
    doc.text('Material', 92, y);
    doc.text('Qtd.', pageW - margin - 78, y, { align: 'right' });
    doc.text('Valor', pageW - margin - 40, y, { align: 'right' });
    doc.text('Status', pageW - margin, y, { align: 'right' });
    y += 2;
    doc.setDrawColor(220);
    doc.line(margin, y, pageW - margin, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0);

    if (v.negociacoes.length === 0) {
      doc.setFontSize(9);
      doc.setTextColor(150);
      doc.text('Nenhuma negociação registrada no período.', margin, y);
      y += 6;
    } else {
      v.negociacoes.forEach(n => {
        novaPaginaSePreciso(8);
        doc.setFontSize(9);
        const dataFmt = n.data ? new Date(n.data + 'T12:00:00').toLocaleDateString('pt-BR') : '—';
        doc.setTextColor(0);
        doc.text(dataFmt, margin, y);
        const empTrunc = doc.splitTextToSize(n.empresa || '—', 50)[0];
        doc.text(empTrunc, 40, y);
        const matTrunc = doc.splitTextToSize(n.material || '—', 55)[0];
        doc.text(matTrunc, 92, y);
        doc.text(formatKg(n.quantidade), pageW - margin - 78, y, { align: 'right' });
        doc.text(n.valor > 0 ? formatCurrency(n.valor) : '—', pageW - margin - 40, y, { align: 'right' });
        if (n.status === 'aprovada') {
          doc.setTextColor(22, 163, 74);
          doc.text('Aprov.', pageW - margin, y, { align: 'right' });
        } else {
          doc.setTextColor(220, 38, 38);
          doc.text('Perdida', pageW - margin, y, { align: 'right' });
        }
        doc.setTextColor(0);
        y += 6;
        if (n.status === 'perdida' && n.motivo) {
          novaPaginaSePreciso(6);
          doc.setFontSize(8);
          doc.setTextColor(150);
          const motivoTrunc = doc.splitTextToSize(`Motivo: ${n.motivo}`, pageW - margin - 92);
          doc.text(motivoTrunc[0] || '', 92, y);
          doc.setFontSize(9);
          doc.setTextColor(0);
          y += 5;
        }
      });
    }
    y += 7;
  });

  // ── Rodapé em todas as páginas ────────────────────────────────────────────
  const totalPaginas = doc.getNumberOfPages();
  for (let i = 1; i <= totalPaginas; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `Proconnect CRM — Relatório mensal do escritório — ${p.mesNome}/${p.ano} — pág. ${i}/${totalPaginas}`,
      pageW / 2, pageH - 8, { align: 'center' },
    );
  }

  doc.save(`relatorio-escritorio-${p.mesNome.toLowerCase()}-${p.ano}.pdf`);
}
