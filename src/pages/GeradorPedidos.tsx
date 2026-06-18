import { useState, useRef } from 'react';
import {
  FileText, Plus, Trash2, ChevronRight, AlertCircle,
  Building2, Package, Truck, CreditCard, Calendar,
  Hash, MapPin, DollarSign, ClipboardList, X,
  Download, ImageIcon, Eye, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

const MATERIAIS_LISTA = [
  'LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA',
  'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'
];

interface ItemPedido {
  id: string;
  material: string;
  codigoInterno: string;
  quantidade: string;
  valorUnitario: string;
  ipi: string;
  icms: string;
}

interface FormPedido {
  nomeEmpresa: string;
  cnpj: string;
  dataEmissao: string;
  enderecoEntrega: string;
  itens: ItemPedido[];
  tipoFrete: string;
  condicaoPagamento: string;
  dataEntrega: string;
  periodoEntrega: string;
  observacoes: string;
}

const formVazio = (): FormPedido => ({
  nomeEmpresa: '',
  cnpj: '',
  dataEmissao: new Date().toISOString().split('T')[0],
  enderecoEntrega: '',
  itens: [{ id: '1', material: '', codigoInterno: '', quantidade: '', valorUnitario: '', ipi: '', icms: '' }],
  tipoFrete: '',
  condicaoPagamento: '',
  dataEntrega: '',
  periodoEntrega: '',
  observacoes: '',
});

function formatCNPJ(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 14);
  return d
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function formatCurrency(v: string) {
  const d = v.replace(/\D/g, '');
  if (!d) return '';
  return (parseInt(d, 10) / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseCurrency(v: string) {
  return parseFloat(v.replace(/\./g, '').replace(',', '.')) || 0;
}

function novoItem(): ItemPedido {
  return { id: Date.now().toString(), material: '', codigoInterno: '', quantidade: '', valorUnitario: '', ipi: '', icms: '' };
}

function calcItem(item: ItemPedido) {
  const kg = parseFloat(item.quantidade) || 0;
  const vUnit = parseCurrency(item.valorUnitario);
  const subtotal = kg * vUnit;
  const ipiPct = (parseFloat(item.ipi) || 0) / 100;
  const icmsPct = (parseFloat(item.icms) || 0) / 100;
  const valorIPI = subtotal * ipiPct;
  const totalComIPI = subtotal + valorIPI;
  const valorICMS = subtotal * icmsPct;
  return { kg, subtotal, valorIPI, totalComIPI, valorICMS };
}

interface ErrosCampos {
  nomeEmpresa?: string; cnpj?: string; dataEmissao?: string; enderecoEntrega?: string;
  tipoFrete?: string; condicaoPagamento?: string;
  dataEntrega?: string; periodoEntrega?: string; itens?: string;
}

function validar(form: FormPedido): ErrosCampos {
  const e: ErrosCampos = {};
  if (!form.nomeEmpresa.trim()) e.nomeEmpresa = 'Informe o nome da empresa';
  if (!form.cnpj.trim() || form.cnpj.replace(/\D/g, '').length < 14) e.cnpj = 'CNPJ inválido';
  if (!form.dataEmissao) e.dataEmissao = 'Informe a data de emissão';
  if (!form.enderecoEntrega.trim()) e.enderecoEntrega = 'Informe o endereço de entrega';
  if (!form.tipoFrete) e.tipoFrete = 'Selecione o tipo de frete';
  if (!form.condicaoPagamento.trim()) e.condicaoPagamento = 'Informe a condição de pagamento';
  if (!form.dataEntrega) e.dataEntrega = 'Informe a data de entrega';
  if (!form.periodoEntrega.trim()) e.periodoEntrega = 'Informe o período de entrega';
  const validos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  if (validos.length === 0) e.itens = 'Adicione ao menos um material com material, quantidade e valor preenchidos';
  return e;
}

function calcTotaisGerais(form: FormPedido) {
  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  const totalKg = itensValidos.reduce((acc, i) => acc + (parseFloat(i.quantidade) || 0), 0);
  const subtotal = itensValidos.reduce((acc, i) => acc + calcItem(i).subtotal, 0);
  const totalIPI = itensValidos.reduce((acc, i) => acc + calcItem(i).valorIPI, 0);
  const totalComIPI = subtotal + totalIPI;
  const totalICMS = itensValidos.reduce((acc, i) => acc + calcItem(i).valorICMS, 0);
  return { totalKg, subtotal, totalIPI, totalComIPI, totalICMS };
}

function fmtR(v: number) {
  return `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtData(iso: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// ─── Geração via IA (OpenAI) — gera observações formatadas ──────────────────

async function gerarObservacoesIA(form: FormPedido, obsRaw: string): Promise<string> {
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) throw new Error('Chave da OpenAI não configurada.');

  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  const resumoItens = itensValidos.map(i =>
    `${i.material}${i.codigoInterno ? ` (cód. ${i.codigoInterno})` : ''}: ${i.quantidade} kg a R$ ${i.valorUnitario}/kg, IPI ${i.ipi || 0}%${parseFloat(i.icms) > 0 ? `, ICMS ${i.icms}% incluso` : ''}`
  ).join('; ');

  const prompt = `Você é um assistente de vendas comerciais de polímeros (plásticos).
Formate e melhore o texto de observações para um pedido comercial profissional da empresa LORD Polímeros.
Seja objetivo, claro e profissional. Máximo 3 frases curtas. Não invente informações.

Dados do pedido:
- Cliente: ${form.nomeEmpresa} (CNPJ: ${form.cnpj})
- Itens: ${resumoItens}
- Entrega: ${fmtData(form.dataEntrega)}, período ${form.periodoEntrega}
- Frete: ${form.tipoFrete}
- Pagamento: ${form.condicaoPagamento}
- Endereço de entrega: ${form.enderecoEntrega}
- Observações do vendedor: ${obsRaw || '(nenhuma)'}

Retorne APENAS o texto das observações formatadas, sem prefixos ou explicações.`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 200,
      temperature: 0.3,
    }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error?.message || `Erro OpenAI: ${res.status}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content?.trim() || obsRaw;
}

// ─── Canvas — Layout moderno LORD (fiel à referência) ───────────────────────

function wrapText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lineH: number): number {
  const words = text.split(' ');
  let line = '';
  let curY = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, curY);
      line = word;
      curY += lineH;
    } else {
      line = test;
    }
  }
  if (line) { ctx.fillText(line, x, curY); curY += lineH; }
  return curY;
}

