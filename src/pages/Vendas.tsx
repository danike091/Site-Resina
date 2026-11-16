import { useState, useRef, useEffect, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { Material, Venda, EmpresaVendida, EMPRESAS_VENDIDA } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { VendasCalendar } from '@/components/VendasCalendar';
import {
  Plus, Search, ShoppingCart, Building2, Trash2, X, Filter,
  Paperclip, FileText, Image, Eye, ExternalLink, Upload, ChevronsUpDown, Check, Pencil,
  Calendar, Table2, CalendarDays, Truck, Download
} from 'lucide-react';
import { exportarVendasPlanilha } from '@/lib/export-vendas-xlsx';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function monthKeyOf(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

// Data de hoje no fuso local (YYYY-MM-DD).
// Não usar toISOString() — ele usa UTC e, no fim do dia no Brasil, devolve o dia seguinte.
function todayLocal(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

const CURRENT_MONTH_KEY = monthKeyOf(new Date());

function formatMonthLabel(ym: string) {
  const [y, m] = ym.split('-');
  return `${MESES[Number(m) - 1]} ${y}`;
}

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function isImage(url: string) {
  return /\.(jpg|jpeg|png|webp|gif)$/i.test(url);
}

type MatItem = { material: Material; quantidade: number; valorKg: number };

const IPI = 0.05;

function calcTotal(mats: MatItem[]) {
  return mats.reduce((s, m) => s + m.quantidade * m.valorKg, 0);
}
function calcKg(mats: MatItem[]) {
  return mats.reduce((s, m) => s + m.quantidade, 0);
}

type FormState = {
  leadId: string;
  clienteId: string;
  clienteNome: string;
  empresaVendida: EmpresaVendida;
  dataEmissao: string;
  dataEntrega: string;
  prazoPagamento: string;
  materiais: MatItem[];
  observacoes: string;
  vendedorId: string;
};

export default function Vendas() {
  const { currentUser, data, addVenda, deleteVenda, updateVenda, updateCliente } = useApp();
  const location = useLocation();
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(() => {
    const s = location.state as { openForm?: boolean; leadId?: string; clienteId?: string; empresa?: string } | null;
    return !!s?.openForm;
  });
  const [editingVenda, setEditingVenda] = useState<Venda | null>(null);
  const [search, setSearch] = useState('');
  const [filterVendedor, setFilterVendedor] = useState('');
  const [previewVenda, setPreviewVenda] = useState<Venda | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [empresaPopoverOpen, setEmpresaPopoverOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedMonth, setSelectedMonth] = useState<string>(CURRENT_MONTH_KEY);
  const [view, setView] = useState<'tabela' | 'calendario'>('tabela');
  const [detailVenda, setDetailVenda] = useState<Venda | null>(null);
  // Define qual data da venda o mês selecionado filtra: emissão (quando o pedido foi feito)
  // ou entrega (quando o pedido será entregue).
  const [filterDateField, setFilterDateField] = useState<'emissao' | 'entrega'>('emissao');

  const emptyForm = (): FormState => ({
    leadId: '',
    clienteId: '',
    clienteNome: '',
    empresaVendida: 'Lord',
    dataEmissao: todayLocal(),
    dataEntrega: '',
    prazoPagamento: '30 DDL',
    materiais: [],
    observacoes: '',
    vendedorId: currentUser?.id || '',
  });

  const [form, setForm] = useState<FormState>(() => {
    const state = location.state as { openForm?: boolean; leadId?: string; clienteId?: string; empresa?: string; condicaoPagamento?: string } | null;
    const base = emptyForm();
    if (state?.openForm) {
      return {
        ...base,
        leadId: state.leadId || '',
        clienteId: state.clienteId || '',
        clienteNome: state.empresa || '',
        prazoPagamento: state.condicaoPagamento || base.prazoPagamento,
      };
    }
    return base;
  });

  // Limpa o state de navegação para não reabrir o form ao voltar para a página
  useEffect(() => {
    const state = location.state as { openForm?: boolean } | null;
    if (state?.openForm) {
      window.history.replaceState({}, document.title);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const valorBase = calcTotal(form.materiais);
  const valorIPI = valorBase * IPI;
  const valorTotal = valorBase + valorIPI;
  const totalKg = calcKg(form.materiais);

  const isAdmin = currentUser?.role === 'gestor';
  const isRestrito = currentUser?.role === 'vendedor_restrito';

  const vendas = isAdmin
    ? data.vendas.filter(v => filterVendedor ? v.vendedorId === filterVendedor : true)
    : data.vendas.filter(v => v.vendedorId === currentUser?.id);

  // Lista de meses: últimos 12 meses + meses que tenham vendas (do mais recente para o mais antigo)
  const monthOptions = useMemo(() => {
    const set = new Set<string>();
    set.add(CURRENT_MONTH_KEY);
    // Sempre inclui os últimos 12 meses para o usuário poder navegar
    const now = new Date();
    for (let i = 0; i < 12; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      set.add(monthKeyOf(d));
    }
    // Inclui também qualquer mês que tenha vendas (mesmo além de 12 meses)
    data.vendas.forEach(v => {
      if (v.dataEmissao) set.add(v.dataEmissao.slice(0, 7));
    });
    return Array.from(set).sort().reverse();
  }, [data.vendas]);

  const filteredVendas = vendas.filter(v => {
    const q = search.toLowerCase();
    const matchesSearch = !search || v.clienteNome.toLowerCase().includes(q);
    const dateStr = filterDateField === 'entrega' ? v.dataEntrega : v.dataEmissao;
    const matchesMonth = dateStr ? dateStr.slice(0, 7) === selectedMonth : false;
    return matchesSearch && matchesMonth;
  });

  const totalReais = filteredVendas.reduce((s, v) => s + v.valorTotal, 0);
  const totalKgAll = filteredVendas.reduce((s, v) => s + v.totalKg, 0);

  // Navegação do calendário por mês
  const shiftMonth = (delta: number) => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    setSelectedMonth(monthKeyOf(d));
  };
  const goToToday = () => setSelectedMonth(CURRENT_MONTH_KEY);

  // Pedidos para o calendário: todos do usuário (admin: com filtro de vendedor) que têm dataEntrega no mês
  const vendasCalendario = vendas.filter(v =>
    !!v.dataEntrega && (!search || v.clienteNome.toLowerCase().includes(search.toLowerCase()))
  );

  const addMaterial = () => {
    setForm(f => ({ ...f, materiais: [...f.materiais, { material: 'LINEAR', quantidade: 0, valorKg: 0 }] }));
  };

  const removeMaterial = (idx: number) => {
    setForm(f => ({ ...f, materiais: f.materiais.filter((_, i) => i !== idx) }));
  };

  const updateMaterial = (idx: number, field: keyof MatItem, value: string | number) => {
    setForm(f => ({
      ...f,
      materiais: f.materiais.map((m, i) =>
        i === idx ? { ...m, [field]: field === 'material' ? value : Number(value) } : m
      ),
    }));
  };

  const leadsDisponiveis = data.leads.filter(l =>
    (l.qualificado || l.vendaFechada || l.status === 'em_contato' || l.status === 'informacoes_registradas') &&
    (isAdmin ? true : l.responsavelId === currentUser?.id)
  );

  const handleClienteChange = (leadId: string) => {
    const lead = leadsDisponiveis.find(l => l.id === leadId);
    setForm(f => ({
      ...f,
      leadId,
      clienteId: '',
      clienteNome: lead?.empresa || '',
      prazoPagamento: lead?.condicaoPagamento || f.prazoPagamento,
    }));
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowed.includes(file.type)) {
      alert('Apenas PDF e imagens (JPG, PNG, WEBP, GIF) são permitidos.');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      alert('O arquivo deve ter no máximo 20 MB.');
      return;
    }
    setSelectedFile(file);
  };

  const handleSave = async () => {
    if (!form.leadId && !form.clienteNome) return;
    setUploading(true);
    await addVenda(
      {
        ...form,
        empresaVendida: form.empresaVendida,
        valorTotal,
        totalKg,
        vendedorId: isAdmin ? (form.vendedorId || currentUser?.id || '') : (currentUser?.id || ''),
      },
      selectedFile || undefined
    );
    // Ao registrar a venda, encerra qualquer negociação em aberto do cliente.
    if (form.clienteId) {
      const cli = data.clientes.find(c => c.id === form.clienteId);
      if (cli?.negociacaoAberta) {
        updateCliente(form.clienteId, { negociacaoAberta: false });
      }
    }
    setUploading(false);
    setFormOpen(false);
    resetForm();
  };

  const handleEditSave = async () => {
    if (!editingVenda) return;
    setUploading(true);
    await updateVenda(
      editingVenda.id,
      {
        clienteNome: form.clienteNome,
        empresaVendida: form.empresaVendida,
        dataEmissao: form.dataEmissao,
        dataEntrega: form.dataEntrega,
        prazoPagamento: form.prazoPagamento,
        materiais: form.materiais,
        observacoes: form.observacoes,
        valorTotal,
        totalKg,
        vendedorId: isAdmin ? (form.vendedorId || currentUser?.id || '') : (currentUser?.id || ''),
      },
      selectedFile || undefined
    );
    setUploading(false);
    setEditingVenda(null);
    resetForm();
  };

  const openEditDialog = (v: Venda) => {
    setEditingVenda(v);
    setForm({
      leadId: '',
      clienteId: v.clienteId || '',
      clienteNome: v.clienteNome,
      empresaVendida: v.empresaVendida || 'Lord',
      dataEmissao: v.dataEmissao,
      dataEntrega: v.dataEntrega || '',
      prazoPagamento: v.prazoPagamento,
      materiais: v.materiais.map(m => ({
        material: m.material,
        quantidade: m.quantidade,
        valorKg: m.valorKg ?? 0,
      })),
      observacoes: v.observacoes || '',
      vendedorId: v.vendedorId,
    });
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const resetForm = () => {
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setForm(emptyForm());
  };

  const getVendedorName = (id: string) => data.users.find(u => u.id === id)?.name.split(' ')[0] || id;

  const handleExportarPlanilha = () => {
    if (filteredVendas.length === 0) {
      toast.error('Não há pedidos para exportar neste mês.');
      return;
    }
    const res = exportarVendasPlanilha(filteredVendas, selectedMonth, getVendedorName);
    toast.success(`Planilha gerada: ${res.linhas} linha(s) de ${res.mes}.`);
  };

  // Shared form content used in both create and edit dialogs
  const renderFormContent = (isEdit = false) => (
    <ScrollArea className="max-h-[75vh]">
      <div className="space-y-5 pr-4">

        {/* Cliente */}
        <div className="space-y-1">
          <Label className="text-xs">Empresa *</Label>
          {isEdit || isRestrito ? (
            <Input
              value={form.clienteNome}
              onChange={e => setForm(f => ({ ...f, clienteNome: e.target.value, leadId: '' }))}
              placeholder="Nome da empresa"
            />
          ) : (
            <Popover open={empresaPopoverOpen} onOpenChange={setEmpresaPopoverOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  role="combobox"
                  aria-expanded={empresaPopoverOpen}
                  className="w-full justify-between font-normal"
                >
                  <span className={cn('truncate min-w-0', form.clienteNome ? 'text-foreground' : 'text-muted-foreground')}>
                    {form.clienteNome || 'Pesquisar empresa...'}
                  </span>
                  <ChevronsUpDown className="w-4 h-4 shrink-0 text-muted-foreground" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-full p-0" align="start" style={{ width: 'var(--radix-popover-trigger-width)' }}>
                <Command>
                  <CommandInput placeholder="Digite para pesquisar..." />
                  <CommandList>
                    <CommandEmpty>Nenhuma empresa encontrada.</CommandEmpty>
                    <CommandGroup>
                      {leadsDisponiveis.map(l => (
                        <CommandItem
                          key={l.id}
                          value={l.empresa}
                          onSelect={() => {
                            handleClienteChange(l.id);
                            setEmpresaPopoverOpen(false);
                          }}
                        >
                          <Check className={`mr-2 h-4 w-4 ${form.leadId === l.id ? 'opacity-100' : 'opacity-0'}`} />
                          {l.empresa}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          )}
        </div>

        {/* Datas e pagamento */}
        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1">
            <Label className="text-xs">Data de Emissão</Label>
            <Input type="date" value={form.dataEmissao} onChange={e => setForm(f => ({ ...f, dataEmissao: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Data de Entrega</Label>
            <Input type="date" value={form.dataEntrega} onChange={e => setForm(f => ({ ...f, dataEntrega: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Prazo de Pagamento</Label>
            <Input placeholder="30 DDL, À vista..." value={form.prazoPagamento} onChange={e => setForm(f => ({ ...f, prazoPagamento: e.target.value }))} />
          </div>
        </div>

        {/* Empresa por qual está vendendo */}
        <div className="space-y-1">
          <Label className="text-xs">Vendendo por qual empresa</Label>
          <Select value={form.empresaVendida} onValueChange={v => setForm(f => ({ ...f, empresaVendida: v as EmpresaVendida }))}>
            <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
            <SelectContent>
              {EMPRESAS_VENDIDA.map(emp => (
                <SelectItem key={emp} value={emp}>{emp}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {isAdmin && (
          <div className="space-y-1">
            <Label className="text-xs">Vendedor</Label>
            <Select value={form.vendedorId} onValueChange={v => setForm(f => ({ ...f, vendedorId: v }))}>
              <SelectTrigger><SelectValue placeholder="Selecionar..." /></SelectTrigger>
              <SelectContent>
                {data.users.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Materiais com valor/KG */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label className="text-xs">Materiais, Quantidades e Valor por KG</Label>
            <Button type="button" variant="outline" size="sm" onClick={addMaterial}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Adicionar
            </Button>
          </div>

          {form.materiais.length > 0 && (
            <div className="grid grid-cols-[1fr_100px_110px_28px] gap-2 px-1">
              <span className="text-[11px] text-muted-foreground font-medium">Material</span>
              <span className="text-[11px] text-muted-foreground font-medium">Quantidade (KG)</span>
              <span className="text-[11px] text-muted-foreground font-medium">Valor por KG (R$)</span>
              <span />
            </div>
          )}

          {form.materiais.map((m, idx) => (
            <div key={idx} className="grid grid-cols-[1fr_100px_110px_28px] gap-2 items-center">
              <Select value={m.material} onValueChange={v => updateMaterial(idx, 'material', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {MATERIAIS.map(mat => <SelectItem key={mat} value={mat}>{mat}</SelectItem>)}
                </SelectContent>
              </Select>
              <Input
                type="number"
                placeholder="0"
                value={m.quantidade || ''}
                onChange={e => updateMaterial(idx, 'quantidade', e.target.value)}
              />
              <Input
                type="number"
                placeholder="0,00"
                step="0.01"
                value={m.valorKg || ''}
                onChange={e => updateMaterial(idx, 'valorKg', e.target.value)}
              />
              <Button type="button" variant="ghost" size="icon" className="h-7 w-7" onClick={() => removeMaterial(idx)}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}

          {form.materiais.length > 0 && (
            <div className="bg-muted rounded-lg px-4 py-3 space-y-2 mt-1">
              <div className="flex items-center justify-between">
                <div className="flex gap-6">
                  <div>
                    <p className="text-[11px] text-muted-foreground">Total KG</p>
                    <p className="text-sm font-bold text-foreground">{totalKg.toLocaleString()} kg</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">Subtotal</p>
                    <p className="text-sm font-medium text-foreground">{formatCurrency(valorBase)}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-muted-foreground">IPI (5%)</p>
                    <p className="text-sm font-medium text-foreground">+ {formatCurrency(valorIPI)}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-muted-foreground font-medium">Total com IPI</p>
                  <p className="text-base font-bold text-primary">{formatCurrency(valorTotal)}</p>
                </div>
              </div>
              <div className="border-t border-border/50 pt-2 flex items-center justify-between">
                <p className="text-[11px] text-muted-foreground">Preço médio/KG (sem IPI)</p>
                <p className="text-xs font-medium text-foreground">
                  {totalKg > 0 ? `R$ ${(valorBase / totalKg).toFixed(2)}` : '—'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <Label className="text-xs">Observações</Label>
          <Textarea rows={2} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
        </div>

        {/* Upload de arquivo */}
        <div className="space-y-1">
          <Label className="text-xs">{isEdit ? 'Substituir Arquivo do Pedido (opcional)' : 'Arquivo do Pedido'}</Label>
          <div
            className="border-2 border-dashed border-border rounded-xl p-5 flex flex-col items-center gap-2 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
            onClick={() => fileInputRef.current?.click()}
          >
            {selectedFile ? (
              <div className="flex items-center gap-3 w-full">
                <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  {selectedFile.type === 'application/pdf'
                    ? <FileText className="w-4 h-4 text-primary" />
                    : <Image className="w-4 h-4 text-primary" />
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground truncate">{selectedFile.name}</p>
                  <p className="text-xs text-muted-foreground">{(selectedFile.size / 1024).toFixed(0)} KB</p>
                </div>
                <button
                  type="button"
                  className="shrink-0 text-muted-foreground hover:text-destructive transition-colors"
                  onClick={e => { e.stopPropagation(); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                  <Upload className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="text-center">
                  <p className="text-sm font-medium text-foreground">
                    {isEdit ? 'Clique para substituir o arquivo' : 'Clique para anexar o pedido'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">PDF ou imagem · máx. 20 MB</p>
                </div>
              </>
            )}
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

      </div>
    </ScrollArea>
  );

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Vendas</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {filteredVendas.length} pedido{filteredVendas.length === 1 ? '' : 's'} em {formatMonthLabel(selectedMonth)}
            {view === 'tabela' && ` · por ${filterDateField === 'entrega' ? 'entrega' : 'emissão'}`}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={handleExportarPlanilha}>
            <Download className="w-4 h-4 mr-1.5" /> Exportar planilha
          </Button>
          <Button onClick={() => { resetForm(); setFormOpen(true); }}>
            <Plus className="w-4 h-4 mr-1.5" /> Registrar Venda
          </Button>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Faturamento</p>
          <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totalReais)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Total KG</p>
          <p className="text-xl font-bold text-foreground mt-1">{(totalKgAll / 1000).toFixed(1)}t</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Pedidos</p>
          <p className="text-xl font-bold text-foreground mt-1">{filteredVendas.length}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-muted-foreground">Ticket Médio</p>
          <p className="text-xl font-bold text-foreground mt-1">
            {filteredVendas.length ? formatCurrency(totalReais / filteredVendas.length) : 'R$ 0'}
          </p>
        </CardContent></Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <Select value={selectedMonth} onValueChange={setSelectedMonth}>
          <SelectTrigger className="w-44">
            <Calendar className="w-3.5 h-3.5 mr-1" />
            <SelectValue placeholder="Mês" />
          </SelectTrigger>
          <SelectContent>
            {monthOptions.map(ym => (
              <SelectItem key={ym} value={ym}>{formatMonthLabel(ym)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {view === 'tabela' && (
          <div className="flex items-center bg-muted rounded-lg p-0.5 border border-border">
            <button
              onClick={() => setFilterDateField('emissao')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filterDateField === 'emissao' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Calendar className="w-3.5 h-3.5" /> Por emissão
            </button>
            <button
              onClick={() => setFilterDateField('entrega')}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                filterDateField === 'entrega' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Truck className="w-3.5 h-3.5" /> Por entrega
            </button>
          </div>
        )}
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Buscar por empresa..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        {isAdmin && (
          <Select value={filterVendedor || 'all'} onValueChange={v => setFilterVendedor(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-44">
              <Filter className="w-3.5 h-3.5 mr-1" />
              <SelectValue placeholder="Todos vendedores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {data.users.map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <div className="ml-auto flex items-center bg-muted rounded-lg p-0.5 border border-border">
          <button
            onClick={() => setView('tabela')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              view === 'tabela' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" /> Tabela
          </button>
          <button
            onClick={() => setView('calendario')}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              view === 'calendario' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <CalendarDays className="w-3.5 h-3.5" /> Calendário
          </button>
        </div>
      </div>

      {/* Calendário de entregas */}
      {view === 'calendario' && (
        <VendasCalendar
          vendas={vendasCalendario}
          selectedMonth={selectedMonth}
          onPrev={() => shiftMonth(-1)}
          onNext={() => shiftMonth(1)}
          onToday={goToToday}
          onOrderClick={(v) => setDetailVenda(v)}
        />
      )}

      {/* Table */}
      {view === 'tabela' && (
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Empresa</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Vendido por</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Materiais</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Total KG</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Valor</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Emissão</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Entrega</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Pagamento</th>
                {isAdmin && <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Vendedor</th>}
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Arquivo</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filteredVendas.map(v => (
                <tr
                  key={v.id}
                  className="hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => setDetailVenda(v)}
                >
                  <td className="px-4 py-3 max-w-[220px]">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                        <Building2 className="w-3.5 h-3.5 text-primary" />
                      </div>
                      <span className="font-medium text-foreground truncate">{v.clienteNome}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className="text-xs bg-muted text-foreground px-2 py-1 rounded-md font-medium">
                      {v.empresaVendida || 'Lord'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {v.materiais.map((m, i) => (
                        <span key={i} className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{m.material}</span>
                      ))}
                    </div>
                  </td>
                  <td className="px-4 py-3 font-medium text-foreground">{(v.totalKg / 1000).toFixed(1)}t</td>
                  <td className="px-4 py-3 font-bold text-foreground">{formatCurrency(v.valorTotal)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.dataEmissao}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.dataEntrega || '—'}</td>
                  <td className="px-4 py-3 text-muted-foreground">{v.prazoPagamento}</td>
                  {isAdmin && <td className="px-4 py-3 text-muted-foreground">{getVendedorName(v.vendedorId)}</td>}
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    {v.arquivo ? (
                      <Button
                        variant="ghost" size="sm"
                        className="h-7 px-2 gap-1.5 text-primary hover:text-primary hover:bg-primary/10"
                        onClick={() => setPreviewVenda(v)}
                      >
                        {isImage(v.arquivo) ? <Image className="w-3.5 h-3.5" /> : <FileText className="w-3.5 h-3.5" />}
                        <Eye className="w-3 h-3" />
                      </Button>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                        onClick={() => openEditDialog(v)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button
                        variant="ghost" size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => setConfirmDeleteId(v.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredVendas.length === 0 && (
                <tr>
                  <td colSpan={isAdmin ? 11 : 10} className="px-4 py-12 text-center text-muted-foreground">
                    <ShoppingCart className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    Nenhuma venda {filterDateField === 'entrega' ? 'entregue' : 'registrada'} em {formatMonthLabel(selectedMonth)}
                    {filterDateField === 'emissao' && (
                      <span className="block text-xs mt-1">
                        Tente selecionar <span className="font-medium text-foreground">Por entrega</span> para ver os pedidos que serão entregues neste mês.
                      </span>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Detalhes do pedido (somente leitura) — aberto ao clicar na linha ou no calendário */}
      <Dialog open={!!detailVenda} onOpenChange={() => setDetailVenda(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-primary" />
              Detalhes do Pedido
            </DialogTitle>
          </DialogHeader>
          {detailVenda && (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{detailVenda.clienteNome}</p>
                  <p className="text-xs text-muted-foreground">
                    {detailVenda.dataEntrega
                      ? `Entrega em ${new Date(detailVenda.dataEntrega + 'T00:00:00').toLocaleDateString('pt-BR')}`
                      : 'Sem data de entrega'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 bg-muted/40 rounded-lg p-3">
                <div>
                  <p className="text-[11px] text-muted-foreground">Valor</p>
                  <p className="text-sm font-bold text-foreground">{formatCurrency(detailVenda.valorTotal)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Total KG</p>
                  <p className="text-sm font-bold text-foreground">{(detailVenda.totalKg / 1000).toFixed(1)}t</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Emissão</p>
                  <p className="text-sm font-medium text-foreground">{new Date(detailVenda.dataEmissao + 'T00:00:00').toLocaleDateString('pt-BR')}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-sm">
                <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-[11px] text-muted-foreground">Vendido por:</span>
                <span className="text-xs bg-muted text-foreground px-2 py-1 rounded-md font-medium">
                  {detailVenda.empresaVendida || 'Lord'}
                </span>
              </div>

              {detailVenda.materiais.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs text-muted-foreground font-medium">Materiais</p>
                  <div className="rounded-lg border border-border divide-y divide-border overflow-hidden">
                    {detailVenda.materiais.map((m, i) => (
                      <div key={i} className="flex items-center justify-between bg-muted/20 px-3 py-2">
                        <span className="text-sm font-medium text-primary">{m.material}</span>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground">
                          <span>{m.quantidade.toLocaleString()} kg</span>
                          <span className="text-foreground/70">·</span>
                          <span>R$ {(m.valorKg ?? 0).toFixed(2)}/kg</span>
                          <span className="text-foreground/70">·</span>
                          <span className="font-medium text-foreground">
                            {formatCurrency(m.quantidade * (m.valorKg ?? 0))}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <p className="text-[11px] text-muted-foreground">Pagamento</p>
                  <p className="font-medium text-foreground">{detailVenda.prazoPagamento || '—'}</p>
                </div>
                {isAdmin && (
                  <div>
                    <p className="text-[11px] text-muted-foreground">Vendedor</p>
                    <p className="font-medium text-foreground">{getVendedorName(detailVenda.vendedorId)}</p>
                  </div>
                )}
              </div>

              {detailVenda.observacoes && (
                <div>
                  <p className="text-xs text-muted-foreground font-medium mb-1">Observações</p>
                  <p className="text-sm text-foreground bg-muted/30 rounded-md p-2">{detailVenda.observacoes}</p>
                </div>
              )}

              <div className="flex gap-2 pt-1">
                {detailVenda.arquivo && (
                  <Button
                    variant="outline" size="sm" className="flex-1"
                    onClick={() => { setPreviewVenda(detailVenda); setDetailVenda(null); }}
                  >
                    <Eye className="w-3.5 h-3.5 mr-1.5" /> Ver arquivo
                  </Button>
                )}
                <Button
                  variant="outline" size="sm" className="flex-1"
                  onClick={() => { const v = detailVenda; setDetailVenda(null); if (v) openEditDialog(v); }}
                >
                  <Pencil className="w-3.5 h-3.5 mr-1.5" /> Editar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm Delete */}
      <Dialog open={!!confirmDeleteId} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Excluir venda</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Tem certeza que deseja excluir esta venda? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => { if (confirmDeleteId) deleteVenda(confirmDeleteId); setConfirmDeleteId(null); }}>
              Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* File Preview */}
      <Dialog open={!!previewVenda} onOpenChange={() => setPreviewVenda(null)}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Paperclip className="w-4 h-4" />
              Arquivo do Pedido — {previewVenda?.clienteNome}
            </DialogTitle>
          </DialogHeader>
          {previewVenda?.arquivo && (
            <div className="space-y-3">
              {isImage(previewVenda.arquivo) ? (
                <div className="rounded-lg overflow-hidden border border-border bg-muted/20 flex items-center justify-center max-h-[60vh]">
                  <img src={previewVenda.arquivo} alt="Arquivo do pedido" className="max-w-full max-h-[60vh] object-contain" />
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden" style={{ height: '60vh' }}>
                  <iframe src={previewVenda.arquivo} className="w-full h-full" title="PDF do pedido" />
                </div>
              )}
              <div className="flex justify-end">
                <Button variant="outline" size="sm" onClick={() => window.open(previewVenda.arquivo, '_blank')}>
                  <ExternalLink className="w-3.5 h-3.5 mr-1.5" /> Abrir em nova aba
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Create Form Dialog */}
      <Dialog open={formOpen} onOpenChange={v => { if (!v) resetForm(); setFormOpen(v); }}>
        <DialogContent className="sm:max-w-5xl w-[98vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Registrar Venda</DialogTitle></DialogHeader>
          {renderFormContent(false)}
          <DialogFooter>
            <Button variant="outline" onClick={() => { resetForm(); setFormOpen(false); }}>Cancelar</Button>
            <Button onClick={handleSave} disabled={(!form.leadId && !form.clienteNome) || form.materiais.length === 0 || uploading}>
              {uploading ? 'Enviando...' : 'Registrar Venda'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Form Dialog */}
      <Dialog open={!!editingVenda} onOpenChange={v => { if (!v) { setEditingVenda(null); resetForm(); } }}>
        <DialogContent className="sm:max-w-5xl w-[98vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader><DialogTitle className="truncate">Editar Venda — {editingVenda?.clienteNome}</DialogTitle></DialogHeader>
          {renderFormContent(true)}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setEditingVenda(null); resetForm(); }}>Cancelar</Button>
            <Button onClick={handleEditSave} disabled={!form.clienteNome || form.materiais.length === 0 || uploading}>
              {uploading ? 'Salvando...' : 'Salvar Alterações'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
