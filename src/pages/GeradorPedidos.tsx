import { useState, useRef } from 'react';
import {
  FileText, Plus, Trash2, ChevronRight, AlertCircle,
  Building2, Package, Truck, CreditCard, Calendar,
  Hash, MapPin, Percent, DollarSign, ClipboardList, X,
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

const CONDICOES_PAGAMENTO = [
  '30 dias', '30/60 dias', '30/60/90 dias', '45 dias', '60 dias',
  '28 DDL', '30 DDL', '60 DDL', 'À vista', 'Antecipado'
];

interface ItemPedido {
  id: string;
  material: string;
  codigoInterno: string;
  quantidade: string;
  valorUnitario: string;
}

interface FormPedido {
  nomeEmpresa: string;
  cnpj: string;
  dataEmissao: string;
  enderecoEntrega: string;
  itens: ItemPedido[];
  ipi: string;
  icms: string;
  frete: string;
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
  itens: [{ id: '1', material: '', codigoInterno: '', quantidade: '', valorUnitario: '' }],
  ipi: '',
  icms: '',
  frete: '',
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
  return { id: Date.now().toString(), material: '', codigoInterno: '', quantidade: '', valorUnitario: '' };
}

interface ErrosCampos {
  nomeEmpresa?: string; cnpj?: string; dataEmissao?: string; enderecoEntrega?: string;
  ipi?: string; icms?: string; frete?: string; condicaoPagamento?: string;
  dataEntrega?: string; periodoEntrega?: string; itens?: string;
}

function validar(form: FormPedido): ErrosCampos {
  const e: ErrosCampos = {};
  if (!form.nomeEmpresa.trim()) e.nomeEmpresa = 'Informe o nome da empresa';
  if (!form.cnpj.trim() || form.cnpj.replace(/\D/g, '').length < 14) e.cnpj = 'CNPJ inválido';
  if (!form.dataEmissao) e.dataEmissao = 'Informe a data de emissão';
  if (!form.enderecoEntrega.trim()) e.enderecoEntrega = 'Informe o endereço de entrega';
  if (form.ipi === '') e.ipi = 'Informe o IPI %';
  if (form.icms === '') e.icms = 'Informe o ICMS %';
  if (!form.frete.trim()) e.frete = 'Informe o valor do frete';
  if (!form.condicaoPagamento) e.condicaoPagamento = 'Selecione a condição de pagamento';
  if (!form.dataEntrega) e.dataEntrega = 'Informe a data de entrega';
  if (!form.periodoEntrega.trim()) e.periodoEntrega = 'Informe o período de entrega';
  const validos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  if (validos.length === 0) e.itens = 'Adicione ao menos um material com todos os dados preenchidos';
  return e;
}

function calcTotais(form: FormPedido) {
  const subtotal = form.itens.reduce((acc, i) => {
    return acc + (parseFloat(i.quantidade) || 0) * parseCurrency(i.valorUnitario);
  }, 0);
  const totalKg = form.itens.reduce((acc, i) => acc + (parseFloat(i.quantidade) || 0), 0);
  const ipiPct = (parseFloat(form.ipi) || 0) / 100;
  const icmsPct = (parseFloat(form.icms) || 0) / 100;
  const freteVal = parseCurrency(form.frete);
  const valorIPI = subtotal * ipiPct;
  const totalComIPI = subtotal + valorIPI;
  const valorICMS = subtotal * icmsPct;
  const totalGeral = totalComIPI + freteVal;
  return { subtotal, totalKg, valorIPI, totalComIPI, valorICMS, icmsPct, freteVal, totalGeral };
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
  const W = 1200;
  const t = calcTotais(form);

  // Layout heights
  const HEADER_H = 130;
  const SECTION_TITLE_H = 36;
  const CLIENT_H = 110;
  const TABLE_HEADER_H = 38;
  const ROW_H = 38;
  const TOTALS_H = 180;
  const FOOTER_H = 80;
  const PAD = 40;

  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  const TABLE_ROWS_H = itensValidos.length * ROW_H;
  const OBS_H = form.observacoes.trim() ? 80 : 0;

  const H = HEADER_H + SECTION_TITLE_H + CLIENT_H + 16
    + SECTION_TITLE_H + TABLE_HEADER_H + TABLE_ROWS_H + 16
    + TOTALS_H + (OBS_H ? OBS_H + 16 : 0)
    + FOOTER_H + PAD;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d')!;

  // Colors
  const AZUL_ESCURO = '#0B2E5F';
  const AZUL_MEDIO = '#1A4A8A';
  const AZUL_CLARO = '#2E6BB8';
  const AZUL_LINHA = '#C8D8EE';
  const BRANCO = '#FFFFFF';
  const CINZA_LEVE = '#F4F7FB';
  const CINZA_TEXTO = '#444444';
  const PRETO = '#1A1A1A';

  // Background
  ctx.fillStyle = BRANCO;
  ctx.fillRect(0, 0, W, H);

  // ── HEADER ──────────────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(0, 0, W, HEADER_H);

  // Logo area (left side) - LORD text mark
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 52px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LORD', PAD, HEADER_H / 2 - 8);

  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText('POLÍMEROS', PAD, HEADER_H / 2 + 22);

  // Right side - document title
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText('PEDIDO DE COMPRA', W - PAD, HEADER_H / 2 - 14);

  ctx.fillStyle = AZUL_CLARO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(`Data de Emissão: ${fmtData(form.dataEmissao)}`, W - PAD, HEADER_H / 2 + 12);

  ctx.textAlign = 'left';

  // ── ACCENT LINE ─────────────────────────────────────────────────────────
  ctx.fillStyle = AZUL_CLARO;
  ctx.fillRect(0, HEADER_H, W, 5);

  let y = HEADER_H + 5;

  // ── SECTION: DADOS DO CLIENTE ──────────────────────────────────────────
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
  const cy = y + 18;
  const lineH = 26;

  // Row 1: Empresa + CNPJ
  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText('EMPRESA:', cx, cy);
  ctx.fillStyle = PRETO;
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText(form.nomeEmpresa.toUpperCase(), cx + 75, cy);

  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('CNPJ:', W / 2, cy);
  ctx.fillStyle = PRETO;
  ctx.font = '14px Arial, sans-serif';
  ctx.fillText(form.cnpj, W / 2 + 45, cy);

  // Row 2: Endereço
  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('ENTREGA:', cx, cy + lineH);
  ctx.fillStyle = PRETO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(form.enderecoEntrega, cx + 70, cy + lineH);

  // Row 3: Data entrega + Período + Pagamento
  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('DATA ENTREGA:', cx, cy + lineH * 2);
  ctx.fillStyle = PRETO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(fmtData(form.dataEntrega), cx + 100, cy + lineH * 2);

  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('PERÍODO:', W / 2 - 80, cy + lineH * 2);
  ctx.fillStyle = PRETO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(form.periodoEntrega, W / 2 - 15, cy + lineH * 2);

  ctx.fillStyle = AZUL_MEDIO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.fillText('PAGAMENTO:', W / 2 + 200, cy + lineH * 2);
  ctx.fillStyle = PRETO;
  ctx.font = '13px Arial, sans-serif';
  ctx.fillText(form.condicaoPagamento, W / 2 + 280, cy + lineH * 2);

  y += CLIENT_H + 16;

  // ── SECTION: ITENS DO PEDIDO ───────────────────────────────────────────
  ctx.fillStyle = AZUL_MEDIO;
  ctx.fillRect(0, y, W, SECTION_TITLE_H);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 13px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('  ITENS DO PEDIDO', PAD - 20, y + SECTION_TITLE_H / 2);
  y += SECTION_TITLE_H;

  // Table header
  const cols = [
    { label: 'MATERIAL', x: PAD, w: 240 },
    { label: 'CÓD. INTERNO', x: PAD + 240, w: 160 },
    { label: 'QTDE (kg)', x: PAD + 400, w: 140 },
    { label: 'VLR UNIT/kg', x: PAD + 540, w: 160 },
    { label: 'SUBTOTAL', x: PAD + 700, w: 180 },
  ];

  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(0, y, W, TABLE_HEADER_H);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 11px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  cols.forEach(c => {
    ctx.fillText(c.label, c.x, y + TABLE_HEADER_H / 2);
  });
  y += TABLE_HEADER_H;

  itensValidos.forEach((item, idx) => {
    const bg = idx % 2 === 0 ? BRANCO : CINZA_LEVE;
    ctx.fillStyle = bg;
    ctx.fillRect(0, y, W, ROW_H);
    ctx.strokeStyle = AZUL_LINHA;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(0, y, W, ROW_H);

    const sub = (parseFloat(item.quantidade) || 0) * parseCurrency(item.valorUnitario);
    ctx.fillStyle = PRETO;
    ctx.font = '13px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.material, cols[0].x, y + ROW_H / 2);
    ctx.fillText(item.codigoInterno || '—', cols[1].x, y + ROW_H / 2);
    ctx.fillText(
      `${parseFloat(item.quantidade).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
      cols[2].x, y + ROW_H / 2
    );
    ctx.fillText(
      `R$ ${parseCurrency(item.valorUnitario).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`,
      cols[3].x, y + ROW_H / 2
    );
    ctx.fillStyle = AZUL_MEDIO;
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.fillText(fmtR(sub), cols[4].x, y + ROW_H / 2);
    y += ROW_H;
  });

  y += 16;

  // ── TOTALS BOX ──────────────────────────────────────────────────────────
  const TOT_X = W - 380 - PAD;
  const TOT_W = 380;
  const TOT_PAD = 16;
  const TOT_LINE = 30;

  ctx.fillStyle = CINZA_LEVE;
  ctx.fillRect(TOT_X, y, TOT_W, TOTALS_H);
  ctx.strokeStyle = AZUL_LINHA;
  ctx.lineWidth = 1;
  ctx.strokeRect(TOT_X, y, TOT_W, TOTALS_H);

  // Title
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(TOT_X, y, TOT_W, 34);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('RESUMO FINANCEIRO', TOT_X + TOT_PAD, y + 17);

  let ty = y + 34 + 8;

  const addTotalLine = (label: string, value: string, bold = false, color = PRETO) => {
    ctx.fillStyle = AZUL_MEDIO;
    ctx.font = bold ? 'bold 11px Arial, sans-serif' : '11px Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, TOT_X + TOT_PAD, ty + TOT_LINE / 2);
    ctx.fillStyle = color;
    ctx.font = bold ? 'bold 14px Arial, sans-serif' : '13px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(value, TOT_X + TOT_W - TOT_PAD, ty + TOT_LINE / 2);
    ctx.textAlign = 'left';
    ty += TOT_LINE;
  };

  addTotalLine('Subtotal de Materiais:', fmtR(t.subtotal));
  addTotalLine(`IPI (${form.ipi}%):`, fmtR(t.valorIPI));

  // Divider
  ctx.strokeStyle = AZUL_LINHA;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(TOT_X + TOT_PAD, ty);
  ctx.lineTo(TOT_X + TOT_W - TOT_PAD, ty);
  ctx.stroke();
  ty += 6;

  addTotalLine('Total com IPI:', fmtR(t.totalComIPI), true);

  if (t.icmsPct > 0) {
    addTotalLine(`ICMS (${form.icms}% — informativo):`, fmtR(t.valorICMS), false, '#777777');
  }

  addTotalLine(`Frete:`, fmtR(t.freteVal));

  // Divider
  ctx.strokeStyle = AZUL_MEDIO;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(TOT_X + TOT_PAD, ty);
  ctx.lineTo(TOT_X + TOT_W - TOT_PAD, ty);
  ctx.stroke();
  ty += 6;

  // Total geral
  ctx.fillStyle = AZUL_ESCURO;
  ctx.fillRect(TOT_X, ty, TOT_W, TOT_LINE + 4);
  ctx.fillStyle = BRANCO;
  ctx.font = 'bold 12px Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('TOTAL GERAL:', TOT_X + TOT_PAD, ty + (TOT_LINE + 4) / 2);
  ctx.font = 'bold 17px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(fmtR(t.totalGeral), TOT_X + TOT_W - TOT_PAD, ty + (TOT_LINE + 4) / 2);
  ctx.textAlign = 'left';

  // Total kg (below the box)
  ctx.fillStyle = CINZA_TEXTO;
  ctx.font = '12px Arial, sans-serif';
  ctx.textBaseline = 'top';
  ctx.fillText(
    `Total em kg: ${t.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg`,
    PAD, y + 10
  );

  y += TOTALS_H + 16;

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
    ctx.fillRect(0, y, W, 52);
    ctx.strokeStyle = AZUL_LINHA;
    ctx.lineWidth = 0.5;
    ctx.strokeRect(0, y, W, 52);
    ctx.fillStyle = CINZA_TEXTO;
    ctx.font = '13px Arial, sans-serif';
    ctx.textBaseline = 'top';
    // wrap text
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
    y += 52 + 16;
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
      await new Promise(r => setTimeout(r, 100));
      const canvas = gerarCanvas(form);
      canvasRef.current = canvas;
      const url = canvas.toDataURL('image/png');
      setPreviewUrl(url);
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

  const totais = calcTotais(form);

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
              <div className="hidden md:grid grid-cols-[2fr_1.2fr_1fr_1.2fr_auto] gap-3 px-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Material</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cód. Interno</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Qtd (kg)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor/kg (R$)</span>
                <span className="w-8" />
              </div>

              {form.itens.map(item => (
                <div key={item.id} className={cn(
                  "grid grid-cols-1 md:grid-cols-[2fr_1.2fr_1fr_1.2fr_auto] gap-3 p-3 rounded-xl border",
                  erros.itens && (!item.material || !item.quantidade || !item.valorUnitario)
                    ? 'border-destructive/40 bg-destructive/5'
                    : 'border-border bg-muted/30'
                )}>
                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Material</Label>
                    <Select value={item.material} onValueChange={v => atualizarItem(item.id, 'material', v)}>
                      <SelectTrigger className={cn('h-9', erros.itens && !item.material && 'border-destructive')}>
                        <SelectValue placeholder="Selecionar material" />
                      </SelectTrigger>
                      <SelectContent>
                        {MATERIAIS_LISTA.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Cód. Interno</Label>
                    <Input h-9 placeholder="Ex: 001234" value={item.codigoInterno}
                      onChange={e => atualizarItem(item.id, 'codigoInterno', e.target.value)}
                      className="h-9" />
                  </div>

                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Quantidade (kg)</Label>
                    <Input type="number" placeholder="0" min="0" step="0.01" value={item.quantidade}
                      onChange={e => atualizarItem(item.id, 'quantidade', e.target.value)}
                      className={cn('h-9', erros.itens && !item.quantidade && 'border-destructive')} />
                  </div>

                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Valor/kg (R$)</Label>
                    <Input placeholder="0,00" value={item.valorUnitario}
                      onChange={e => atualizarItem(item.id, 'valorUnitario', formatCurrency(e.target.value))}
                      className={cn('h-9', erros.itens && !item.valorUnitario && 'border-destructive')} />
                  </div>

                  <div className="flex items-end justify-end md:justify-center">
                    <Button variant="ghost" size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removerItem(item.id)} disabled={form.itens.length === 1}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {item.material && item.quantidade && item.valorUnitario && (
                    <div className="md:col-span-5 flex justify-end">
                      <Badge variant="secondary" className="text-xs">
                        Subtotal: {fmtR((parseFloat(item.quantidade) || 0) * parseCurrency(item.valorUnitario))}
                      </Badge>
                    </div>
                  )}
                </div>
              ))}

              {form.itens.some(i => i.material && i.quantidade && i.valorUnitario) && (
                <div className="flex justify-end gap-3 pt-1">
                  <Badge variant="outline" className="text-xs gap-1">
                    <Package className="w-3 h-3" />
                    {totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg
                  </Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    <DollarSign className="w-3 h-3" />Subtotal: {fmtR(totais.subtotal)}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Impostos e Frete */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Percent className="w-4 h-4 text-primary" />
                </div>
                Impostos e Frete
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ipi">IPI % <span className="text-destructive">*</span></Label>
                <Input id="ipi" type="number" placeholder="0" min="0" max="100" step="0.01" value={form.ipi}
                  onChange={e => atualizar('ipi', e.target.value)}
                  className={cn(erros.ipi && 'border-destructive')} />
                {erros.ipi && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.ipi}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="icms">
                  ICMS % <span className="text-muted-foreground text-xs">(informativo)</span>
                  <span className="text-destructive"> *</span>
                </Label>
                <Input id="icms" type="number" placeholder="0" min="0" max="100" step="0.01" value={form.icms}
                  onChange={e => atualizar('icms', e.target.value)}
                  className={cn(erros.icms && 'border-destructive')} />
                {erros.icms && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.icms}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="frete" className="flex items-center gap-1"><Truck className="w-3.5 h-3.5 text-muted-foreground" />Frete (R$) <span className="text-destructive">*</span></Label>
                <Input id="frete" placeholder="0,00" value={form.frete}
                  onChange={e => atualizar('frete', formatCurrency(e.target.value))}
                  className={cn(erros.frete && 'border-destructive')} />
                {erros.frete && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.frete}</p>}
              </div>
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
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <Label className="flex items-center gap-1"><CreditCard className="w-3.5 h-3.5 text-muted-foreground" />Condição de Pagamento <span className="text-destructive">*</span></Label>
                <Select value={form.condicaoPagamento} onValueChange={v => atualizar('condicaoPagamento', v)}>
                  <SelectTrigger className={cn(erros.condicaoPagamento && 'border-destructive')}>
                    <SelectValue placeholder="Selecionar condição" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDICOES_PAGAMENTO.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
                {erros.condicaoPagamento && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.condicaoPagamento}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dataEntrega" className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-muted-foreground" />Data de Entrega <span className="text-destructive">*</span></Label>
                <Input id="dataEntrega" type="date" value={form.dataEntrega}
                  onChange={e => atualizar('dataEntrega', e.target.value)}
                  className={cn(erros.dataEntrega && 'border-destructive')} />
                {erros.dataEntrega && <p className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="w-3 h-3" />{erros.dataEntrega}</p>}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="periodoEntrega" className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5 text-muted-foreground" />Período de Entrega <span className="text-destructive">*</span></Label>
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
                    <span className="text-muted-foreground">IPI ({form.ipi || '0'}%)</span>
                    <span className="font-medium">{fmtR(totais.valorIPI)}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-foreground">Total com IPI</span>
                    <span>{fmtR(totais.totalComIPI)}</span>
                  </div>
                  {totais.icmsPct > 0 && (
                    <div className="flex justify-between text-muted-foreground text-xs">
                      <span>ICMS ({form.icms}% — informativo)</span>
                      <span>{fmtR(totais.valorICMS)}</span>
                    </div>
                  )}
                  {totais.freteVal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Frete</span>
                      <span className="font-medium">{fmtR(totais.freteVal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-primary/20">
                    <span className="font-semibold text-foreground">Total Geral</span>
                    <span className="font-bold text-primary text-base">{fmtR(totais.totalGeral)}</span>
                  </div>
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

      {/* Preview da Imagem Gerada */}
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
                    <ImageIcon className="w-3.5 h-3.5" />Baixar PNG
                  </Button>
                  <Button size="sm" onClick={baixarPDF} className="gap-1.5 h-8 text-xs">
                    <Download className="w-3.5 h-3.5" />Baixar PDF
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-hidden rounded-b-xl">
              <img
                src={previewUrl}
                alt="Preview do pedido"
                className="w-full h-auto block"
                style={{ imageRendering: 'crisp-edges' }}
              />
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
