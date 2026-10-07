import * as XLSX from 'xlsx';
import { Venda } from '@/types';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function brDate(iso: string): string {
  if (!iso) return '';
  const p = iso.split('T')[0].split('-');
  if (p.length < 3) return iso;
  return `${p[2]}/${p[1]}/${p[0]}`;
}

function formatMonthLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `${MESES[Number(m) - 1]} ${y}`;
}

interface Linha {
  'Pedido #': number;
  'Empresa': string;
  'Vendido Por': string;
  'Vendedor': string;
  'Data Emissão': string;
  'Data Entrega': string;
  'Pagamento': string;
  'Material': string;
  'Quantidade (KG)': number;
  'Valor/KG (R$)': number;
  'Subtotal Material (R$)': number;
  'Valor Total do Pedido (R$)': number | '';
}

/**
 * Gera uma planilha .xlsx com todos os pedidos do mês informado.
 * Cada material de um pedido vira uma linha (as colunas do pedido se repetem).
 * A coluna "Valor Total do Pedido" só é preenchida na 1ª linha de cada pedido
 * (para evitar soma duplicada ao totalizar a coluna).
 */
export function exportarVendasPlanilha(
  vendas: Venda[],
  monthKey: string,
  getVendedorName: (id: string) => string
) {
  // Ordena por data de emissão (mais antigo primeiro) para leitura natural
  const ordenadas = [...vendas].sort((a, b) =>
    (a.dataEmissao || '').localeCompare(b.dataEmissao || '')
  );

  const linhas: Linha[] = [];
  ordenadas.forEach((v, i) => {
    const pedidoNum = i + 1;
    const vendedor = getVendedorName(v.vendedorId);
    const mats = v.materiais.length > 0 ? v.materiais : [];

    if (mats.length === 0) {
      // Pedido sem materiais cadastrados — registra uma linha só com os dados do pedido
      linhas.push({
        'Pedido #': pedidoNum,
        'Empresa': v.clienteNome,
        'Vendido Por': v.empresaVendida || 'Lord',
        'Vendedor': vendedor,
        'Data Emissão': brDate(v.dataEmissao),
        'Data Entrega': brDate(v.dataEntrega),
        'Pagamento': v.prazoPagamento || '',
        'Material': '',
        'Quantidade (KG)': 0,
        'Valor/KG (R$)': 0,
        'Subtotal Material (R$)': 0,
        'Valor Total do Pedido (R$)': v.valorTotal,
      });
      return;
    }

    mats.forEach((m, idx) => {
      const valorKg = m.valorKg ?? 0;
      linhas.push({
        'Pedido #': pedidoNum,
        'Empresa': v.clienteNome,
        'Vendido Por': v.empresaVendida || 'Lord',
        'Vendedor': vendedor,
        'Data Emissão': brDate(v.dataEmissao),
        'Data Entrega': brDate(v.dataEntrega),
        'Pagamento': v.prazoPagamento || '',
        'Material': m.material,
        'Quantidade (KG)': m.quantidade,
        'Valor/KG (R$)': valorKg,
        'Subtotal Material (R$)': m.quantidade * valorKg,
        // Valor total do pedido (com IPI) só na primeira linha do pedido
        'Valor Total do Pedido (R$)': idx === 0 ? v.valorTotal : '',
      });
    });
  });

  const ws = XLSX.utils.json_to_sheet(linhas);

  // Larguras de coluna amigáveis
  ws['!cols'] = [
    { wch: 9 },   // Pedido #
    { wch: 36 },  // Empresa
    { wch: 16 },  // Vendido Por
    { wch: 18 },  // Vendedor
    { wch: 14 },  // Data Emissão
    { wch: 14 },  // Data Entrega
    { wch: 14 },  // Pagamento
    { wch: 18 },  // Material
    { wch: 16 },  // Quantidade
    { wch: 14 },  // Valor/KG
    { wch: 20 },  // Subtotal Material
    { wch: 22 },  // Valor Total do Pedido
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Vendas');

  const nomeArquivo = `vendas-${monthKey}.xlsx`;
  XLSX.writeFile(wb, nomeArquivo);

  return { linhas: linhas.length, mes: formatMonthLabel(monthKey) };
}