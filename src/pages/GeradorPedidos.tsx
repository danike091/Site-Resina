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
  materialOutros: string;
  codigoInterno: string;
  quantidade: string;
  valorUnitario: string;
  ipi: string;
  icms: string;
}

export const MATERIAL_OUTROS = '__OUTROS__';

function materialEfetivo(item: ItemPedido): string {
  return item.material === MATERIAL_OUTROS ? item.materialOutros.trim() : item.material;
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
  itens: [{ id: '1', material: '', materialOutros: '', codigoInterno: '', quantidade: '', valorUnitario: '', ipi: '', icms: '' }],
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
  return { id: Date.now().toString(), material: '', materialOutros: '', codigoInterno: '', quantidade: '', valorUnitario: '', ipi: '', icms: '' };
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
  const validos = form.itens.filter(i => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  if (validos.length === 0) e.itens = 'Adicione ao menos um material com material, quantidade e valor preenchidos';
  return e;
}

function calcTotaisGerais(form: FormPedido) {
  const itensValidos = form.itens.filter(i => materialEfetivo(i) && i.quantidade && i.valorUnitario);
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

  const itensValidos = form.itens.filter(i => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  const resumoItens = itensValidos.map(i =>
    `${materialEfetivo(i)}${i.codigoInterno ? ` (cód. ${i.codigoInterno})` : ''}: ${i.quantidade} kg a R$ ${i.valorUnitario}/kg, IPI ${i.ipi || 0}%${parseFloat(i.icms) > 0 ? `, ICMS ${i.icms}% incluso` : ''}`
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

// ─── Canvas — Layout fiel ao modelo PDF de referência ───────────────────────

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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number | number[], fill: string, stroke?: string, sw = 1) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.stroke(); }
}

function gerarCanvas(form: FormPedido, obsFormatada: string): HTMLCanvasElement {
  // Paleta exata do modelo de referência
  const C = {
    azulEscuro:  '#0D2B5E',  // header / seção headers / tabela header
    azulMedio:   '#1a3a6b',  // gradiente header
    azulClaro:   '#2B5EAF',  // label azul, badge frete azul
    azulLabel:   '#3B82F6',  // texto label (CNPJ, DATA, etc)
    azulLinha:   '#6B9FD4',  // linha separadora header
    azulBg:      '#E8F0FB',  // fundo seção dados cliente
    branco:      '#FFFFFF',
    cinzaLeve:   '#F5F7FA',  // fundo alternado linhas
    cinzaBorda:  '#D1D9E6',  // borda suave
    cinzaTexto:  '#666E7A',  // texto label pequeno
    pretoTexto:  '#1A1A2E',  // texto principal
    azulTotal:   '#1B4F9B',  // total c/ IPI na tabela (negrito azul)
    verde:       '#1E6B35',  // texto badge CIF
    verdeBg:     '#27AE60',  // fundo badge CIF (verde sólido)
    verdeBadge:  '#FFFFFF',  // texto dentro badge CIF
    ipiAzul:     '#2563EB',  // texto IPI% (azul)
    icmsGray:    '#9CA3AF',  // ICMS% (cinza)
    resumoBg:    '#EBF2FF',  // fundo resumo financeiro lado esquerdo
    totalBg:     '#0D2B5E',  // fundo total geral
    rodapeBg:    '#F0F5FF',  // fundo rodapé resumo
  };

  const t = calcTotaisGerais(form);
  const itensValidos = form.itens.filter(i => materialEfetivo(i) && i.quantidade && i.valorUnitario);
  const hasICMS = itensValidos.some(i => parseFloat(i.icms) > 0);
  const OBS_TEXT = obsFormatada.trim();

  // Escala 2x para alta resolução
  const SCALE = 2;
  const W = 1200;
  const PAD = 40;

  // Alturas das seções
  const HEADER_H = 100;
  const INFO_H = 145;
  const SEC_H = 34;   // cabeçalho de seção ("• DADOS DO CLIENTE")
  const TH_H = 36;    // header da tabela de itens
  const ROW_H = 42;   // linha de item
  const NOTA_H = 24;  // nota ICMS*
  const GAP = 16;

  // Resumo financeiro
  const FIN_LINHAS = 3 + (hasICMS ? 1 : 0); // subtotal + ipi + total c/ipi + [icms]
  const FIN_H = Math.max(170, 40 + FIN_LINHAS * 34 + 50);

  // Observações
  const OBS_LINHAS = OBS_TEXT ? Math.ceil(OBS_TEXT.length / 120) + 1 : 0;
  const OBS_BODY_H = OBS_TEXT ? Math.max(70, OBS_LINHAS * 22 + 30) : 0;
  const OBS_TOTAL_H = OBS_TEXT ? SEC_H + OBS_BODY_H + GAP : 0;

  // Rodapé resumo (PAGAMENTO / FRETE / ENTREGA / ENDEREÇO)
  const RODAPE_H = 64;
  const FOOTER_H = 52;

  const H =
    HEADER_H +
    SEC_H + INFO_H +
    SEC_H + TH_H + itensValidos.length * ROW_H + (hasICMS ? NOTA_H : 0) + GAP +
    FIN_H + GAP +
    OBS_TOTAL_H +
    RODAPE_H +
    FOOTER_H;

  const canvas = document.createElement('canvas');
  canvas.width = W * SCALE;
  canvas.height = H * SCALE;
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;
  const ctx = canvas.getContext('2d')!;
  ctx.scale(SCALE, SCALE);

  // Fundo branco total
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, 0, W, H);

  // Helpers
  const hLine = (x1: number, yy: number, x2: number, color: string, lw = 1) => {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke(); ctx.restore();
  };
  const vLine = (xx: number, y1: number, y2: number, color: string, lw = 1) => {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.moveTo(xx, y1); ctx.lineTo(xx, y2); ctx.stroke(); ctx.restore();
  };

  // ─── HEADER ──────────────────────────────────────────────────────────────
  // Fundo azul escuro com leve degradê
  const grad = ctx.createLinearGradient(0, 0, 0, HEADER_H);
  grad.addColorStop(0, '#0D2B5E');
  grad.addColorStop(1, '#112F68');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, HEADER_H);

  // Linha azul brilhante na base do header
  ctx.fillStyle = '#4A90D9';
  ctx.fillRect(0, HEADER_H - 3, W, 3);

  // ── Logo LORD ──
  ctx.font = 'bold 58px "Arial Black", Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillText('LORD', PAD, 68);

  // POLÍMEROS abaixo do LORD
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = '#7EB3E0';
  ctx.letterSpacing = '3px';
  ctx.fillText('POLÍMEROS', PAD + 2, 86);
  ctx.letterSpacing = '0px';

  // Divisor vertical no centro
  vLine(W / 2, 20, HEADER_H - 20, 'rgba(255,255,255,0.25)', 1);

  // ── Lado direito: PEDIDO COMERCIAL ──
  ctx.font = 'bold 28px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('PEDIDO COMERCIAL', W - PAD, 52);

  // Emissão
  ctx.font = '13px Arial, sans-serif';
  ctx.fillStyle = '#A8C8E8';
  ctx.fillText(`Emissão: ${fmtData(form.dataEmissao)}`, W - PAD, 72);

  ctx.textAlign = 'left';

  let y = HEADER_H;

  // ─── SEÇÃO: DADOS DO CLIENTE ─────────────────────────────────────────────
  // Cabeçalho da seção
  ctx.fillStyle = C.azulBg;
  ctx.fillRect(0, y, W, SEC_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  // Bullet point •
  ctx.fillStyle = C.azulClaro;
  ctx.font = 'bold 14px Arial';
  ctx.textBaseline = 'middle';
  ctx.fillText('•', PAD, y + SEC_H / 2);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.fillText(' DADOS DO CLIENTE', PAD + 14, y + SEC_H / 2);
  hLine(0, y + SEC_H, W, C.cinzaBorda, 1);
  y += SEC_H;

  // Corpo dados do cliente
  ctx.fillStyle = C.branco;
  ctx.fillRect(0, y, W, INFO_H);

  const lbl = (txt: string, lx: number, ly: number) => {
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.fillStyle = C.azulLabel;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(txt, lx, ly);
  };
  const val = (txt: string, lx: number, ly: number, size = 13, bold = false, color = C.pretoTexto) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(txt, lx, ly);
  };
  // Trunca o texto com reticências quando passa da largura máxima (em px),
  // evitando que nomes grandes sobreponham o conteúdo ao lado.
  const valTrunc = (txt: string, lx: number, ly: number, maxWidth: number, size = 13, bold = false, color = C.pretoTexto) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Arial, sans-serif`;
    ctx.fillStyle = color;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    if (ctx.measureText(txt).width <= maxWidth) { ctx.fillText(txt, lx, ly); return; }
    let cortado = txt;
    while (cortado.length > 0 && ctx.measureText(cortado + '…').width > maxWidth) {
      cortado = cortado.slice(0, -1);
    }
    ctx.fillText(cortado + '…', lx, ly);
  };

  // Layout: col1 (empresa/endereço) | col2 (CNPJ) à direita
  const col1x = PAD;
  const col2x = W - PAD - 260;
  const r1y = y + 16;
  const r2y = r1y + 46;
  const r3y = r2y + 44;

  // EMPRESA / CLIENTE
  lbl('EMPRESA / CLIENTE', col1x, r1y);
  valTrunc(form.nomeEmpresa.toUpperCase(), col1x, r1y + 13, col2x - col1x - 20, 16, true);

  // CNPJ
  lbl('CNPJ', col2x, r1y);
  val(form.cnpj, col2x, r1y + 13, 13);

  // ENDEREÇO DE ENTREGA
  lbl('ENDEREÇO DE ENTREGA', col1x, r2y);
  valTrunc(form.enderecoEntrega, col1x, r2y + 13, col2x - col1x - 20, 13);

  // Linha 3: DATA DE ENTREGA | PERÍODO | CONDIÇÃO DE PAGAMENTO | FRETE
  const c3a = col1x;
  const c3b = col1x + 180;
  const c3c = col1x + 380;
  const c3d = W - PAD - 100;

  lbl('DATA DE ENTREGA', c3a, r3y);
  val(fmtData(form.dataEntrega), c3a, r3y + 13, 13);

  lbl('PERÍODO', c3b, r3y);
  valTrunc(form.periodoEntrega, c3b, r3y + 13, c3c - c3b - 12, 13);

  lbl('CONDIÇÃO DE PAGAMENTO', c3c, r3y);
  valTrunc(form.condicaoPagamento, c3c, r3y + 13, c3d - c3c - 12, 13);

  // FRETE — badge verde (CIF) ou azul (FOB)
  lbl('FRETE', c3d, r3y);
  const freteBg = form.tipoFrete === 'CIF' ? C.verdeBg : C.azulClaro;
  roundRect(ctx, c3d, r3y + 11, 52, 22, 4, freteBg);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(form.tipoFrete, c3d + 26, r3y + 22);
  ctx.textAlign = 'left';

  hLine(0, y + INFO_H, W, C.cinzaBorda, 1);
  y += INFO_H;

  // ─── SEÇÃO: ITENS DO PEDIDO ───────────────────────────────────────────────
  ctx.fillStyle = C.azulBg;
  ctx.fillRect(0, y, W, SEC_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  ctx.fillStyle = C.azulClaro;
  ctx.font = 'bold 14px Arial';
  ctx.textBaseline = 'middle';
  ctx.fillText('•', PAD, y + SEC_H / 2);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.azulEscuro;
  ctx.fillText(' ITENS DO PEDIDO', PAD + 14, y + SEC_H / 2);
  y += SEC_H;

  // Cabeçalho da tabela
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, TH_H);

  // Colunas da tabela — exatamente como no PDF
  // MATERIAL | CÓD. | QTD (kg) | VLR UNIT/kg | IPI % | VALOR IPI | ICMS % | TOTAL C/ IPI
  const TCOLS = [
    { label: 'MATERIAL',      x: PAD,           w: 155 },
    { label: 'CÓD.',          x: PAD + 155,     w: 90  },
    { label: 'QTD (kg)',      x: PAD + 245,     w: 95  },
    { label: 'VLR UNIT/kg',   x: PAD + 340,     w: 110 },
    { label: 'IPI %',         x: PAD + 450,     w: 70  },
    { label: 'VALOR IPI',     x: PAD + 520,     w: 130 },
    { label: 'ICMS %',        x: PAD + 650,     w: 80  },
    { label: 'TOTAL C/ IPI',  x: PAD + 730,     w: W - PAD - 730 },
  ];

  ctx.font = 'bold 9.5px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  TCOLS.forEach(c => ctx.fillText(c.label, c.x, y + TH_H / 2));
  y += TH_H;

  itensValidos.forEach((item, idx) => {
    const ci = calcItem(item);
    const bg = idx % 2 === 0 ? C.branco : C.cinzaLeve;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y, W, ROW_H);
    hLine(0, y + ROW_H, W, C.cinzaBorda, 0.5);

    const ry2 = y + ROW_H / 2;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    // MATERIAL
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(materialEfetivo(item), TCOLS[0].x, ry2);

    // CÓD.
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = C.cinzaTexto;
    ctx.fillText(item.codigoInterno || '—', TCOLS[1].x, ry2);

    // QTD
    const qtd = parseFloat(item.quantidade) || 0;
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(qtd.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 }), TCOLS[2].x, ry2);

    // VLR UNIT
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      TCOLS[3].x, ry2
    );

    // IPI %
    const ipiNum = parseFloat(item.ipi) || 0;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillStyle = C.ipiAzul;
    ctx.fillText(ipiNum > 0 ? `${ipiNum}%` : '—', TCOLS[4].x, ry2);

    // VALOR IPI
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = C.pretoTexto;
    ctx.fillText(fmtR(ci.valorIPI), TCOLS[5].x, ry2);

    // ICMS %
    const icmsNum = parseFloat(item.icms) || 0;
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = C.icmsGray;
    ctx.fillText(icmsNum > 0 ? `${icmsNum}%*` : '—', TCOLS[6].x, ry2);

    // TOTAL C/ IPI — negrito azul
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillStyle = C.azulTotal;
    ctx.fillText(fmtR(ci.totalComIPI), TCOLS[7].x, ry2);

    y += ROW_H;
  });

  // Nota ICMS
  if (hasICMS) {
    ctx.fillStyle = C.cinzaLeve;
    ctx.fillRect(0, y, W, NOTA_H);
    ctx.font = 'italic 10px Arial, sans-serif';
    ctx.fillStyle = C.cinzaTexto;
    ctx.textBaseline = 'middle';
    ctx.fillText('* ICMS já incluso no preço unitário — valor apresentado para fins informativos', PAD, y + NOTA_H / 2);
    y += NOTA_H;
  }

  hLine(0, y, W, C.cinzaBorda, 1);
  y += GAP;

  // ─── RESUMO FINANCEIRO + TOTAL GERAL ─────────────────────────────────────
  // Layout exato do PDF: esquerda — caixa "TOTAL EM KG + TIPO DE FRETE" | direita — tabela RESUMO FINANCEIRO + TOTAL GERAL
  const LEFT_W = 300;
  const RIGHT_W = W - PAD - LEFT_W - GAP - PAD;
  const LEFT_X = PAD;
  const RIGHT_X = PAD + LEFT_W + GAP;

  // Caixa esquerda — TOTAL EM KG
  roundRect(ctx, LEFT_X, y, LEFT_W, FIN_H, 6, C.resumoBg, C.cinzaBorda, 1);
  const KG_PAD = 20;

  ctx.font = '10px Arial, sans-serif';
  ctx.fillStyle = C.azulLabel;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL EM KG', LEFT_X + KG_PAD, y + KG_PAD);

  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillStyle = C.pretoTexto;
  ctx.fillText(
    `${t.totalKg.toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`,
    LEFT_X + KG_PAD, y + KG_PAD + 16
  );

  ctx.font = '10px Arial, sans-serif';
  ctx.fillStyle = C.azulLabel;
  ctx.fillText('TIPO DE FRETE', LEFT_X + KG_PAD, y + KG_PAD + 62);

  // Badge frete na caixa esquerda
  const freteBg2 = form.tipoFrete === 'CIF' ? C.verdeBg : C.azulClaro;
  roundRect(ctx, LEFT_X + KG_PAD, y + KG_PAD + 78, 60, 26, 4, freteBg2);
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.fillText(form.tipoFrete, LEFT_X + KG_PAD + 30, y + KG_PAD + 91);
  ctx.textAlign = 'left';

  // Caixa direita — RESUMO FINANCEIRO
  roundRect(ctx, RIGHT_X, y, RIGHT_W, FIN_H, 6, C.branco, C.cinzaBorda, 1);

  // Header "RESUMO FINANCEIRO"
  ctx.fillStyle = C.azulEscuro;
  ctx.beginPath();
  ctx.roundRect(RIGHT_X, y, RIGHT_W, 36, [6, 6, 0, 0]);
  ctx.fill();
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('RESUMO FINANCEIRO', RIGHT_X + 16, y + 18);

  let fy = y + 36 + 10;
  const finRow = (label: string, valor: string, negrito = false, cor = C.pretoTexto) => {
    ctx.textBaseline = 'top';
    ctx.font = '11px Arial, sans-serif';
    ctx.fillStyle = C.cinzaTexto;
    ctx.textAlign = 'left';
    ctx.fillText(label, RIGHT_X + 16, fy);
    ctx.font = negrito ? 'bold 13px Arial, sans-serif' : '12px Arial, sans-serif';
    ctx.fillStyle = cor;
    ctx.textAlign = 'right';
    ctx.fillText(valor, RIGHT_X + RIGHT_W - 16, fy);
    ctx.textAlign = 'left';
    fy += 32;
  };

  finRow('Subtotal de materiais', fmtR(t.subtotal));
  finRow('Total IPI', fmtR(t.totalIPI));
  finRow('Total com IPI', fmtR(t.totalComIPI), true, C.azulTotal);
  if (hasICMS) {
    finRow('ICMS (informativo — incluso no preço)', fmtR(t.totalICMS), false, C.icmsGray);
  }

  // Linha divisória
  hLine(RIGHT_X + 16, fy - 4, RIGHT_X + RIGHT_W - 16, C.cinzaBorda, 1);

  // TOTAL GERAL DO PEDIDO — caixa azul escuro
  const TG_H = 50;
  roundRect(ctx, RIGHT_X, fy + 4, RIGHT_W, TG_H, [0, 0, 6, 6], C.azulEscuro);
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = '#A8C8E8';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('TOTAL GERAL DO PEDIDO', RIGHT_X + 16, fy + 4 + TG_H / 2);
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textAlign = 'right';
  ctx.fillText(fmtR(t.totalComIPI), RIGHT_X + RIGHT_W - 16, fy + 4 + TG_H / 2);
  ctx.textAlign = 'left';

  y += FIN_H + GAP;

  // ─── OBSERVAÇÕES ──────────────────────────────────────────────────────────
  if (OBS_TEXT) {
    // Header
    ctx.fillStyle = C.azulBg;
    ctx.fillRect(0, y, W, SEC_H);
    hLine(0, y, W, C.cinzaBorda, 1);
    ctx.fillStyle = C.azulClaro;
    ctx.font = 'bold 14px Arial';
    ctx.textBaseline = 'middle';
    ctx.fillText('•', PAD, y + SEC_H / 2);
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.fillStyle = C.azulEscuro;
    ctx.fillText(' OBSERVAÇÕES', PAD + 14, y + SEC_H / 2);
    hLine(0, y + SEC_H, W, C.cinzaBorda, 1);
    y += SEC_H;

    // Corpo observações
    ctx.fillStyle = C.branco;
    ctx.fillRect(0, y, W, OBS_BODY_H);
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = '#333344';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    wrapText(ctx, OBS_TEXT, PAD, y + 16, W - PAD * 2, 22);
    hLine(0, y + OBS_BODY_H, W, C.cinzaBorda, 1);
    y += OBS_BODY_H + GAP;
  }

  // ─── RODAPÉ RESUMO (PAGAMENTO / FRETE / ENTREGA / ENDEREÇO) ──────────────
  ctx.fillStyle = C.rodapeBg;
  ctx.fillRect(0, y, W, RODAPE_H);
  hLine(0, y, W, C.cinzaBorda, 1);
  hLine(0, y + RODAPE_H, W, C.cinzaBorda, 1);

  const rodCols = [
    { lbl: 'PAGAMENTO',  val: form.condicaoPagamento },
    { lbl: 'FRETE',      val: form.tipoFrete },
    { lbl: 'ENTREGA',    val: `${fmtData(form.dataEntrega)}${form.periodoEntrega ? ' — ' + form.periodoEntrega : ''}` },
    { lbl: 'ENDEREÇO',   val: form.enderecoEntrega },
  ];
  const rcW = (W - PAD * 2) / rodCols.length;
  rodCols.forEach((rc, idx) => {
    const rx = PAD + idx * rcW;
    ctx.font = 'bold 9px Arial, sans-serif';
    ctx.fillStyle = C.azulLabel;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText(rc.lbl, rx, y + 14);
    ctx.font = '12px Arial, sans-serif';
    ctx.fillStyle = C.pretoTexto;
    // Trunca o texto se muito longo
    const maxW2 = rcW - 10;
    let txt = rc.val;
    while (ctx.measureText(txt).width > maxW2 && txt.length > 0) {
      txt = txt.slice(0, -1);
    }
    if (txt !== rc.val) txt += '…';
    ctx.fillText(txt, rx, y + 27);
    if (idx < rodCols.length - 1) {
      vLine(rx + rcW, y + 10, y + RODAPE_H - 10, C.cinzaBorda, 1);
    }
  });
  y += RODAPE_H;

  // ─── FOOTER ──────────────────────────────────────────────────────────────
  ctx.fillStyle = C.azulEscuro;
  ctx.fillRect(0, y, W, FOOTER_H);

  // LORD POLÍMEROS + site — lado esquerdo
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillText('LORD POLÍMEROS', PAD, y + FOOTER_H / 2 - 8);
  ctx.font = '11px Arial, sans-serif';
  ctx.fillStyle = '#7EB3E0';
  ctx.fillText('www.lord.com.br', PAD, y + FOOTER_H / 2 + 10);

  // Texto central
  const dataGeracao = new Date().toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  ctx.font = '10px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.textAlign = 'center';
  ctx.fillText(`Documento gerado em ${dataGeracao} | Proconnect CRM`, W / 2, y + FOOTER_H / 2);

  // Pedido Comercial + emissão — lado direito
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillStyle = C.branco;
  ctx.textAlign = 'right';
  ctx.fillText('Pedido Comercial', W - PAD, y + FOOTER_H / 2 - 8);
  ctx.font = '10px Arial, sans-serif';
  ctx.fillStyle = '#7EB3E0';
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
                const matEf = materialEfetivo(item);
                const temDados = matEf && item.quantidade && item.valorUnitario;
                const ehOutros = item.material === MATERIAL_OUTROS;
                return (
                  <div key={item.id} className={cn(
                    "rounded-xl border p-3 space-y-3",
                    erros.itens && (!matEf || !item.quantidade || !item.valorUnitario)
                      ? 'border-destructive/40 bg-destructive/5'
                      : 'border-border bg-muted/30'
                  )}>
                    <div className="grid grid-cols-1 lg:grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2">
                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Material</Label>
                        <Select value={item.material} onValueChange={v => atualizarItem(item.id, 'material', v)}>
                          <SelectTrigger className={cn('h-9', erros.itens && !matEf && 'border-destructive')}>
                            <SelectValue placeholder="Selecionar" />
                          </SelectTrigger>
                          <SelectContent>
                            {MATERIAIS_LISTA.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                            <SelectItem value={MATERIAL_OUTROS}>OUTROS...</SelectItem>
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
                    {ehOutros && (
                      <div className="space-y-1">
                        <Label className="text-xs text-muted-foreground">Nome do material (não cadastrado)</Label>
                        <Input
                          placeholder="Digite o nome do material"
                          value={item.materialOutros}
                          onChange={e => atualizarItem(item.id, 'materialOutros', e.target.value)}
                          className={cn('h-9', erros.itens && !matEf && 'border-destructive')}
                        />
                      </div>
                    )}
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
