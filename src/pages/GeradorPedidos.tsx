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

// ─── Canvas — Layout profissional do Pedido Comercial LORD ──────────────────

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

function gerarCanvas(form: FormPedido, obsFormatada: string): HTMLCanvasElement {
  const W = 1240;
  const PAD = 50;
  const t = calcTotaisGerais(form);
  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  const hasICMS = itensValidos.some(i => parseFloat(i.icms) > 0);

  // Cores LORD
  const C = {
    azulEscuro:  '#0A1F3D',
    azulMedio:   '#0D3473',
    azulClaro:   '#1565C0',
    azulAccent:  '#1E88E5',
    azulBg:      '#E8F0FE',
    azulLinha:   '#BBDEFB',
    branco:      '#FFFFFF',
    cinzaLeve:   '#F8FAFF',
    cinzaMedio:  '#F0F4F8',
    cinzaTexto:  '#546E7A',
    preto:       '#1A1A2E',
    verde:       '#2E7D32',
  };

  // Medidas fixas
  const HEADER_H     = 120;
  const ACCENT_H     = 6;
  const SEC_H        = 34;
  const CLIENT_H     = 118;
  const TH_H         = 36;
  const ROW_H        = 40;
  const SUMMARY_H    = 34 + (3 + (hasICMS ? 1 : 0)) * 32 + 44; // header + linhas + total
  const OBS_TEXT     = obsFormatada.trim();
  const OBS_H        = OBS_TEXT ? 28 + 68 : 0;
  const INFO_H       = 72; // frete/pagamento/entrega em rodapé
  const FOOTER_H     = 60;
  const GAP          = 16;

  const H =
    HEADER_H + ACCENT_H +
    SEC_H + CLIENT_H + GAP +
    SEC_H + TH_H + itensValidos.length * ROW_H + GAP +
    SUMMARY_H + GAP +
    (OBS_H ? OBS_H + GAP : 0) +
    INFO_H + GAP +
    FOOTER_H + 20;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // ── Fundo ────────────────────────────────────────────────────────────────
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, 0, W, H);

  // Faixa lateral esquerda decorativa
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, 0, 8, H);

  // ── HEADER ───────────────────────────────────────────────────────────────
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(8, 0, W - 8, HEADER_H);

  // LORD — logotipo em texto
  ctx.save();
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 62px Arial Black, Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.letterSpacing = '4px';
  ctx.fillText('LORD', PAD, HEADER_H / 2 - 10);
  ctx.restore();

  ctx.fillStyle = C.azulAccent;
  ctx.font = '13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('P O L Í M E R O S', PAD + 2, HEADER_H / 2 + 22);

  // Linha separadora vertical no header
  ctx.fillStyle = C.azulAccent;
  ctx.fillRect(W / 2 - 1, 20, 1, HEADER_H - 40);

  // Título do documento (direita)
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';
  ctx.fillText('PEDIDO COMERCIAL', W - PAD, HEADER_H / 2 - 16);

  ctx.fillStyle = C.azulLinha;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`Emissão: ${fmtData(form.dataEmissao)}`, W - PAD, HEADER_H / 2 + 10);

  ctx.textAlign = 'left';

  // ── ACCENT LINE ──────────────────────────────────────────────────────────
  // Gradiente visual com 3 faixas
  ctx.fillStyle = C.azulAccent;
  ctx.fillRect(8, HEADER_H, (W - 8) * 0.6, ACCENT_H);
  ctx.fillStyle = C.azulMedio;
  ctx.fillRect(8 + (W - 8) * 0.6, HEADER_H, (W - 8) * 0.25, ACCENT_H);
  ctx.fillStyle = C.azulClaro;
  ctx.fillRect(8 + (W - 8) * 0.85, HEADER_H, (W - 8) * 0.15, ACCENT_H);

  let y = HEADER_H + ACCENT_H;

  // ── Helper: section title ─────────────────────────────────────────────────
  const secTitle = (title: string, yPos: number) => {
    ctx.fillStyle = C.azulMedio;
    ctx.fillRect(8, yPos, W - 8, SEC_H);
    // acento lateral
    ctx.fillStyle = C.azulAccent;
    ctx.fillRect(8, yPos, 4, SEC_H);
    ctx.fillStyle = C.branco;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, PAD, yPos + SEC_H / 2);
  };

  // ── DADOS DO CLIENTE ──────────────────────────────────────────────────────
  secTitle('● DADOS DO CLIENTE', y);
  y += SEC_H;

  ctx.fillStyle = C.cinzaLeve;
  ctx.fillRect(8, y, W - 8, CLIENT_H);
  // borda inferior
  ctx.fillStyle = C.azulLinha;
  ctx.fillRect(8, y + CLIENT_H - 1, W - 8, 1);

  const lbl = (t: string, lx: number, ly: number) => {
    ctx.fillStyle = C.azulClaro;
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(t.toUpperCase(), lx, ly);
  };
  const val = (t: string, lx: number, ly: number, size = 13, bold = false) => {
    ctx.fillStyle = C.preto;
    ctx.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(t, lx, ly);
  };

  const row1y = y + 16;
  const row2y = row1y + 34;
  const row3y = row2y + 34;

  // Row 1
  lbl('Empresa / Cliente', PAD, row1y);
  val(form.nomeEmpresa.toUpperCase(), PAD, row1y + 13, 15, true);

  lbl('CNPJ', W * 0.62, row1y);
  val(form.cnpj, W * 0.62, row1y + 13, 14);

  // Row 2
  lbl('Endereço de Entrega', PAD, row2y);
  val(form.enderecoEntrega, PAD, row2y + 13);

  // Row 3
  lbl('Data de Entrega', PAD, row3y);
  val(fmtData(form.dataEntrega), PAD, row3y + 13);

  lbl('Período', PAD + 200, row3y);
  val(form.periodoEntrega, PAD + 200, row3y + 13);

  lbl('Condição de Pagamento', W * 0.45, row3y);
  val(form.condicaoPagamento, W * 0.45, row3y + 13);

  lbl('Frete', W * 0.72, row3y);
  // Badge visual para FOB/CIF
  const freteBg = form.tipoFrete === 'CIF' ? C.verde : C.azulClaro;
  ctx.fillStyle = freteBg;
  ctx.beginPath();
  ctx.roundRect(W * 0.72, row3y + 11, 52, 20, 4);
  ctx.fill();
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(form.tipoFrete, W * 0.72 + 10, row3y + 21);
  ctx.textBaseline = 'top';

  y += CLIENT_H + GAP;

  // ── TABELA DE ITENS ───────────────────────────────────────────────────────
  secTitle('● ITENS DO PEDIDO', y);
  y += SEC_H;

  // Colunas
  const COLS = [
    { label: 'MATERIAL',       x: PAD,       w: 148 },
    { label: 'CÓD.',           x: PAD + 148, w: 100 },
    { label: 'QTD (kg)',       x: PAD + 248, w: 104 },
    { label: 'VLR UNIT/kg',    x: PAD + 352, w: 120 },
    { label: 'IPI %',          x: PAD + 472, w: 70  },
    { label: 'VALOR IPI',      x: PAD + 542, w: 120 },
    { label: 'ICMS %',         x: PAD + 662, w: 74  },
    { label: 'TOTAL C/ IPI',   x: PAD + 736, w: 160 },
  ];

  // Header da tabela
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(8, y, W - 8, TH_H);
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  COLS.forEach(c => ctx.fillText(c.label, c.x, y + TH_H / 2));
  y += TH_H;

  // Linhas
  itensValidos.forEach((item, idx) => {
    const ci = calcItem(item);
    const bg = idx % 2 === 0 ? C.branco : C.cinzaMedio;
    ctx.fillStyle = bg;
    ctx.fillRect(8, y, W - 8, ROW_H);

    // borda inferior leve
    ctx.fillStyle = C.azulLinha;
    ctx.fillRect(8, y + ROW_H - 1, W - 8, 1);

    ctx.fillStyle = C.preto;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.material, COLS[0].x, y + ROW_H / 2);

    ctx.font = '12px Arial, sans-serif';
    ctx.fillText(item.codigoInterno || '—', COLS[1].x, y + ROW_H / 2);
    ctx.fillText(
      `${(parseFloat(item.quantidade) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })}`,
      COLS[2].x, y + ROW_H / 2
    );
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      COLS[3].x, y + ROW_H / 2
    );

    const ipiNum = parseFloat(item.ipi) || 0;
    ctx.fillStyle = ipiNum > 0 ? C.azulMedio : C.cinzaTexto;
    ctx.fillText(`${ipiNum}%`, COLS[4].x, y + ROW_H / 2);

    ctx.fillStyle = C.preto;
    ctx.fillText(fmtR(ci.valorIPI), COLS[5].x, y + ROW_H / 2);

    // ICMS em itálico cinza
    const icmsNum = parseFloat(item.icms) || 0;
    ctx.fillStyle = C.cinzaTexto;
    ctx.font = 'italic 11px Arial, sans-serif';
    ctx.fillText(icmsNum > 0 ? `${icmsNum}%*` : '—', COLS[6].x, y + ROW_H / 2);

    // Total com IPI em destaque
    ctx.fillStyle = C.azulMedio;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(fmtR(ci.totalComIPI), COLS[7].x, y + ROW_H / 2);

    y += ROW_H;
  });

  // Nota ICMS
  if (hasICMS) {
    ctx.fillStyle = C.cinzaTexto;
    ctx.font = 'italic 10px Arial, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('* ICMS já incluso no preço unitário — valor apresentado para fins informativos', PAD, y + 5);
    y += 18;
  }

  y += GAP;

  // ── RESUMO FINANCEIRO ─────────────────────────────────────────────────────
  const TOT_W = 420;
  const TOT_X = W - PAD - TOT_W;
  const TOT_PAD = 18;

  // Info kg + frete no lado esquerdo
  ctx.fillStyle = C.azulBg;
  ctx.beginPath();
  ctx.roundRect(PAD, y, 320, SUMMARY_H, 8);
  ctx.fill();
  ctx.fillStyle = C.azulMedio;
  ctx.fillRect(PAD, y, 4, SUMMARY_H);

  ctx.fillStyle = C.azulMedio;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('TOTAL EM KG', PAD + 16, y + 16);
  ctx.fillStyle = C.preto;
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText(
    `${t.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
    PAD + 16, y + 32
  );

  ctx.fillStyle = C.azulMedio;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('TIPO DE FRETE', PAD + 16, y + 68);
  const fBg = form.tipoFrete === 'CIF' ? C.verde : C.azulClaro;
  ctx.fillStyle = fBg;
  ctx.beginPath();
  ctx.roundRect(PAD + 16, y + 82, 70, 24, 5);
  ctx.fill();
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(form.tipoFrete, PAD + 33, y + 82 + 12);

  // Caixa resumo financeiro
  ctx.fillStyle = C.cinzaLeve;
  ctx.beginPath();
  ctx.roundRect(TOT_X, y, TOT_W, SUMMARY_H, 8);
  ctx.fill();
  ctx.strokeStyle = C.azulLinha;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(TOT_X, y, TOT_W, SUMMARY_H, 8);
  ctx.stroke();

  // Header resumo
  ctx.fillStyle = C.azulMedio;
  ctx.beginPath();
  ctx.roundRect(TOT_X, y, TOT_W, 34, [8, 8, 0, 0]);
  ctx.fill();
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESUMO FINANCEIRO', TOT_X + TOT_PAD, y + 17);

  let ty = y + 34 + 6;
  const addLine = (lbl: string, val: string, bold = false, color = C.preto) => {
    ctx.fillStyle = C.cinzaTexto;
    ctx.font = `${bold ? 'bold ' : ''}10px Arial, sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, TOT_X + TOT_PAD, ty + 16);
    ctx.fillStyle = color;
    ctx.font = `${bold ? 'bold ' : ''}${bold ? '14' : '13'}px Arial, sans-serif`;
    ctx.textAlign = 'right';
    ctx.fillText(val, TOT_X + TOT_W - TOT_PAD, ty + 16);
    ctx.textAlign = 'left';
    ty += 32;
  };

  addLine('Subtotal de materiais', fmtR(t.subtotal));
  addLine('Total IPI', fmtR(t.totalIPI));

  // Divider
  ctx.strokeStyle = C.azulLinha;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(TOT_X + TOT_PAD, ty - 4);
  ctx.lineTo(TOT_X + TOT_W - TOT_PAD, ty - 4);
  ctx.stroke();

  addLine('Total com IPI', fmtR(t.totalComIPI), true, C.azulMedio);

  if (hasICMS) {
    addLine('ICMS (informativo — incluso no preço)', fmtR(t.totalICMS), false, C.cinzaTexto);
  }

  // Total geral — caixa azul escuro
  ctx.fillStyle = C.azulEscuro;
  ctx.beginPath();
  ctx.roundRect(TOT_X, ty, TOT_W, 44, [0, 0, 8, 8]);
  ctx.fill();
  ctx.fillStyle = C.branco;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOTAL GERAL DO PEDIDO', TOT_X + TOT_PAD, ty + 22);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(fmtR(t.totalComIPI), TOT_X + TOT_W - TOT_PAD, ty + 22);
  ctx.textAlign = 'left';

  y += SUMMARY_H + GAP;

  // ── OBSERVAÇÕES ───────────────────────────────────────────────────────────
  if (OBS_TEXT) {
    secTitle('● OBSERVAÇÕES', y);
    y += SEC_H;

    ctx.fillStyle = C.cinzaLeve;
    ctx.fillRect(8, y, W - 8, OBS_H - SEC_H);
    ctx.fillStyle = C.azulAccent;
    ctx.fillRect(8, y, 4, OBS_H - SEC_H);

    ctx.fillStyle = C.cinzaTexto;
    ctx.font = '13px Arial, sans-serif';
    ctx.textBaseline = 'top';
    wrapText(ctx, OBS_TEXT, PAD, y + 12, W - PAD * 2, 20);
    y += (OBS_H - SEC_H) + GAP;
  }

  // ── FAIXA DE INFO COMERCIAL ───────────────────────────────────────────────
  ctx.fillStyle = C.azulBg;
  ctx.fillRect(8, y, W - 8, INFO_H);
  ctx.fillStyle = C.azulLinha;
  ctx.fillRect(8, y, W - 8, 1);
  ctx.fillRect(8, y + INFO_H - 1, W - 8, 1);

  const infoItems = [
    { icon: '💳', label: 'PAGAMENTO', val: form.condicaoPagamento },
    { icon: '🚛', label: 'FRETE', val: form.tipoFrete },
    { icon: '📅', label: 'ENTREGA', val: `${fmtData(form.dataEntrega)} — ${form.periodoEntrega}` },
    { icon: '📍', label: 'ENDEREÇO', val: form.enderecoEntrega },
  ];
  const infoW = (W - 8 - PAD * 2) / infoItems.length;
  infoItems.forEach((item, idx) => {
    const ix = PAD + idx * infoW;
    ctx.fillStyle = C.azulClaro;
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(item.label, ix, y + 12);
    ctx.fillStyle = C.preto;
    ctx.font = '11px Arial, sans-serif';
    // truncar texto longo
    let txt = item.val;
    while (ctx.measureText(txt).width > infoW - 16 && txt.length > 8) {
      txt = txt.slice(0, -4) + '...';
    }
    ctx.fillText(txt, ix, y + 26);
    // separador vertical
    if (idx < infoItems.length - 1) {
      ctx.fillStyle = C.azulLinha;
      ctx.fillRect(ix + infoW - 1, y + 8, 1, INFO_H - 16);
    }
  });

  y += INFO_H + GAP;

  // ── FOOTER ────────────────────────────────────────────────────────────────
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(8, y, W - 8, FOOTER_H);
  ctx.fillStyle = C.azulAccent;
  ctx.fillRect(8, y, W - 8, 3);

  ctx.fillStyle = C.branco;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LORD POLÍMEROS', PAD, y + FOOTER_H / 2 - 8);
  ctx.fillStyle = C.azulLinha;
  ctx.font = '11px Arial, sans-serif';
  ctx.fillText('www.lord.com.br', PAD, y + FOOTER_H / 2 + 10);

  ctx.fillStyle = C.azulLinha;
  ctx.font = '10px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Documento gerado em ${new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })} | BlueResin CRM`,
    W / 2, y + FOOTER_H / 2
  );

  ctx.fillStyle = C.branco;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('Pedido Comercial', W - PAD, y + FOOTER_H / 2 - 8);
  ctx.fillStyle = C.azulLinha;
  ctx.font = '10px Arial, sans-serif';
  ctx.fillText(`Emissão: ${fmtData(form.dataEmissao)}`, W - PAD, y + FOOTER_H / 2 + 10);
  ctx.textAlign = 'left';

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
