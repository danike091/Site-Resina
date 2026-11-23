import * as XLSX from 'xlsx';
import { NegociacaoItem, Cliente } from '@/types';

function brDate(iso: string): string {
  if (!iso) return '';
  const p = iso.split('T')[0].split('-');
  if (p.length < 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
}

export interface NegociacaoResolvida {
  id: string;
  clienteId: string;
  empresa: string;     // nome da empresa (resolvido no momento do export)
  vendedor: string;    // nome do vendedor (resolvido no momento do export)
  vendedorId: string;  // id do vendedor (para agrupar por aba)
  data: string;        // YYYY-MM-DD
  status: 'aprovada' | 'perdida';
  material: string;
  quantidade: number;
  preco: number;       // valor total da negociação (qtd x preço passado somado)
  motivo: string;
  // Itens detalhados (cada material com quantidade, preço que o vendedor
  // passou e preço que o cliente tinha). Quando presentes, cada vira uma linha.
  itens: NegociacaoItem[];
}

export interface NegociacaoAbertaExport {
  cliente: Pick<Cliente, 'id' | 'empresa' | 'responsavelId'>;
  vendedor: string;
  vendedorId: string;
  itens: NegociacaoItem[];
}

interface Linha {
  'Cliente': string;
  'Vendedor': string;
  'Status': string;
  'Data': string;
  'Material': string;
  'Origem': string;
  'ICMS (%)': number | '';
  'IPI (%)': number | '';
  'Quantidade (KG)': number;
  'Preço que você passou (R$/kg)': number;
  'Preço que o cliente tem (R$/kg)': number | '';
  'Subtotal (R$)': number;
  'Total da Negociação com IPI (R$)': number | '';
  'Motivo (se perdida)': string;
}

const COLS = [
  { wch: 32 }, // Cliente
  { wch: 20 }, // Vendedor
  { wch: 12 }, // Status
  { wch: 12 }, // Data
  { wch: 22 }, // Material
  { wch: 14 }, // Origem
  { wch: 10 }, // ICMS
  { wch: 10 }, // IPI
  { wch: 16 }, // Quantidade
  { wch: 24 }, // Preço que você passou
  { wch: 24 }, // Preço que o cliente tem
  { wch: 16 }, // Subtotal
  { wch: 26 }, // Total da Negociação com IPI
  { wch: 32 }, // Motivo
];

function labelOrigem(o?: string): string {
  if (o === 'importado') return 'Importado';
  if (o === 'nacional') return 'Nacional';
  return '';
}

// Soma o valor total de uma lista de itens já COM o IPI de cada item.
function totalComIPI(itens: NegociacaoItem[]): number {
  return itens.reduce((s, i) => s + i.quantidade * i.precoPassado * (1 + (i.ipi || 0) / 100), 0);
}

// Monta as linhas de UMA negociação (em aberto). Cada material vira uma linha.
function linhasDeAberta(n: NegociacaoAbertaExport): Linha[] {
  const itens = n.itens;
  const total = totalComIPI(itens);
  if (itens.length === 0) {
    return [{
      'Cliente': n.cliente.empresa,
      'Vendedor': n.vendedor,
      'Status': 'Em aberto',
      'Data': '',
      'Material': '',
      'Origem': '',
      'ICMS (%)': '',
      'IPI (%)': '',
      'Quantidade (KG)': 0,
      'Preço que você passou (R$/kg)': 0,
      'Preço que o cliente tem (R$/kg)': '',
      'Subtotal (R$)': 0,
      'Total da Negociação com IPI (R$)': total,
      'Motivo (se perdida)': '',
    }];
  }
  return itens.map((it, idx) => ({
    'Cliente': n.cliente.empresa,
    'Vendedor': n.vendedor,
    'Status': 'Em aberto',
    'Data': '',
    'Material': it.material,
    'Origem': labelOrigem(it.origem),
    'ICMS (%)': it.icms ?? '',
    'IPI (%)': it.ipi ?? '',
    'Quantidade (KG)': it.quantidade,
    'Preço que você passou (R$/kg)': it.precoPassado,
    'Preço que o cliente tem (R$/kg)': it.precoCliente ?? '',
    'Subtotal (R$)': it.quantidade * it.precoPassado,
    'Total da Negociação com IPI (R$)': idx === 0 ? total : '',
    'Motivo (se perdida)': '',
  }));
}

// Monta as linhas de UMA negociação resolvida (aprovada/perdida). Quando há
// itens detalhados, cada material vira uma linha com o preço que o vendedor
// passou (ofertou) e o preço que o cliente tinha. Para registros antigos sem
// itens, cai num único resumo com o total.
function linhasDeResolvida(n: NegociacaoResolvida): Linha[] {
  const statusLabel = n.status === 'aprovada' ? 'Aprovada' : 'Perdida';
  if (n.itens && n.itens.length > 0) {
    const total = totalComIPI(n.itens);
    return n.itens.map((it, idx) => ({
      'Cliente': n.empresa,
      'Vendedor': n.vendedor,
      'Status': statusLabel,
      'Data': brDate(n.data),
      'Material': it.material,
      'Origem': labelOrigem(it.origem),
      'ICMS (%)': it.icms ?? '',
      'IPI (%)': it.ipi ?? '',
      'Quantidade (KG)': it.quantidade,
      'Preço que você passou (R$/kg)': it.precoPassado,
      'Preço que o cliente tem (R$/kg)': it.precoCliente ?? '',
      'Subtotal (R$)': it.quantidade * it.precoPassado,
      'Total da Negociação com IPI (R$)': idx === 0 ? total : '',
      'Motivo (se perdida)': idx === 0 ? n.motivo : '',
    }));
  }
  return [{
    'Cliente': n.empresa,
    'Vendedor': n.vendedor,
    'Status': statusLabel,
    'Data': brDate(n.data),
    'Material': n.material,
    'Origem': '',
    'ICMS (%)': '',
    'IPI (%)': '',
    'Quantidade (KG)': n.quantidade,
    'Preço que você passou (R$/kg)': 0,
    'Preço que o cliente tem (R$/kg)': '',
    'Subtotal (R$)': 0,
    'Total da Negociação com IPI (R$)': n.preco,
    'Motivo (se perdida)': n.motivo,
  }];
}

// Nome seguro para aba do Excel (máx 31 chars, sem caracteres proibidos).
function nomeAba(nome: string): string {
  const limpo = nome.replace(/[\\/?*[\]:]/g, '').trim().slice(0, 31);
  return limpo || 'Sem vendedor';
}

/**
 * Gera uma planilha .xlsx com TODAS as negociações registradas, dividida por
 * vendedor: uma aba "Todas" com tudo, mais uma aba para cada vendedor contendo
 * só as negociações dele. Assim a planilha não fica bagunçada.
 */
export function exportarNegociacoesPlanilha(
  abertas: NegociacaoAbertaExport[],
  resolvidas: NegociacaoResolvida[],
) {
  // Lista única de linhas, cada uma sabendo a qual vendedor pertence.
  const todas: { vendedorId: string; vendedor: string; linha: Linha }[] = [];

  abertas.forEach(n => {
    linhasDeAberta(n).forEach(linha => todas.push({ vendedorId: n.vendedorId, vendedor: n.vendedor, linha }));
  });

  const ordenadas = [...resolvidas].sort((a, b) => (a.data || '').localeCompare(b.data || ''));
  ordenadas.forEach(n => {
    linhasDeResolvida(n).forEach(linha => todas.push({ vendedorId: n.vendedorId, vendedor: n.vendedor, linha }));
  });

  if (todas.length === 0) return { linhas: 0, abas: 0 };

  const wb = XLSX.utils.book_new();
  const adicionarAba = (nome: string, linhas: Linha[]) => {
    if (linhas.length === 0) return;
    const ws = XLSX.utils.json_to_sheet(linhas);
    ws['!cols'] = COLS;
    XLSX.utils.book_append_sheet(wb, ws, nomeAba(nome));
  };

  // Aba "Todas" — tudo junto, ordenado por vendedor depois por data.
  adicionarAba('Todas', todas
    .sort((a, b) => a.vendedor.localeCompare(b.vendedor, 'pt-BR') || (a.linha.Data || '').localeCompare(b.linha.Data || ''))
    .map(t => t.linha));

  // Uma aba por vendedor.
  const porVendedor = new Map<string, Linha[]>();
  todas.forEach(t => {
    const chave = t.vendedorId || t.vendedor || 'Sem vendedor';
    if (!porVendedor.has(chave)) porVendedor.set(chave, []);
    porVendedor.get(chave)!.push(t.linha);
  });
  // Ordem alfabético de vendedor para as abas ficarem previsíveis.
  const vendedoresOrdenados = [...porVendedor.entries()].sort((a, b) => {
    const nomeA = todas.find(t => (t.vendedorId || t.vendedor) === a[0])?.vendedor || a[0];
    const nomeB = todas.find(t => (t.vendedorId || t.vendedor) === b[0])?.vendedor || b[0];
    return nomeA.localeCompare(nomeB, 'pt-BR');
  });
  vendedoresOrdenados.forEach(([chave, linhas]) => {
    const nome = todas.find(t => (t.vendedorId || t.vendedor) === chave)?.vendedor || chave;
    adicionarAba(nome, linhas.sort((a, b) => (a.Data || '').localeCompare(b.Data || '')));
  });

  const hoje = new Date();
  const stamp = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const nomeArquivo = `negociacoes-${stamp}.xlsx`;
  XLSX.writeFile(wb, nomeArquivo);

  return { linhas: todas.length, abas: (wb.SheetNames.length) };
}
