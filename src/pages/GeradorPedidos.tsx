import { useState, useRef } from 'react';
import {
  FileText, Plus, Trash2, ChevronRight, AlertCircle,
  Building2, Package, Truck, CreditCard, Calendar,
  Hash, MapPin, DollarSign, ClipboardList, X,
  Download, ImageIcon, Eye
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

// IPI e ICMS ficam por item agora
interface ItemPedido {
  id: string;
  material: string;
  codigoInterno: string;
  quantidade: string;
  valorUnitario: string;
  ipi: string;   // % IPI deste material
  icms: string;  // % ICMS informativo deste material
}

interface FormPedido {
  nomeEmpresa: string;
  cnpj: string;
  dataEmissao: string;
  enderecoEntrega: string;
  itens: ItemPedido[];
  tipoFrete: string;  // 'FOB' | 'CIF'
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

// Calcula subtotal, IPI e total de um único item
function calcItem(item: ItemPedido) {
  const kg = parseFloat(item.quantidade) || 0;
  const vUnit = parseCurrency(item.valorUnitario);
  const subtotal = kg * vUnit;
  const ipiPct = (parseFloat(item.ipi) || 0) / 100;
  const icmsPct = (parseFloat(item.icms) || 0) / 100;
  const valorIPI = subtotal * ipiPct;
  const totalComIPI = subtotal + valorIPI;
  const valorICMS = subtotal * icmsPct; // apenas informativo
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
  const totalGeral = totalComIPI; // frete é FOB/CIF, não soma valor
  return { totalKg, subtotal, totalIPI, totalComIPI, totalICMS, totalGeral };
}

function fmtR(v: number) {
  return `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtData(iso: string) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

// ─── Canvas rendering ────────────────────────────────────────────────────────

function gerarCanvas(form: FormPedido): HTMLCanvasElement {
  const W = 1240;
  const t = calcTotaisGerais(form);

  const HEADER_H = 130;
  const SECTION_TITLE_H = 36;
  const CLIENT_H = 120;
  const TABLE_HEADER_H = 38;
  const ROW_H = 42;
  const FOOTER_H = 80;
  const PAD = 44;

  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);

  // Totals box height: cabeçalho + linhas + total geral
  const hasICMS = itensValidos.some(i => parseFloat(i.icms) > 0);
  const TOT_LINES = 3 + (hasICMS ? 1 : 0); // subtotal, ipi, totalComIPI, [icms informativo]
  const TOTALS_H = 34 + TOT_LINES * 30 + 10 + 34 + 16; // header + lines + divider + totalGeral + padding

  const OBS_EXTRA = form.observacoes.trim() ? 28 + 60 + 12 : 0;

  const H = HEADER_H + 5
    + SECTION_TITLE_H + CLIENT_H + 16
    + SECTION_TITLE_H + TABLE_HEADER_H + itensValidos.length * ROW_H + 16
    + TOTALS_H + OBS_EXTRA
    + FOOTER_H + 24;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  const AZUL_ESCURO = '#0B2E5F';
  const AZUL_MEDIO = '#1A4A8A';
  const AZUL_CLARO = '#2E6BB8';
  const AZUL_LINHA = '#C8D8EE';
  const BRANCO = '#FFFFFF';
  const CINZA_LEVE = '#F4F7FB';
  const CINZA_TEXTO = '#555555';
  const PRETO = '#1A1A1A';

  ctx.fillStyle = BRANCO;
  ctx.fillRect(0, 0, W, H);

  // ── HEADER ──────────────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(0, 0, W, HEADER_H);

  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 54px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LORD', PAD, HEADER_H / 2 - 8);
  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('POLÍMEROS', PAD, HEADER_H / 2 + 22);

  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('PEDIDO DE COMPRA', W - PAD, HEADER_H / 2 - 14);
  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`Data de Emissão: ${fmtData(form.dataEmissao)}`, W - PAD, HEADER_H / 2 + 12);
  ctx.textAlign = 'left';

  ctx.fillStyle = AZUL_CLARO;
  ctx.fillRect(0, HEADER_H, W, 5);

  let y = HEADER_H + 5;

  // ── DADOS DO CLIENTE ────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_MEDIO;
  ctx.fillRect(0, y, W, SECTION_TITLE_H);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('  DADOS DO CLIENTE', PAD - 20, y + SECTION_TITLE_H / 2);
  y += SECTION_TITLE_H;

  ctx.fillStyle = CINZA_LEVE;
  ctx.fillRect(0, y, W, CLIENT_H);
  ctx.strokeStyle = AZUL_LINHA;
  ctx.lineWidth = 1;
  ctx.strokeRect(0, y, W, CLIENT_H);

  const cx = PAD;
  const cy = y + 16;
  const lH = 28;

  const label = (text: string, lx: number, ly: number) => {
    ctx.fillStyle = AZUL_MEDIO;
    ctx.font = 'bold 10px Arial, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(text, lx, ly);
  };
  const value = (text: string, lx: number, ly: number, size = 13) => {
    ctx.fillStyle = PRETO;
    ctx.font = `${size}px Arial, sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(text, lx, ly);
  };

  label('EMPRESA:', cx, cy);
  value(form.nomeEmpresa.toUpperCase(), cx + 72, cy, 14);
  label('CNPJ:', W / 2 + 20, cy);
  value(form.cnpj, W / 2 + 58, cy, 13);

  label('ENDEREÇO ENTREGA:', cx, cy + lH);
  value(form.enderecoEntrega, cx + 138, cy + lH);

  label('DATA ENTREGA:', cx, cy + lH * 2);
  value(fmtData(form.dataEntrega), cx + 98, cy + lH * 2);
  label('PERÍODO:', cx + 280, cy + lH * 2);
  value(form.periodoEntrega, cx + 330, cy + lH * 2);
  label('PAGAMENTO:', W / 2 + 20, cy + lH * 2);
  value(form.condicaoPagamento, W / 2 + 88, cy + lH * 2);
  label('FRETE:', W * 0.82, cy + lH * 2);
  value(form.tipoFrete, W * 0.82 + 44, cy + lH * 2);

  y += CLIENT_H + 16;

  // ── ITENS DO PEDIDO ─────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_MEDIO;
  ctx.fillRect(0, y, W, SECTION_TITLE_H);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('  ITENS DO PEDIDO', PAD - 20, y + SECTION_TITLE_H / 2);
  y += SECTION_TITLE_H;

  // Colunas: Material | Cód | Qtde | Vlr Unit | IPI% | IPI R$ | ICMS% | Subtotal c/IPI
  const COLS = [
    { label: 'MATERIAL',      x: PAD,       w: 160 },
    { label: 'CÓD. INTERNO',  x: PAD + 160, w: 120 },
    { label: 'QTDE (kg)',     x: PAD + 280, w: 100 },
    { label: 'VLR UNIT/kg',   x: PAD + 380, w: 120 },
    { label: 'IPI %',         x: PAD + 500, w: 80  },
    { label: 'VALOR IPI',     x: PAD + 580, w: 120 },
    { label: 'ICMS %',        x: PAD + 700, w: 80  },
    { label: 'TOTAL c/ IPI',  x: PAD + 780, w: 160 },
  ];

  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(0, y, W, TABLE_HEADER_H);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 10px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  COLS.forEach(c => ctx.fillText(c.label, c.x, y + TABLE_HEADER_H / 2));
  y += TABLE_HEADER_H;

  itensValidos.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? BRANCO : CINZA_LEVE;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y, W, ROW_H);
    ctx.strokeStyle = AZUL_LINHA;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(0, y, W, ROW_H);

    const ci = calcItem(item);
    const ipiPct = parseFloat(item.ipi) || 0;
    const icmsPct = parseFloat(item.icms) || 0;

    ctx.fillStyle = PRETO;
    ctx.font = '12px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.material, COLS[0].x, y + ROW_H / 2);
    ctx.fillText(item.codigoInterno || '—', COLS[1].x, y + ROW_H / 2);
    ctx.fillText(
      `${(parseFloat(item.quantidade) || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
      COLS[2].x, y + ROW_H / 2
    );
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      COLS[3].x, y + ROW_H / 2
    );
    ctx.fillText(`${ipiPct}%`, COLS[4].x, y + ROW_H / 2);
    ctx.fillText(fmtR(ci.valorIPI), COLS[5].x, y + ROW_H / 2);

    // ICMS em cinza — informativo
    ctx.fillStyle = CINZA_TEXTO;
    ctx.font = 'italic 12px Arial, sans-serif';
    ctx.fillText(icmsPct > 0 ? `${icmsPct}% *` : '—', COLS[6].x, y + ROW_H / 2);

    ctx.fillStyle = AZUL_MEDIO;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText(fmtR(ci.totalComIPI), COLS[7].x, y + ROW_H / 2);
    y += ROW_H;
  });

  // Nota ICMS
  if (hasICMS) {
    ctx.fillStyle = CINZA_TEXTO;
    ctx.font = 'italic 10px Arial, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('* ICMS já incluso no preço — informativo', PAD, y + 4);
  }

  y += 16;

  // ── RESUMO FINANCEIRO ───────────────────────────────────────────────────
  const TOT_X = W - 400 - PAD;
  const TOT_W = 400;
  const TOT_PAD = 16;
  const TOT_LINE = 30;

  ctx.fillStyle = CINZA_LEVE;
  ctx.fillRect(TOT_X, y, TOT_W, TOTALS_H);
  ctx.strokeStyle = AZUL_LINHA;
  ctx.lineWidth = 1;
  ctx.strokeRect(TOT_X, y, TOT_W, TOTALS_H);

  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(TOT_X, y, TOT_W, 34);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESUMO FINANCEIRO', TOT_X + TOT_PAD, y + 17);

  // Total kg (lado esquerdo do resumo)
  ctx.fillStyle = CINZA_TEXTO;
  ctx.font = '12px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `Total em kg: ${t.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
    PAD, y + 10
  );
  ctx.fillStyle = CINZA_TEXTO;
  ctx.font = '12px Arial, sans-serif';
  ctx.fillText(`Frete: ${form.tipoFrete}`, PAD, y + 30);

  let ty = y + 34 + 6;

  const addLine = (lbl: string, val: string, bold = false, color = PRETO) => {
    ctx.fillStyle = AZUL_MEDIO;
    ctx.font = bold ? 'bold 11px Arial, sans-serif' : '11px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(lbl, TOT_X + TOT_PAD, ty + TOT_LINE / 2);
    ctx.fillStyle = color;
    ctx.font = bold ? 'bold 14px Arial, sans-serif' : '13px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(val, TOT_X + TOT_W - TOT_PAD, ty + TOT_LINE / 2);
    ctx.textAlign = 'left';
    ty += TOT_LINE;
  };

  addLine('Subtotal de Materiais:', fmtR(t.subtotal));
  addLine('Total IPI:', fmtR(t.totalIPI));

  // divider
  ctx.strokeStyle = AZUL_LINHA;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(TOT_X + TOT_PAD, ty);
  ctx.lineTo(TOT_X + TOT_W - TOT_PAD, ty);
  ctx.stroke();
  ty += 6;

  addLine('Total com IPI:', fmtR(t.totalComIPI), true);

  if (hasICMS) {
    addLine('ICMS (informativo — incluso):', fmtR(t.totalICMS), false, '#888888');
  }

  // divider forte
  ctx.strokeStyle = AZUL_MEDIO;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(TOT_X + TOT_PAD, ty);
  ctx.lineTo(TOT_X + TOT_W - TOT_PAD, ty);
  ctx.stroke();
  ty += 6;

  // total geral box
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(TOT_X, ty, TOT_W, 34);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOTAL GERAL:', TOT_X + TOT_PAD, ty + 17);
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(fmtR(t.totalGeral), TOT_X + TOT_W - TOT_PAD, ty + 17);
  ctx.textAlign = 'left';

  y += TOTALS_H;

  // ── OBSERVAÇÕES ──────────────────────────────────────────────────────────
  if (form.observacoes.trim()) {
    ctx.fillStyle = AZUL_MEDIO;
    ctx.fillRect(0, y, W, 28);
    ctx.fillStyle = BRANCO;
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText('  OBSERVAÇÕES', PAD - 20, y + 14);
    y += 28;

    ctx.fillStyle = CINZA_LEVE;
    ctx.fillRect(0, y, W, 60);
    ctx.strokeStyle = AZUL_LINHA;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(0, y, W, 60);
    ctx.fillStyle = CINZA_TEXTO;
    ctx.font = '13px Arial, sans-serif';
    ctx.textBaseline = 'top';
    const maxW = W - PAD * 2;
    const words = form.observacoes.split(' ');
    let line = '';
    let oy = y + 10;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, PAD, oy);
        line = word;
        oy += 18;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, PAD, oy);
    y += 60 + 12;
  }

  // ── FOOTER ───────────────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(0, H - FOOTER_H, W, FOOTER_H);
  ctx.fillStyle = AZUL_CLARO;
  ctx.fillRect(0, H - FOOTER_H, W, 4);

  ctx.fillStyle = BRANCO;
  ctx.font = '11px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LORD Polímeros  |  Documento gerado automaticamente', PAD, H - FOOTER_H / 2 - 8);
  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '11px Arial, sans-serif';
  ctx.fillText(
    `Gerado em ${new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}`,
    PAD, H - FOOTER_H / 2 + 10
  );
  ctx.fillStyle = BRANCO;
  ctx.textAlign = 'right';
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('BlueResin CRM', W - PAD, H - FOOTER_H / 2 - 8);
  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '11px Arial, sans-serif';
  ctx.fillText('www.blueresin.com.br', W - PAD, H - FOOTER_H / 2 + 10);
  ctx.textAlign = 'left';

  return canvas;
}