// Desenha um retângulo com bordas arredondadas e stroke
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, fill: string, stroke?: string, sw = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
}

// Ícone de círculo com símbolo dentro
function drawIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, bg: string, symbol: string, fg = '#FFFFFF') {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.font = `bold ${Math.round(r * 1.1)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(symbol, cx, cy + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
}

function gerarCanvas(form: FormPedido, obsFormatada: string): HTMLCanvasElement {
  // ── Paleta fiel à referência ─────────────────────────────────────────────
  const C = {
    azulEscuro:  '#0A2D6E',   // header / botões escuros
    azulMedio:   '#1A4A9E',   // seção headers
    azulClaro:   '#2563EB',   // destaques / ícones
    azulLinha:   '#BFDBFE',   // bordas leves
    azulBg:      '#EFF6FF',   // fundo seções claras
    azulSec:     '#DBEAFE',   // fundo seção header
    branco:      '#FFFFFF',
    cinzaLeve:   '#F9FAFB',
    cinzaMedio:  '#F3F4F6',
    cinzaBorda:  '#E5E7EB',
    cinzaTexto:  '#6B7280',
    preto:       '#111827',
    textoSec:    '#374151',
    verde:       '#166534',
    verdeBg:     '#DCFCE7',
    laranja:     '#92400E',
    laranjaBg:   '#FEF3C7',
  };

  const t = calcTotaisGerais(form);
  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  const hasICMS = itensValidos.some(i => parseFloat(i.icms) > 0);
  const OBS_TEXT = obsFormatada.trim();

  // ── Dimensões ────────────────────────────────────────────────────────────
  const W       = 900;   // A4-like largura
  const PAD     = 36;
  const HEADER_H = 110;
  const INFO_H   = 130;  // bloco dados do cliente
  const SEC_H    = 32;   // cabeçalho de seção
  const TH_H     = 34;   // header tabela
  const ROW_H    = 38;   // linha tabela
  // Cada item tem um bloco de detalhamento
  const DET_H    = 36 + 28 * 4 + 12; // ~152 por item
  const GAP      = 14;
  // Resumo financeiro
  const FIN_LINES = 2 + (hasICMS ? 1 : 0); // subtotal produtos + ipi total + [icms]
  const FIN_H    = 32 + FIN_LINES * 30 + 10 + 44 + 50; // header + linhas + divider + total + total geral
  // Observações
  const OBS_H    = OBS_TEXT ? SEC_H + 60 + GAP : 0;
  // Rodapé
  const FOOTER_H = 64;

  const H =
    HEADER_H +
    INFO_H + GAP +
    SEC_H + TH_H + itensValidos.length * ROW_H + GAP +
    SEC_H + itensValidos.length * DET_H + GAP +
    FIN_H + GAP +
    OBS_H +
    FOOTER_H + 16;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // ── Fundo ────────────────────────────────────────────────────────────────
  // ── Fundo branco total ────────────────────────────────────────────────────
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, 0, W, H);

  // Helpers locais
  const txtL = (t: string, x: number, y: number, font: string, color: string) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = 'left';
    ctx.fillText(t, x, y);
  };
  const txtR = (t: string, x: number, y: number, font: string, color: string) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'top'; ctx.textAlign = 'right';
    ctx.fillText(t, x, y);
  };
  const txtC = (t: string, x: number, y: number, font: string, color: string) => {
    ctx.font = font; ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillText(t, x, y);
  };
  const hLine = (x1: number, y: number, x2: number, color: string, w = 1) => {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  };
  const vLine = (x: number, y1: number, y2: number, color: string, w = 1) => {
    ctx.strokeStyle = color; ctx.lineWidth = w;
    ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke();
  };

  // ── HEADER ────────────────────────────────────────────────────────────────
  // Fundo azul escuro
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, 0, W, HEADER_H);

  // Logo LORD — apenas texto, bold, branco, sem "Polímeros"
  ctx.font = 'bold 60px Arial Black, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '4px';
  ctx.fillText('LORD', PAD, HEADER_H / 2 - 10);
  // Logo LORD — apenas texto, sem "Polímeros"
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('LORD', PAD, HEADER_H / 2 - 6);

  // Subtítulo abaixo do LORD
  ctx.font = '12px Arial, sans-serif';
  ctx.fillStyle = C.azulLinha;
  ctx.fillText('SOLUÇÕES EM EMBALAGENS PLÁSTICAS', PAD, HEADER_H / 2 + 26);

  // Divisor vertical no header
  vLine(W / 2, 24, HEADER_H - 24, C.azulLinha, 1);

  // Título do documento — lado direito
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.azulLinha;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'top';
  ctx.fillText('PEDIDO', W - PAD, 22);

  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.fillText('COMERCIAL', W - PAD, 36);

  // Nº do pedido e data — lado direito em bloquinhos
  const numPedido = `PC-${form.dataEmissao.replace(/-/g, '').slice(2)}`;
  const boxW = 190; const boxH = 26; const boxY = HEADER_H - 38;
  // box nº pedido
  roundRect(ctx, W / 2 + 14, boxY, boxW, boxH, 4, 'rgba(255,255,255,0.12)');
  ctx.font = 'bold 9px Arial, sans-serif'; ctx.fillStyle = C.azulLinha;
  ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.fillText('Nº DO PEDIDO', W / 2 + 22, boxY + 4);
  ctx.font = 'bold 11px Arial, sans-serif'; ctx.fillStyle = C.branco;
  ctx.fillText(numPedido, W / 2 + 22, boxY + 14);
  // box data
  roundRect(ctx, W / 2 + 14 + boxW + 8, boxY, boxW, boxH, 4, 'rgba(255,255,255,0.12)');
  ctx.font = 'bold 9px Arial, sans-serif'; ctx.fillStyle = C.azulLinha;
  ctx.fillText('DATA DE EMISSÃO', W / 2 + 22 + boxW + 8, boxY + 4);
  ctx.font = 'bold 11px Arial, sans-serif'; ctx.fillStyle = C.branco;
  ctx.fillText(fmtData(form.dataEmissao), W / 2 + 22 + boxW + 8, boxY + 14);

  let y = HEADER_H;

  // ── BLOCO DADOS DO CLIENTE ───────────────────────────────────────────────
  // Fundo cinza muito leve com borda
  ctx.fillStyle = C.cinzaLeve;
  ctx.fillRect(0, y, W, INFO_H);
  hLine(0, y + INFO_H, W, C.cinzaBorda, 1);

  // Ícone e título seção
  drawIcon(ctx, PAD - 2, y + 22, 11, C.azulClaro, '◉', C.branco);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('DADOS DO CLIENTE', PAD + 14, y + 22);

  hLine(PAD, y + 36, W - PAD, C.cinzaBorda, 1);

  // Grid de dados do cliente: 2 colunas
  const CLx1 = PAD;
  const CLx2 = W / 2 + 10;
  const CLy1 = y + 44;
  const CLy2 = CLy1 + 36;
  const CLy3 = CLy2 + 36;

  const infoLbl = (t: string, x: number, y: number) => {
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.fillStyle = C.cinzaTexto;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(t, x, y);
  };
  const infoVal = (t: string, x: number, y: number, size = 12, bold = false) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
    ctx.fillStyle = C.preto;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(t, x, y);
  };

  infoLbl('EMPRESA / RAZÃO SOCIAL', CLx1, CLy1);
  infoVal(form.nomeEmpresa.toUpperCase(), CLx1, CLy1 + 12, 13, true);

  infoLbl('CNPJ', CLx2, CLy1);
  infoVal(form.cnpj, CLx2, CLy1 + 12, 12);

  infoLbl('ENDEREÇO DE ENTREGA', CLx1, CLy2);
  infoVal(form.enderecoEntrega, CLx1, CLy2 + 12);

  infoLbl('DATA DE ENTREGA', CLx1, CLy3);
  infoVal(fmtData(form.dataEntrega), CLx1, CLy3 + 12);

  infoLbl('PERÍODO', CLx1 + 170, CLy3);
  infoVal(form.periodoEntrega, CLx1 + 170, CLy3 + 12);

  infoLbl('FRETE', CLx2, CLy3);
  // Badge frete
  const fBadgeColor = form.tipoFrete === 'CIF' ? C.verdeBg : C.azulBg;
  const fBadgeText = form.tipoFrete === 'CIF' ? C.verde : C.azulClaro;
  roundRect(ctx, CLx2, CLy3 + 10, 52, 20, 10, fBadgeColor);
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.fillStyle = fBadgeText;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(form.tipoFrete, CLx2 + 26, CLy3 + 20);

  infoLbl('CONDIÇÃO DE PAGAMENTO', CLx2 + 80, CLy3);
  infoVal(form.condicaoPagamento, CLx2 + 80, CLy3 + 12);

  y += INFO_H + GAP;

  // ── SEÇÃO: ITENS DO PEDIDO ────────────────────────────────────────────────
  // Header seção
  ctx.fillStyle = C.azulSec;
  ctx.fillRect(0, y, W, SEC_H);
  drawIcon(ctx, PAD - 2, y + SEC_H / 2, 11, C.azulClaro, '☰', C.branco);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('ITENS DO PEDIDO', PAD + 14, y + SEC_H / 2);
  y += SEC_H;

  // Header tabela
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, TH_H);

  const COLS = [
    { label: 'MATERIAL',      x: PAD,            w: 160 },
    { label: 'CÓDIGO INTERNO',x: PAD + 160,       w: 130 },
    { label: 'QUANTIDADE',    x: PAD + 290,       w: 110 },
    { label: 'VALOR UNIT (R$)',x: PAD + 400,      w: 120 },
    { label: 'IPI (%)',       x: PAD + 520,       w: 80  },
    { label: 'VALOR TOTAL (R$)', x: PAD + 600,   w: W - PAD - 600 },
  ];

  ctx.font = 'bold 9.5px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  COLS.forEach(c => ctx.fillText(c.label, c.x, y + TH_H / 2));
  y += TH_H;

  itensValidos.forEach((item, idx) => {
    const ci = calcItem(item);
    const bg = idx % 2 === 0 ? C.branco : C.cinzaLeve;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y, W, ROW_H);
    hLine(0, y + ROW_H - 1, W, C.cinzaBorda, 0.5);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = C.preto;
    ctx.fillText(item.material, COLS[0].x, y + ROW_H / 2);

    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = C.textoSec;
    ctx.fillText(item.codigoInterno || '—', COLS[1].x, y + ROW_H / 2);
    ctx.fillText(
      `${(parseFloat(item.quantidade) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
      COLS[2].x, y + ROW_H / 2
    );
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      COLS[3].x, y + ROW_H / 2
    );

    const ipiNum = parseFloat(item.ipi) || 0;
    if (ipiNum > 0) {
      roundRect(ctx, COLS[4].x, y + ROW_H / 2 - 10, 46, 20, 10, C.laranjaBg);
      ctx.font = 'bold 10px Arial, sans-serif';
      ctx.fillStyle = C.laranja;
      ctx.textAlign = 'center';
      ctx.fillText(`${ipiNum}%`, COLS[4].x + 23, y + ROW_H / 2);
      ctx.textAlign = 'left';
    } else {
      ctx.font = '11px Arial, sans-serif';
      ctx.fillStyle = C.cinzaTexto;
      ctx.fillText('—', COLS[4].x, y + ROW_H / 2);
    }

    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = C.azulClaro;
    ctx.fillText(fmtR(ci.totalComIPI), COLS[5].x, y + ROW_H / 2);

    y += ROW_H;
  });

  y += GAP;

  // ── SEÇÃO: DETALHAMENTO DOS VALORES ───────────────────────────────────────
  ctx.fillStyle = C.azulSec;
  ctx.fillRect(0, y, W, SEC_H);
  drawIcon(ctx, PAD - 2, y + SEC_H / 2, 11, C.azulClaro, '≡', C.branco);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('DETALHAMENTO DOS VALORES', PAD + 14, y + SEC_H / 2);
  y += SEC_H;

  // Uma coluna por item (até 3 colunas lado a lado)
  const maxCols = Math.min(itensValidos.length, 3);
  const colW = (W - PAD * 2 - GAP * (maxCols - 1)) / maxCols;
  const DET_ITEM_H = DET_H;

  itensValidos.forEach((item, idx) => {
    const ci = calcItem(item);
    const col = idx % maxCols;
    const row = Math.floor(idx / maxCols);
    const bx = PAD + col * (colW + GAP);
    const by = y + row * (DET_ITEM_H + GAP);

    roundRect(ctx, bx, by, colW, DET_ITEM_H, 8, C.cinzaLeve, C.cinzaBorda, 1);
    // header do card
    ctx.fillStyle = C.azulEscuro;
    ctx.beginPath();
    ctx.roundRect(bx, by, colW, 36, [8, 8, 0, 0]);
    ctx.fill();
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillStyle = C.branco;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(`${item.material}${item.codigoInterno ? '  —  ' + item.codigoInterno : ''}`, bx + 12, by + 18);

    // linhas de detalhes
    const detRow = (lbl: string, val: string, iy: number, highlight = false) => {
      ctx.font = '10px Arial, sans-serif';
      ctx.fillStyle = C.cinzaTexto;
      ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText(lbl, bx + 12, iy);
      ctx.font = highlight ? 'bold 11px Arial, sans-serif' : '11px Arial, sans-serif';
      ctx.fillStyle = highlight ? C.azulClaro : C.preto;
      ctx.textAlign = 'right';
      ctx.fillText(val, bx + colW - 12, iy);
      ctx.textAlign = 'left';
    };

    const kg = parseFloat(item.quantidade) || 0;
    const vUnit = parseCurrency(item.valorUnitario);
    const ipiNum = parseFloat(item.ipi) || 0;

    let ry = by + 44;
    detRow('Quantidade', `${kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`, ry);
    ry += 26;
    detRow('Valor Unitário', `R$ ${vUnit.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`, ry);
    ry += 26;
    detRow('Subtotal', fmtR(ci.subtotal), ry);
    ry += 26;
    if (ipiNum > 0) {
      detRow(`IPI (${ipiNum}%)`, fmtR(ci.valorIPI), ry);
      ry += 26;
    }
    // linha total
    hLine(bx + 12, ry - 2, bx + colW - 12, C.cinzaBorda, 1);
    ctx.fillStyle = C.azulEscuro;
    ctx.fillRect(bx, ry + 4, colW, 28);
    if (bx > PAD) {
      ctx.beginPath();
      ctx.roundRect(bx, ry + 4, colW, 28, [0, 0, 8, 8]);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.roundRect(bx, ry + 4, colW, 28, [0, 0, 8, 8]);
      ctx.fill();
    }
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.fillStyle = C.branco;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('TOTAL', bx + 12, ry + 18);
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(fmtR(ci.totalComIPI), bx + colW - 12, ry + 18);
  });

  const detRows = Math.ceil(itensValidos.length / maxCols);
  y += detRows * (DET_ITEM_H + GAP);

  // ── RESUMO FINANCEIRO ─────────────────────────────────────────────────────
  // Coluna esquerda: resumo | Coluna direita: total geral
  const RF_W = (W - PAD * 2 - GAP) * 0.55;
  const TG_W = (W - PAD * 2 - GAP) * 0.43;
  const RF_X = PAD;
  const TG_X = PAD + RF_W + GAP;
  const RF_PAD = 14;

  // Caixa resumo financeiro
  roundRect(ctx, RF_X, y, RF_W, FIN_H, 8, C.cinzaLeve, C.cinzaBorda, 1);
  // header
  ctx.fillStyle = C.azulSec;
  ctx.beginPath(); ctx.roundRect(RF_X, y, RF_W, 32, [8, 8, 0, 0]); ctx.fill();
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('RESUMO FINANCEIRO', RF_X + RF_PAD, y + 16);
  // ícone $
  drawIcon(ctx, RF_X + RF_W - 20, y + 16, 10, C.azulClaro, '$');

  let fy = y + 32 + 8;
  const finLine = (lbl: string, val: string, bold = false, color = C.preto) => {
    ctx.font = bold ? 'bold 11px Arial, sans-serif' : '11px Arial, sans-serif';
    ctx.fillStyle = C.cinzaTexto;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText(lbl, RF_X + RF_PAD, fy + 15);
    ctx.font = bold ? 'bold 13px Arial, sans-serif' : '12px Arial, sans-serif';
    ctx.fillStyle = color;
    ctx.textAlign = 'right';
    ctx.fillText(val, RF_X + RF_W - RF_PAD, fy + 15);
    ctx.textAlign = 'left';
    fy += 30;
  };

  finLine('Subtotal Produtos', fmtR(t.subtotal));
  finLine('IPI Total', fmtR(t.totalIPI));
  if (hasICMS) {
    finLine('ICMS (informativo — incluso no preço)', fmtR(t.totalICMS), false, C.cinzaTexto);
  }
  hLine(RF_X + RF_PAD, fy, RF_X + RF_W - RF_PAD, C.cinzaBorda, 1);
  fy += 8;
  finLine('Total com IPI', fmtR(t.totalComIPI), true, C.azulClaro);

  // Caixa TOTAL GERAL DO PEDIDO
  roundRect(ctx, TG_X, y, TG_W, FIN_H, 8, C.azulEscuro);
  // Ícone cifrão no centro
  drawIcon(ctx, TG_X + TG_W / 2, y + FIN_H * 0.3, 22, 'rgba(255,255,255,0.15)', '$');
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.azulLinha;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'center';
  ctx.fillText('TOTAL GERAL DO PEDIDO', TG_X + TG_W / 2, y + FIN_H * 0.52);
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'top';
  ctx.fillText(fmtR(t.totalComIPI), TG_X + TG_W / 2, y + FIN_H * 0.62);

  y += FIN_H + GAP;

  // ── OBSERVAÇÕES ───────────────────────────────────────────────────────────
  if (OBS_TEXT) {
    ctx.fillStyle = C.azulSec;
    ctx.fillRect(0, y, W, SEC_H);
    drawIcon(ctx, PAD - 2, y + SEC_H / 2, 11, C.azulClaro, '✎', C.branco);
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = C.azulEscuro;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillText('OBSERVAÇÕES', PAD + 14, y + SEC_H / 2);
    y += SEC_H;

    ctx.fillStyle = C.cinzaLeve;
    ctx.fillRect(0, y, W, OBS_H - SEC_H);
    ctx.fillStyle = C.azulClaro;
    ctx.fillRect(0, y, 4, OBS_H - SEC_H);
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = C.textoSec;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    wrapText(ctx, OBS_TEXT, PAD + 4, y + 12, W - PAD * 2, 20);
    y += (OBS_H - SEC_H) + GAP;
  }

  // ── FOOTER ────────────────────────────────────────────────────────────────
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, FOOTER_H);
  ctx.fillStyle = C.azulLinha;
  ctx.fillRect(0, y, W, 2);

  // Logos/links footer — 4 blocos como na referência
  const footerItems = [
    { lbl: 'PARCEIROS', val: 'www.lord.com.br' },
    { lbl: 'QUALIDADE', val: 'ISO certificado' },
    { lbl: 'RESULTADOS', val: 'Desde 1995' },
    { lbl: 'COMPROMISSO', val: 'Entrega garantida' },
  ];
  const fW2 = W / footerItems.length;
  footerItems.forEach((fi, idx) => {
    const fx = idx * fW2;
    // ícone círculo
    drawIcon(ctx, fx + 22, y + FOOTER_H / 2, 12, 'rgba(255,255,255,0.18)', '★');
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.fillStyle = C.azulLinha;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(fi.lbl, fx + 40, y + FOOTER_H / 2 - 12);
    ctx.font = '10px Arial, sans-serif';
    ctx.fillStyle = C.branco;
    ctx.fillText(fi.val, fx + 40, y + FOOTER_H / 2 + 2);
    if (idx < footerItems.length - 1) {
      vLine(fx + fW2 - 1, y + 14, y + FOOTER_H - 14, 'rgba(255,255,255,0.15)', 1);
    }
  });

  // www.lord.com.br centralizado
  ctx.font = '9px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText(`www.lord.com.br  |  Gerado em ${new Date().toLocaleDateString('pt-BR')}`, W / 2, y + FOOTER_H - 6);

  return canvas;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function GeradorPedidos() {
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [form, setForm] = useState<FormPedido>(formVazio());
  const [erros, setErros] = useState<ErrosCampos>({});
  const [gerando, setGerando] = useState(false);
  const [etapaGeracao, setEtapaGeracao] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const abrirFormulario = () => {
    setForm(formVazio());
    setErros({});
    setPreviewUrl(null);
    setFormularioAberto(true);
  };

  const fecharFormulario = () => {
    setFormularioAberto(false);
    setPreviewUrl(null);
    setErros({});
  };

  const atualizar = (campo: keyof Omit<FormPedido, 'itens'>, valor: string) => {
    setForm(f => ({ ...f, [campo]: valor }));
    if (erros[campo as keyof ErrosCampos]) setErros(e => ({ ...e, [campo]: undefined }));
  };

  const atualizarItem = (id: string, campo: keyof ItemPedido, valor: string) => {
    setForm(f => ({ ...f, itens: f.itens.map(i => i.id === id ? { ...i, [campo]: valor } : i) }));
    if (erros.itens) setErros(e => ({ ...e, itens: undefined }));
  };

  const adicionarItem = () => setForm(f => ({ ...f, itens: [...f.itens, novoItem()] }));

  const removerItem = (id: string) => {
    setForm(f => ({ ...f, itens: f.itens.length > 1 ? f.itens.filter(i => i.id !== id) : f.itens }));
  };

  const handleGerar = async () => {
    const novosErros = validar(form);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      toast.error('Preencha todos os campos obrigatórios antes de gerar o pedido.');
      return;
    }

    setGerando(true);
    let obsFormatada = form.observacoes;

    try {
      // Etapa 1: IA formata as observações
      setEtapaGeracao('Processando com IA...');
      try {
        obsFormatada = await gerarObservacoesIA(form, form.observacoes);
      } catch (err) {
        // Se IA falhar, usa o texto original sem bloquear
        console.warn('IA indisponível, usando observações originais:', err);
      }

      // Etapa 2: Gerar imagem no canvas
      setEtapaGeracao('Montando o pedido...');
      await new Promise(r => setTimeout(r, 60));
      const canvas = gerarCanvas(form, obsFormatada);
      canvasRef.current = canvas;
      setPreviewUrl(canvas.toDataURL('image/png'));
      setFormularioAberto(false);
      toast.success('Pedido gerado com sucesso!');
    } catch {
      toast.error('Erro ao gerar o pedido. Tente novamente.');
    } finally {
      setGerando(false);
      setEtapaGeracao('');
    }
  };

  const baixarPNG = () => {
    if (!canvasRef.current) return;
    const link = document.createElement('a');
    link.download = `pedido-${form.nomeEmpresa.replace(/\s+/g, '-').toLowerCase()}-${form.dataEmissao}.png`;
    link.href = canvasRef.current.toDataURL('image/png');
    link.click();
    toast.success('Imagem PNG baixada!');
  };

  const baixarPDF = async () => {
    if (!canvasRef.current) return;
    try {
      const { jsPDF } = await import('jspdf');
      const canvas = canvasRef.current;
      const imgData = canvas.toDataURL('image/png');
      const W_MM = 297;
      const H_MM = (canvas.height / canvas.width) * W_MM;
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: [W_MM, H_MM] });
      pdf.addImage(imgData, 'PNG', 0, 0, W_MM, H_MM);
      pdf.save(`pedido-${form.nomeEmpresa.replace(/\s+/g, '-').toLowerCase()}-${form.dataEmissao}.pdf`);
      toast.success('PDF baixado com sucesso!');
    } catch {
      toast.error('Erro ao gerar PDF. Tente novamente.');
    }
  };

  const totais = calcTotaisGerais(form);

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gerador de Pedidos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gere pedidos comerciais profissionais no padrão LORD com IA
          </p>
        </div>
        {!formularioAberto && (
          <Button onClick={abrirFormulario} className="gap-2">
            <FileText className="w-4 h-4" />
            Gerar Arte
          </Button>
        )}
      </div>

      {/* Estado vazio */}
      {!formularioAberto && !previewUrl && (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 gap-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <FileText className="w-8 h-8 text-primary" />
            </div>
            <div className="text-center">
              <p className="text-base font-semibold text-foreground">Nenhum pedido gerado</p>
              <p className="text-sm text-muted-foreground mt-1">
                Preencha os dados e gere seu pedido comercial com IA
              </p>
            </div>
            <Button onClick={abrirFormulario} variant="outline" className="gap-2">
              <Plus className="w-4 h-4" />
              Gerar Arte
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Formulário */}
      {formularioAberto && (
        <div className="space-y-5">
          {Object.keys(erros).length > 0 && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-destructive">Campos obrigatórios não preenchidos</p>
                <p className="text-xs text-destructive/80 mt-0.5">Preencha todos os campos destacados antes de gerar a arte.</p>
              </div>
            </div>
          )}

          {/* Dados do Cliente */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Building2 className="w-4 h-4 text-primary" />
                </div>
                Dados do Cliente
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="nomeEmpresa">Nome da Empresa <span className="text-destructive">*</span></Label>
                <Input id="nomeEmpresa" placeholder="Ex: Empresa XYZ Ltda" value={form.nomeEmpresa}
                  onChange={e => atualizar('nomeEmpresa', e.target.value)}
                  className={cn(erros.nomeEmpresa && 'border-destructive')} />
                {erros.nomeEmpresa && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.nomeEmpresa}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="cnpj" className="flex items-center gap-1"><Hash className="w-3.5 h-3.5 text-muted-foreground" />CNPJ <span className="text-destructive">*</span></Label>
                <Input id="cnpj" placeholder="00.000.000/0000-00" value={form.cnpj}
                  onChange={e => atualizar('cnpj', formatCNPJ(e.target.value))}
                  className={cn(erros.cnpj && 'border-destructive')} />
                {erros.cnpj && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.cnpj}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dataEmissao" className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-muted-foreground" />Data de Emissão <span className="text-destructive">*</span></Label>
                <Input id="dataEmissao" type="date" value={form.dataEmissao}
                  onChange={e => atualizar('dataEmissao', e.target.value)}
                  className={cn(erros.dataEmissao && 'border-destructive')} />
                {erros.dataEmissao && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.dataEmissao}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="enderecoEntrega" className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-muted-foreground" />Endereço de Entrega <span className="text-destructive">*</span></Label>
                <Input id="enderecoEntrega" placeholder="Rua, número, bairro, cidade - UF" value={form.enderecoEntrega}
                  onChange={e => atualizar('enderecoEntrega', e.target.value)}
                  className={cn(erros.enderecoEntrega && 'border-destructive')} />
                {erros.enderecoEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.enderecoEntrega}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Materiais */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Package className="w-4 h-4 text-primary" />
                  </div>
                  Materiais do Pedido
                </CardTitle>
                <Button variant="outline" size="sm" onClick={adicionarItem} className="gap-1.5 h-8 text-xs">
                  <Plus className="w-3.5 h-3.5" />Adicionar Material
                </Button>
              </div>
              {erros.itens && <p className="text-xs text-destructive flex items-center gap-1 mt-1"><AlertCircle className="w-3 h-3" />{erros.itens}</p>}
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="hidden lg:grid grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2 px-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Material</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cód. Interno</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Qtd (kg)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor/kg (R$)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">IPI %</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">ICMS % <span className="normal-case font-normal">(inf.)</span></span>
                <span className="w-8" />
              </div>

              {form.itens.map(item => {
                const ci = calcItem(item);
                const temDados = item.material && item.quantidade && item.valorUnitario;
                return (
                  <div key={item.id} className={cn(
                    "rounded-xl border p-3 space-y-3",
                    erros.itens && (!item.material || !item.quantidade || !item.valorUnitario)
                      ? 'border-destructive/40 bg-destructive/5'
                      : 'border-border bg-muted/30'
                  )}>
                    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2">
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Material</Label>
                        <Select value={item.material} onValueChange={v => atualizarItem(item.id, 'material', v)}>
                          <SelectTrigger className={cn('h-9', erros.itens && !item.material && 'border-destructive')}>
                            <SelectValue placeholder="Selecionar" />
                          </SelectTrigger>
                          <SelectContent>
                            {MATERIAIS_LISTA.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Cód. Interno</Label>
                        <Input placeholder="Ex: 001234" value={item.codigoInterno}
                          onChange={e => atualizarItem(item.id, 'codigoInterno', e.target.value)} className="h-9" />
                      </div>
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Qtd (kg)</Label>
                        <Input type="number" placeholder="0" min="0" step="0.01" value={item.quantidade}
                          onChange={e => atualizarItem(item.id, 'quantidade', e.target.value)}
                          className={cn('h-9', erros.itens && !item.quantidade && 'border-destructive')} />
                      </div>
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Valor/kg (R$)</Label>
                        <Input placeholder="0,00" value={item.valorUnitario}
                          onChange={e => atualizarItem(item.id, 'valorUnitario', formatCurrency(e.target.value))}
                          className={cn('h-9', erros.itens && !item.valorUnitario && 'border-destructive')} />
                      </div>
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">IPI %</Label>
                        <Input type="number" placeholder="0" min="0" max="100" step="0.01" value={item.ipi}
                          onChange={e => atualizarItem(item.id, 'ipi', e.target.value)} className="h-9" />
                      </div>
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">ICMS % (informativo)</Label>
                        <Input type="number" placeholder="0" min="0" max="100" step="0.01" value={item.icms}
                          onChange={e => atualizarItem(item.id, 'icms', e.target.value)} className="h-9" />
                      </div>
                      <div className="flex items-end justify-end lg:justify-center">
                        <Button variant="ghost" size="icon"
                          className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removerItem(item.id)} disabled={form.itens.length === 1}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                    {temDados && (
                      <div className="flex flex-wrap gap-2 pt-1 border-t border-border/60">
                        <Badge variant="secondary" className="text-xs">Subtotal: {fmtR(ci.subtotal)}</Badge>
                        {(parseFloat(item.ipi) || 0) > 0 && (
                          <Badge variant="secondary" className="text-xs">+ IPI: {fmtR(ci.valorIPI)}</Badge>
                        )}
                        <Badge className="text-xs">Total c/ IPI: {fmtR(ci.totalComIPI)}</Badge>
                        {(parseFloat(item.icms) || 0) > 0 && (
                          <Badge variant="outline" className="text-xs text-muted-foreground">
                            ICMS {item.icms}% — incluso no preço
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {totais.subtotal > 0 && (
                <div className="flex flex-wrap justify-end gap-3 pt-1">
                  <Badge variant="outline" className="text-xs gap-1">
                    <Package className="w-3 h-3" />
                    {totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg
                  </Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    <DollarSign className="w-3 h-3" />Subtotal: {fmtR(totais.subtotal)}
                  </Badge>
                  <Badge className="text-xs gap-1">Total c/ IPI: {fmtR(totais.totalComIPI)}</Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Condições Comerciais */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <CreditCard className="w-4 h-4 text-primary" />
                </div>
                Condições Comerciais
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="condicaoPagamento" className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />Cond. Pagamento <span className="text-destructive">*</span>
                </Label>
                <Input id="condicaoPagamento" placeholder="Ex: 30/60 dias, 28 DDL..."
                  value={form.condicaoPagamento}
                  onChange={e => atualizar('condicaoPagamento', e.target.value)}
                  className={cn(erros.condicaoPagamento && 'border-destructive')} />
                {erros.condicaoPagamento && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.condicaoPagamento}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-muted-foreground" />Frete <span className="text-destructive">*</span>
                </Label>
                <Select value={form.tipoFrete} onValueChange={v => atualizar('tipoFrete', v)}>
                  <SelectTrigger className={cn(erros.tipoFrete && 'border-destructive')}>
                    <SelectValue placeholder="Selecionar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="FOB">FOB — por conta do comprador</SelectItem>
                    <SelectItem value="CIF">CIF — por conta do vendedor</SelectItem>
                  </SelectContent>
                </Select>
                {erros.tipoFrete && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.tipoFrete}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="dataEntrega" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />Data de Entrega <span className="text-destructive">*</span>
                </Label>
                <Input id="dataEntrega" type="date" value={form.dataEntrega}
                  onChange={e => atualizar('dataEntrega', e.target.value)}
                  className={cn(erros.dataEntrega && 'border-destructive')} />
                {erros.dataEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.dataEntrega}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="periodoEntrega" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />Período de Entrega <span className="text-destructive">*</span>
                </Label>
                <Input id="periodoEntrega" placeholder="Ex: Manhã, Tarde, Integral" value={form.periodoEntrega}
                  onChange={e => atualizar('periodoEntrega', e.target.value)}
                  className={cn(erros.periodoEntrega && 'border-destructive')} />
                {erros.periodoEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.periodoEntrega}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Observações */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <ClipboardList className="w-4 h-4 text-primary" />
                </div>
                Observações
                <Badge variant="secondary" className="text-xs gap-1 ml-1">
                  <Sparkles className="w-3 h-3" />Aprimorado pela IA
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="Digite suas observações livremente. A IA irá formatá-las de forma profissional no pedido..."
                value={form.observacoes} onChange={e => atualizar('observacoes', e.target.value)}
                rows={3} className="resize-none" />
              <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                A IA irá formatar e melhorar o texto das observações automaticamente ao gerar o pedido.
              </p>
            </CardContent>
          </Card>

          {/* Resumo */}
          {totais.subtotal > 0 && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal de Materiais</span>
                    <span className="font-medium">{fmtR(totais.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total IPI</span>
                    <span className="font-medium">{fmtR(totais.totalIPI)}</span>
                  </div>
                  <div className="flex justify-between font-semibold border-t border-primary/20 pt-1.5">
                    <span className="text-foreground">Total com IPI</span>
                    <span className="text-primary">{fmtR(totais.totalComIPI)}</span>
                  </div>
                  {totais.totalICMS > 0 && (
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>ICMS informativo (já incluso no preço)</span>
                      <span>{fmtR(totais.totalICMS)}</span>
                    </div>
                  )}
                  {form.tipoFrete && (
                    <div className="flex justify-between text-xs text-muted-foreground border-t border-primary/10 pt-1.5">
                      <span>Frete</span>
                      <span className="font-medium">{form.tipoFrete}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Total em kg</span>
                    <span>{totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botões */}
          <div className="flex items-center justify-between gap-3 pb-6">
            <Button variant="outline" onClick={fecharFormulario} className="gap-2" disabled={gerando}>
              <X className="w-4 h-4" />Cancelar
            </Button>
            <Button onClick={handleGerar} disabled={gerando} className="gap-2 min-w-52">
              {gerando ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  {etapaGeracao || 'Aguarde...'}
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Gerar Pedido com IA
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Preview */}
      {previewUrl && (
        <div className="space-y-4">
          <Card className="border-primary/30">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-base">
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Eye className="w-4 h-4 text-primary" />
                  </div>
                  Preview do Pedido
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={baixarPNG} className="gap-1.5 h-8 text-xs">
                    <ImageIcon className="w-3.5 h-3.5" />PNG
                  </Button>
                  <Button size="sm" onClick={baixarPDF} className="gap-1.5 h-8 text-xs">
                    <Download className="w-3.5 h-3.5" />PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-hidden rounded-b-xl">
              <img src={previewUrl} alt="Preview do pedido" className="w-full h-auto block" />
            </CardContent>
          </Card>

          <div className="flex items-center justify-between gap-3 pb-4">
            <Button variant="outline" onClick={abrirFormulario} className="gap-2">
              <Plus className="w-4 h-4" />Novo Pedido
            </Button>
            <div className="flex gap-2">
              <Button variant="outline" onClick={baixarPNG} className="gap-2">
                <ImageIcon className="w-4 h-4" />Baixar PNG
              </Button>
              <Button onClick={baixarPDF} className="gap-2">
                <Download className="w-4 h-4" />Baixar PDF
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
