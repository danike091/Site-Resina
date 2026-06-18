import { useState } from 'react';
import {
  FileText, Plus, Trash2, ChevronRight, AlertCircle,
  Building2, Package, Truck, CreditCard, Calendar,
  Hash, MapPin, Percent, DollarSign, ClipboardList, X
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
  quantidade: string;
  valorUnitario: string;
}

interface FormPedido {
  // Dados do cliente
  nomeEmpresa: string;
  cnpj: string;
  dataEmissao: string;
  enderecoEntrega: string;
  // Dados do pedido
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
  itens: [{ id: '1', material: '', quantidade: '', valorUnitario: '' }],
  ipi: '',
  icms: '',
  frete: '',
  condicaoPagamento: '',
  dataEntrega: '',
  periodoEntrega: '',
  observacoes: '',
});

function formatCNPJ(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 14);
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function formatCurrency(value: string) {
  const digits = value.replace(/\D/g, '');
  if (!digits) return '';
  const num = parseInt(digits, 10) / 100;
  return num.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function parseCurrency(value: string) {
  return parseFloat(value.replace(/\./g, '').replace(',', '.')) || 0;
}

function novoItem(): ItemPedido {
  return { id: Date.now().toString(), material: '', quantidade: '', valorUnitario: '' };
}

interface ErrosCampos {
  nomeEmpresa?: string;
  cnpj?: string;
  dataEmissao?: string;
  enderecoEntrega?: string;
  ipi?: string;
  icms?: string;
  frete?: string;
  condicaoPagamento?: string;
  dataEntrega?: string;
  periodoEntrega?: string;
  itens?: string;
}

function validarFormulario(form: FormPedido): ErrosCampos {
  const erros: ErrosCampos = {};
  if (!form.nomeEmpresa.trim()) erros.nomeEmpresa = 'Informe o nome da empresa';
  if (!form.cnpj.trim() || form.cnpj.replace(/\D/g, '').length < 14) erros.cnpj = 'CNPJ inválido';
  if (!form.dataEmissao) erros.dataEmissao = 'Informe a data de emissão';
  if (!form.enderecoEntrega.trim()) erros.enderecoEntrega = 'Informe o endereço de entrega';
  if (form.ipi === '') erros.ipi = 'Informe o IPI %';
  if (form.icms === '') erros.icms = 'Informe o ICMS %';
  if (!form.frete.trim()) erros.frete = 'Informe o valor do frete';
  if (!form.condicaoPagamento) erros.condicaoPagamento = 'Selecione a condição de pagamento';
  if (!form.dataEntrega) erros.dataEntrega = 'Informe a data de entrega';
  if (!form.periodoEntrega.trim()) erros.periodoEntrega = 'Informe o período de entrega';

  const itensValidos = form.itens.filter(i => i.material && i.quantidade && i.valorUnitario);
  if (itensValidos.length === 0) erros.itens = 'Adicione ao menos um material com todos os dados preenchidos';

  return erros;
}

function calcularTotais(form: FormPedido) {
  const subtotal = form.itens.reduce((acc, item) => {
    const kg = parseFloat(item.quantidade) || 0;
    const vUnit = parseCurrency(item.valorUnitario);
    return acc + kg * vUnit;
  }, 0);
  const totalKg = form.itens.reduce((acc, i) => acc + (parseFloat(i.quantidade) || 0), 0);
  const ipiVal = (parseFloat(form.ipi) || 0) / 100;
  const icmsVal = (parseFloat(form.icms) || 0) / 100;
  const freteVal = parseCurrency(form.frete);
  const valorIPI = subtotal * ipiVal;
  const valorICMS = subtotal * icmsVal;
  const total = subtotal + valorIPI + valorICMS + freteVal;
  return { subtotal, totalKg, valorIPI, valorICMS, freteVal, total };
}

export default function GeradorPedidos() {
  const [formularioAberto, setFormularioAberto] = useState(false);
  const [form, setForm] = useState<FormPedido>(formVazio());
  const [erros, setErros] = useState<ErrosCampos>({});
  const [gerando, setGerando] = useState(false);

  const abrirFormulario = () => {
    setForm(formVazio());
    setErros({});
    setFormularioAberto(true);
  };

  const fecharFormulario = () => {
    setFormularioAberto(false);
    setErros({});
  };

  const atualizar = (campo: keyof Omit<FormPedido, 'itens'>, valor: string) => {
    setForm(f => ({ ...f, [campo]: valor }));
    if (erros[campo as keyof ErrosCampos]) {
      setErros(e => ({ ...e, [campo]: undefined }));
    }
  };

  const atualizarItem = (id: string, campo: keyof ItemPedido, valor: string) => {
    setForm(f => ({
      ...f,
      itens: f.itens.map(i => i.id === id ? { ...i, [campo]: valor } : i)
    }));
    if (erros.itens) setErros(e => ({ ...e, itens: undefined }));
  };

  const adicionarItem = () => {
    setForm(f => ({ ...f, itens: [...f.itens, novoItem()] }));
  };

  const removerItem = (id: string) => {
    setForm(f => ({
      ...f,
      itens: f.itens.length > 1 ? f.itens.filter(i => i.id !== id) : f.itens
    }));
  };

  const handleGerar = async () => {
    const novosErros = validarFormulario(form);
    if (Object.keys(novosErros).length > 0) {
      setErros(novosErros);
      toast.error('Preencha todos os campos obrigatórios antes de gerar o pedido.');
      return;
    }
    setGerando(true);
    try {
      // Aqui será integrada a geração de arte via IA
      await new Promise(r => setTimeout(r, 2000));
      toast.success('Arte do pedido gerada com sucesso!', {
        description: 'A imagem do pedido será exibida em breve.'
      });
    } finally {
      setGerando(false);
    }
  };

  const totais = calcularTotais(form);

  const formatR = (v: number) =>
    `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Gerador de Pedidos</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Gere artes de pedidos comerciais automaticamente com IA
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
      {!formularioAberto && (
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
          {/* Aviso de campos obrigatórios */}
          {Object.keys(erros).length > 0 && (
            <div className="flex items-start gap-3 p-4 rounded-xl bg-destructive/10 border border-destructive/30">
              <AlertCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-destructive">Campos obrigatórios não preenchidos</p>
                <p className="text-xs text-destructive/80 mt-0.5">
                  Preencha todos os campos destacados antes de gerar a arte.
                </p>
              </div>
            </div>
          )}

          {/* Seção: Dados do Cliente */}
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
                <Label htmlFor="nomeEmpresa" className="flex items-center gap-1">
                  Nome da Empresa
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="nomeEmpresa"
                  placeholder="Ex: Empresa XYZ Ltda"
                  value={form.nomeEmpresa}
                  onChange={e => atualizar('nomeEmpresa', e.target.value)}
                  className={cn(erros.nomeEmpresa && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.nomeEmpresa && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.nomeEmpresa}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cnpj" className="flex items-center gap-1">
                  <Hash className="w-3.5 h-3.5 text-muted-foreground" />
                  CNPJ
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="cnpj"
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={e => atualizar('cnpj', formatCNPJ(e.target.value))}
                  className={cn(erros.cnpj && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.cnpj && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.cnpj}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dataEmissao" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Data de Emissão
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="dataEmissao"
                  type="date"
                  value={form.dataEmissao}
                  onChange={e => atualizar('dataEmissao', e.target.value)}
                  className={cn(erros.dataEmissao && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.dataEmissao && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.dataEmissao}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="enderecoEntrega" className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-muted-foreground" />
                  Endereço de Entrega
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="enderecoEntrega"
                  placeholder="Rua, número, bairro, cidade - UF"
                  value={form.enderecoEntrega}
                  onChange={e => atualizar('enderecoEntrega', e.target.value)}
                  className={cn(erros.enderecoEntrega && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.enderecoEntrega && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.enderecoEntrega}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Seção: Materiais */}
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
                  <Plus className="w-3.5 h-3.5" />
                  Adicionar Material
                </Button>
              </div>
              {erros.itens && (
                <p className="text-xs text-destructive flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3" />{erros.itens}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              {/* Cabeçalho da tabela */}
              <div className="hidden md:grid grid-cols-[2fr_1fr_1fr_auto] gap-3 px-1">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Material</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Qtd (kg)</span>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor/kg (R$)</span>
                <span className="w-8" />
              </div>

              {form.itens.map((item, idx) => (
                <div
                  key={item.id}
                  className={cn(
                    "grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto] gap-3 p-3 rounded-xl border",
                    erros.itens && (!item.material || !item.quantidade || !item.valorUnitario)
                      ? 'border-destructive/40 bg-destructive/5'
                      : 'border-border bg-muted/30'
                  )}
                >
                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Material</Label>
                    <Select
                      value={item.material}
                      onValueChange={v => atualizarItem(item.id, 'material', v)}
                    >
                      <SelectTrigger className={cn(
                        'h-9',
                        erros.itens && !item.material && 'border-destructive'
                      )}>
                        <SelectValue placeholder="Selecionar material" />
                      </SelectTrigger>
                      <SelectContent>
                        {MATERIAIS_LISTA.map(m => (
                          <SelectItem key={m} value={m}>{m}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Quantidade (kg)</Label>
                    <Input
                      type="number"
                      placeholder="0"
                      min="0"
                      step="0.01"
                      value={item.quantidade}
                      onChange={e => atualizarItem(item.id, 'quantidade', e.target.value)}
                      className={cn(
                        'h-9',
                        erros.itens && !item.quantidade && 'border-destructive'
                      )}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="md:hidden text-xs text-muted-foreground">Valor/kg (R$)</Label>
                    <Input
                      placeholder="0,00"
                      value={item.valorUnitario}
                      onChange={e => atualizarItem(item.id, 'valorUnitario', formatCurrency(e.target.value))}
                      className={cn(
                        'h-9',
                        erros.itens && !item.valorUnitario && 'border-destructive'
                      )}
                    />
                  </div>

                  <div className="flex items-end justify-end md:justify-center">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removerItem(item.id)}
                      disabled={form.itens.length === 1}
                      title="Remover material"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Subtotal da linha */}
                  {item.material && item.quantidade && item.valorUnitario && (
                    <div className="md:col-span-4 flex justify-end">
                      <Badge variant="secondary" className="text-xs">
                        Subtotal: {formatR((parseFloat(item.quantidade) || 0) * parseCurrency(item.valorUnitario))}
                      </Badge>
                    </div>
                  )}
                </div>
              ))}

              {/* Total kg + valor */}
              {form.itens.some(i => i.material && i.quantidade && i.valorUnitario) && (
                <div className="flex justify-end gap-3 pt-1">
                  <Badge variant="outline" className="text-xs gap-1">
                    <Package className="w-3 h-3" />
                    {totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg
                  </Badge>
                  <Badge variant="outline" className="text-xs gap-1">
                    <DollarSign className="w-3 h-3" />
                    Subtotal: {formatR(totais.subtotal)}
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Seção: Impostos e Frete */}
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
                <Label htmlFor="ipi" className="flex items-center gap-1">
                  IPI %
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="ipi"
                  type="number"
                  placeholder="0"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.ipi}
                  onChange={e => atualizar('ipi', e.target.value)}
                  className={cn(erros.ipi && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.ipi && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.ipi}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="icms" className="flex items-center gap-1">
                  ICMS %
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="icms"
                  type="number"
                  placeholder="0"
                  min="0"
                  max="100"
                  step="0.01"
                  value={form.icms}
                  onChange={e => atualizar('icms', e.target.value)}
                  className={cn(erros.icms && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.icms && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.icms}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="frete" className="flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5 text-muted-foreground" />
                  Frete (R$)
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="frete"
                  placeholder="0,00"
                  value={form.frete}
                  onChange={e => atualizar('frete', formatCurrency(e.target.value))}
                  className={cn(erros.frete && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.frete && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.frete}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Seção: Condições Comerciais */}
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
                <Label className="flex items-center gap-1">
                  <CreditCard className="w-3.5 h-3.5 text-muted-foreground" />
                  Condição de Pagamento
                  <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={form.condicaoPagamento}
                  onValueChange={v => {
                    atualizar('condicaoPagamento', v);
                  }}
                >
                  <SelectTrigger className={cn(erros.condicaoPagamento && 'border-destructive')}>
                    <SelectValue placeholder="Selecionar condição" />
                  </SelectTrigger>
                  <SelectContent>
                    {CONDICOES_PAGAMENTO.map(c => (
                      <SelectItem key={c} value={c}>{c}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {erros.condicaoPagamento && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.condicaoPagamento}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="dataEntrega" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Data de Entrega
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="dataEntrega"
                  type="date"
                  value={form.dataEntrega}
                  onChange={e => atualizar('dataEntrega', e.target.value)}
                  className={cn(erros.dataEntrega && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.dataEntrega && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.dataEntrega}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="periodoEntrega" className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  Período de Entrega
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="periodoEntrega"
                  placeholder="Ex: Manhã, Tarde, Integral"
                  value={form.periodoEntrega}
                  onChange={e => atualizar('periodoEntrega', e.target.value)}
                  className={cn(erros.periodoEntrega && 'border-destructive focus-visible:ring-destructive/30')}
                />
                {erros.periodoEntrega && (
                  <p className="text-xs text-destructive flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" />{erros.periodoEntrega}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Seção: Observações */}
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
              <Textarea
                placeholder="Informações adicionais, condições especiais, instruções de entrega..."
                value={form.observacoes}
                onChange={e => atualizar('observacoes', e.target.value)}
                rows={4}
                className="resize-none"
              />
            </CardContent>
          </Card>

          {/* Resumo do Pedido */}
          {totais.subtotal > 0 && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold text-primary">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal de Materiais</span>
                    <span className="font-medium">{formatR(totais.subtotal)}</span>
                  </div>
                  {totais.valorIPI > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">IPI ({form.ipi}%)</span>
                      <span className="font-medium">{formatR(totais.valorIPI)}</span>
                    </div>
                  )}
                  {totais.valorICMS > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">ICMS ({form.icms}%)</span>
                      <span className="font-medium">{formatR(totais.valorICMS)}</span>
                    </div>
                  )}
                  {totais.freteVal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Frete</span>
                      <span className="font-medium">{formatR(totais.freteVal)}</span>
                    </div>
                  )}
                  <div className="flex justify-between pt-1.5 border-t border-primary/20">
                    <span className="font-semibold text-foreground">Total do Pedido</span>
                    <span className="font-bold text-primary text-base">{formatR(totais.total)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Total em kg</span>
                    <span>{totais.totalKg.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} kg</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botões de ação */}
          <div className="flex items-center justify-between gap-3 pb-6">
            <Button variant="outline" onClick={fecharFormulario} className="gap-2" disabled={gerando}>
              <X className="w-4 h-4" />
              Cancelar
            </Button>
            <Button
              onClick={handleGerar}
              disabled={gerando}
              className="gap-2 min-w-40"
            >
              {gerando ? (
                <>
                  <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                  Gerando Arte...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Gerar Arte do Pedido
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
