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
  vendedor: string;   // nome do vendedor (resolvido no momento do export)
  data: string;        // YYYY-MM-DD
  status: 'aprovada' | 'perdida';
  material: string;
  quantidade: number;
  preco: number;       // valor total da negociação (qtd x preço passado somado)
  motivo: string;
}

export interface NegociacaoAbertaExport {
  cliente: Pick<Cliente, 'id' | 'empresa' | 'responsavelId'>;
  vendedor: string;
  itens: NegociacaoItem[];
}

interface Linha {
  'Cliente': string;
  'Vendedor': string;
  'Status': string;
  'Data': string;
  'Material': string;
  'Quantidade (KG)': number;
  'Preço que você passou (R$/kg)': number;
  'Preço que o cliente tem (R$/kg)': number | '';
  'Subtotal (R$)': number;
  'Total da Negociação (R$)': number | '';
  'Motivo (se perdida)': string;
}

/**
 * Gera uma planilha .xlsx com TODAS as negociações registradas:
 *  - Em aberto (a partir dos clientes com negociação ativa)
 *  - Aprovadas e Perdidas (a partir do histórico de negociações resolvidas)
 * Cada material de uma negociação vira uma linha. "Total da Negociação"
 * aparece só na primeira linha de cada negociação (evita soma duplicada).
 */
export function exportarNegociacoesPlanilha(
  abertas: NegociacaoAbertaExport[],
  resolvidas: NegociacaoResolvida[],
) {
  const linhas: Linha[] = [];

  // ── Negociações em aberto ──────────────────────────────────────────────
  abertas.forEach((n) => {
    const itens = n.itens.length > 0 ? n.itens : [];
    const total = itens.reduce((s, i) => s + i.quantidade * i.precoPassado, 0);
    if (itens.length === 0) {
      linhas.push({
        'Cliente': n.cliente.empresa,
        'Vendedor': n.vendedor,
        'Status': 'Em aberto',
        'Data': '',
        'Material': '',
        'Quantidade (KG)': 0,
        'Preço que você passou (R$/kg)': 0,
        'Preço que o cliente tem (R$/kg)': '',
        'Subtotal (R$)': 0,
        'Total da Negociação (R$)': total,
        'Motivo (se perdida)': '',
      });
      return;
    }
    itens.forEach((it, idx) => (
      linhas.push({
        'Cliente': n.cliente.empresa,
        'Vendedor': n.vendedor,
        'Status': 'Em aberto',
        'Data': '',
        'Material': it.material,
        'Quantidade (KG)': it.quantidade,
        'Preço que você passou (R$/kg)': it.precoPassado,
        'Preço que o cliente tem (R$/kg)': it.precoCliente ?? '',
        'Subtotal (R$)': it.quantidade * it.precoPassado,
        'Total da Negociação (R$)': idx === 0 ? total : '',
        'Motivo (se perdida)': '',
      })
    ));
  });

  // ── Negociações resolvidas (aprovadas + perdidas) ──────────────────────
  const ordenadas = [...resolvidas].sort((a, b) =>
    (a.data || '').localeCompare(b.data || '')
  );
  ordenadas.forEach((n) => {
    linhas.push({
      'Cliente': n.empresa,
      'Vendedor': n.vendedor,
      'Status': n.status === 'aprovada' ? 'Aprovada' : 'Perdida',
      'Data': brDate(n.data),
      'Material': n.material,
      'Quantidade (KG)': n.quantidade,
      'Preço que você passou (R$/kg)': 0,
      'Preço que o cliente tem (R$/kg)': '',
      'Subtotal (R$)': 0,
      'Total da Negociação (R$)': n.preco,
      'Motivo (se perdida)': n.motivo,
    });
  });

  const ws = XLSX.utils.json_to_sheet(linhas);
  ws['!cols'] = [
    { wch: 32 }, // Cliente
    { wch: 20 }, // Vendedor
    { wch: 12 }, // Status
    { wch: 12 }, // Data
    { wch: 18 }, // Material
    { wch: 16 }, // Quantidade
    { wch: 24 }, // Preço que você passou
    { wch: 24 }, // Preço que o cliente tem
    { wch: 16 }, // Subtotal
    { wch: 22 }, // Total da Negociação
    { wch: 32 }, // Motivo
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Negociações');

  const hoje = new Date();
  const stamp = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  const nomeArquivo = `negociacoes-${stamp}.xlsx`;
  XLSX.writeFile(wb, nomeArquivo);

  return { linhas: linhas.length };
}