// ─── Component ───────────────────────────────────────────────────────────────

export default function GeradorPedidos() {
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [form, setForm] = useState<FormPedido>(formVazio());
  const [erros, setErros] = useState<ErrosCampos>({});
  const [gerando, setGerando] = useState(false);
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
    try {
      await new Promise(r => setTimeout(r, 80));
      const canvas = gerarCanvas(form);
      canvasRef.current = canvas;
      setPreviewUrl(canvas.toDataURL('image/png'));
      setFormularioAberto(false);
      toast.success('Arte do pedido gerada com sucesso!');
    } catch {
      toast.error('Erro ao gerar arte. Tente novamente.');
    } finally {
      setGerando(false);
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
            Gere artes de pedidos comerciais automaticamente no padrão LORD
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
                Clique em "Gerar Arte" para criar a imagem do seu pedido comercial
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
                <Label htmlFor="cnpj" className="flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5 text-muted-foreground" />CNPJ <span className="text-destructive">*</span>
                </Label>
                <Input id="cnpj" placeholder="00.000.000/0000-00" value={form.cnpj}
                  onChange={e => atualizar('cnpj', formatCNPJ(e.target.value))}
                  className={cn(erros.cnpj && 'border-destructive')} />
                {erros.cnpj && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.cnpj}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dataEmissao" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />Data de Emissão <span className="text-destructive">*</span>
                </Label>
                <Input id="dataEmissao" type="date" value={form.dataEmissao}
                  onChange={e => atualizar('dataEmissao', e.target.value)}
                  className={cn(erros.dataEmissao && 'border-destructive')} />
                {erros.dataEmissao && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.dataEmissao}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enderecoEntrega" className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />Endereço de Entrega <span className="text-destructive">*</span>
                </Label>
                <Input id="enderecoEntrega" placeholder="Rua, número, bairro, cidade - UF" value={form.enderecoEntrega}
                  onChange={e => atualizar('enderecoEntrega', e.target.value)}
                  className={cn(erros.enderecoEntrega && 'border-destructive')} />
                {erros.enderecoEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.enderecoEntrega}</p>}
              </div>
            </CardContent>
          </Card>

          {/* Materiais — com IPI e ICMS por linha */}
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
              {/* Cabeçalho */}
              <div className="hidden lg:grid grid-cols-[2fr_1.1fr_0.9fr_1.1fr_0.7fr_0.7fr_auto] gap-2 px-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Material</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cód. Interno</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Qtd (kg)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor/kg (R$)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">IPI %</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  ICMS % <span className="normal-case font-normal">(inf.)</span>
                </span>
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
                    {/* Linha principal */}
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
                          onChange={e => atualizarItem(item.id, 'codigoInterno', e.target.value)}
                          className="h-9" />
                      </div>

                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">Quantidade (kg)</Label>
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
                          onChange={e => atualizarItem(item.id, 'ipi', e.target.value)}
                          className="h-9" />
                      </div>

                      <div className="space-y-1">
                        <Label className="lg:hidden text-xs text-muted-foreground">
                          ICMS % <span className="text-muted-foreground">(informativo)</span>
                        </Label>
                        <Input type="number" placeholder="0" min="0" max="100" step="0.01" value={item.icms}
                          onChange={e => atualizarItem(item.id, 'icms', e.target.value)}
                          className="h-9" />
                      </div>

                      <div className="flex items-end justify-end lg:justify-center">
                        <Button variant="ghost" size="icon"
                          className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                          onClick={() => removerItem(item.id)} disabled={form.itens.length === 1}>
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Mini resumo do item */}
                    {temDados && (
                      <div className="flex flex-wrap gap-2 pt-1 border-t border-border/60">
                        <Badge variant="secondary" className="text-xs">
                          Subtotal: {fmtR(ci.subtotal)}
                        </Badge>
                        {(parseFloat(item.ipi) || 0) > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            + IPI: {fmtR(ci.valorIPI)}
                          </Badge>
                        )}
                        <Badge className="text-xs">
                          Total c/ IPI: {fmtR(ci.totalComIPI)}
                        </Badge>
                        {(parseFloat(item.icms) || 0) > 0 && (
                          <Badge variant="outline" className="text-xs text-muted-foreground">
                            ICMS {item.icms}% ({fmtR(ci.valorICMS)}) — incluso no preço
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Totais gerais */}
              {totais.subtotal > 0 && (
                <div className="flex flex-wrap justify-end gap-3 pt-1">
                  <Badge variant="outline" className="text-xs gap-1">
                    <Package className="w-3 h-3" />
                    {totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg
                  </Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    <DollarSign className="w-3 h-3" />
                    Subtotal: {fmtR(totais.subtotal)}
                  </Badge>
                  <Badge className="text-xs gap-1">
                    Total c/ IPI: {fmtR(totais.totalComIPI)}
                  </Badge>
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
              {/* Condição de pagamento — input livre */}
              <div className="space-y-1.5 lg:col-span-1">
                <Label htmlFor="condicaoPagamento" className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                  Cond. Pagamento <span className="text-destructive">*</span>
                </Label>
                <Input id="condicaoPagamento" placeholder="Ex: 30/60 dias, 28 DDL..."
                  value={form.condicaoPagamento}
                  onChange={e => atualizar('condicaoPagamento', e.target.value)}
                  className={cn(erros.condicaoPagamento && 'border-destructive')} />
                {erros.condicaoPagamento && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.condicaoPagamento}</p>}
              </div>

              {/* Frete — FOB ou CIF */}
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                  Frete <span className="text-destructive">*</span>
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
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Data de Entrega <span className="text-destructive">*</span>
                </Label>
                <Input id="dataEntrega" type="date" value={form.dataEntrega}
                  onChange={e => atualizar('dataEntrega', e.target.value)}
                  className={cn(erros.dataEntrega && 'border-destructive')} />
                {erros.dataEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.dataEntrega}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="periodoEntrega" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Período de Entrega <span className="text-destructive">*</span>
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
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea placeholder="Informações adicionais, condições especiais, instruções de entrega..."
                value={form.observacoes} onChange={e => atualizar('observacoes', e.target.value)}
                rows={3} className="resize-none" />
            </CardContent>
          </Card>

          {/* Resumo final */}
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
            <Button onClick={handleGerar} disabled={gerando} className="gap-2 min-w-44">
              {gerando ? (
                <><div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />Gerando Arte...</>
              ) : (
                <><FileText className="w-4 h-4" />Gerar Arte do Pedido<ChevronRight className="w-4 h-4" /></>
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
