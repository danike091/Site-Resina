import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Cliente, Material } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus, Search, Phone, Mail, Pencil,
  Building2, CheckCircle, AlertCircle, Clock, AlertTriangle, Package, MapPin, CalendarClock, Trophy
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];
const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

const emptyCliente: Omit<Cliente, 'id' | 'criadoEm'> = {
  empresa: '', comprador: '', telefone: '', email: '', cnpj: '', cidade: '', estado: 'SP',
  materiais: [], condicaoPagamento: '30 DDL', volumeMensal: 0, ultimoPedido: '',
  ultimoContato: '', status: 'ativo', analiseCredito: 'sim', observacoes: '', responsavelId: '',
  recebeBag: false, recebeSacariaLisa: false, dataUltimaVisita: '',
};

const statusInfo: Record<Cliente['status'], { label: string; icon: React.ReactNode; className: string }> = {
  ativo: { label: 'Ativo', icon: <CheckCircle className="w-3.5 h-3.5" />, className: 'bg-chart-3/15 text-chart-3' },
  inativo: { label: 'Inativo', icon: <Clock className="w-3.5 h-3.5" />, className: 'bg-muted text-muted-foreground' },
  em_risco: { label: 'Em risco', icon: <AlertCircle className="w-3.5 h-3.5" />, className: 'bg-destructive/15 text-destructive' },
};

export default function Clientes() {
  const { currentUser, data, addCliente, updateCliente } = useApp();
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [filterMaterial, setFilterMaterial] = useState<Material | ''>('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filtroVendedorId, setFiltroVendedorId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<Omit<Cliente, 'id' | 'criadoEm'>>(emptyCliente);

  const isAdmin = currentUser?.role === 'gestor';

  // Vendedores que aparecem como abas (gestor + vendedores)
  const vendedores = data.users
    .filter(u => u.role === 'vendedor' || u.role === 'gestor')
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const myClientes = data.clientes.filter(c => {
    // Quem o gestor vê: todos (padrão) ou só do vendedor selecionado na aba.
    // Cada vendedor vê apenas os seus.
    if (isAdmin) {
      if (filtroVendedorId && c.responsavelId !== filtroVendedorId) return false;
    } else {
      if (c.responsavelId !== currentUser?.id) return false;
    }
    return true;
  }).filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !search || c.empresa.toLowerCase().includes(q) || c.comprador.toLowerCase().includes(q) || c.cidade.toLowerCase().includes(q);
    const matchEstado = !filterEstado || c.estado === filterEstado;
    const matchMaterial = !filterMaterial || c.materiais.includes(filterMaterial as Material);
    const matchStatus = !filterStatus || c.status === filterStatus;
    return matchSearch && matchEstado && matchMaterial && matchStatus;
  });

  // Contagem de clientes por vendedor (para as abas) — ignora busca/filtros
  const countPorVendedor = (vendedorId: string) =>
    data.clientes.filter(c => c.responsavelId === vendedorId).length;

  // Empresas que tiveram venda registrada no mês atual — ganham card verde + troféu
  const agora = new Date();
  const mesAtual = agora.getMonth() + 1;
  const anoAtual = agora.getFullYear();
  const empresasComVendaMes = new Set(
    data.vendas
      .filter(v => {
        if (!v.dataEmissao) return false;
        const partes = v.dataEmissao.split('T')[0].split('-').map(Number);
        return partes[0] === anoAtual && partes[1] === mesAtual;
      })
      .map(v => v.clienteNome?.toLowerCase().trim())
      .filter(Boolean)
  );
  const vendasNoMes = (empresa: string) =>
    !!empresa && empresasComVendaMes.has(empresa.toLowerCase().trim());

  const openNew = () => {
    setForm({ ...emptyCliente, responsavelId: currentUser?.id || '' });
    setIsEditing(false);
    setErro('');
    setFormOpen(true);
  };

  const openEdit = (c: Cliente) => {
    setForm({ ...c });
    setSelectedId(c.id);
    setIsEditing(true);
    setErro('');
    setFormOpen(true);
  };

  function detectarDuplicado(nomeEmpresa: string, ignorarClienteId?: string): { tipo: 'lead' | 'cliente'; empresa: string; responsavel: string } | null {
    if (!nomeEmpresa.trim() || nomeEmpresa.trim().length < 3) return null;
    const q = nomeEmpresa.toLowerCase().trim();

    const clienteDup = data.clientes.find(c => {
      if (ignorarClienteId && c.id === ignorarClienteId) return false;
      return c.empresa?.toLowerCase().includes(q) || q.includes(c.empresa?.toLowerCase().trim());
    });
    if (clienteDup) {
      const responsavel = data.users.find(u => u.id === clienteDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'cliente', empresa: clienteDup.empresa, responsavel };
    }

    const leadDup = data.leads.find(l =>
      l.empresa?.toLowerCase().includes(q) || q.includes(l.empresa?.toLowerCase().trim())
    );
    if (leadDup) {
      const responsavel = data.users.find(u => u.id === leadDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'lead', empresa: leadDup.empresa, responsavel };
    }

    return null;
  }

  const duplicadoCliente = !isEditing
    ? detectarDuplicado(form.empresa)
    : detectarDuplicado(form.empresa, selectedId);

  const [erro, setErro] = useState('');

  const camposObrigatorios = [
    { campo: 'empresa',            valor: form.empresa,            rotulo: 'Empresa' },
    { campo: 'comprador',           valor: form.comprador,           rotulo: 'Comprador' },
    { campo: 'telefone',            valor: form.telefone,            rotulo: 'Telefone' },
    { campo: 'email',               valor: form.email,               rotulo: 'Email' },
    { campo: 'cnpj',                valor: form.cnpj,                 rotulo: 'CNPJ' },
    { campo: 'cidade',              valor: form.cidade,               rotulo: 'Cidade' },
    { campo: 'estado',              valor: form.estado,               rotulo: 'Estado' },
    { campo: 'condicaoPagamento',   valor: form.condicaoPagamento,    rotulo: 'Condição de Pagamento' },
    { campo: 'volumeMensal',        valor: form.volumeMensal > 0 ? String(form.volumeMensal) : '', rotulo: 'Volume Mensal' },
    { campo: 'ultimoContato',       valor: form.ultimoContato,        rotulo: 'Último Contato' },
    { campo: 'ultimoPedido',       valor: form.ultimoPedido,          rotulo: 'Último Pedido' },
    { campo: 'dataUltimaVisita',    valor: form.dataUltimaVisita,     rotulo: 'Data da última visita' },
    { campo: 'observacoes',         valor: form.observacoes,         rotulo: 'Observações' },
    { campo: 'materiais',           valor: form.materiais.length > 0 ? 'ok' : '', rotulo: 'Materiais Comprados' },
  ];

  const camposFaltando = camposObrigatorios.filter(c => !String(c.valor ?? '').trim());

  const podeSalvar = camposFaltando.length === 0 && !duplicadoCliente;

  const handleSave = () => {
    if (camposFaltando.length > 0) {
      const lista = camposFaltando.map(c => c.rotulo).join(', ');
      setErro(`Preencha todos os campos antes de salvar. Faltando: ${lista}.`);
      return;
    }
    setErro('');
    if (isEditing) {
      updateCliente(selectedId, form);
    } else {
      addCliente(form);
    }
    setFormOpen(false);
  };

  const toggleMaterial = (m: Material) => {
    setForm(f => ({
      ...f,
      materiais: f.materiais.includes(m) ? f.materiais.filter(x => x !== m) : [...f.materiais, m],
    }));
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {myClientes.length} {myClientes.length === 1 ? 'cliente' : 'clientes'} cadastrados
          </p>
        </div>
        <Button onClick={openNew}>
          <Plus className="w-4 h-4 mr-1.5" /> Novo Cliente
        </Button>
      </div>

      {/* Abas por vendedor (só gestor) */}
      {isAdmin && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground hidden sm:inline">Vendedor:</span>
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={() => setFiltroVendedorId('')}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                filtroVendedorId === ''
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              )}
            >
              Todos
              <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", filtroVendedorId === '' ? "bg-primary-foreground/20" : "bg-muted")}>{data.clientes.length}</span>
            </button>
            {vendedores.map(v => {
              const n = countPorVendedor(v.id);
              const ativo = filtroVendedorId === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setFiltroVendedorId(v.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                    ativo
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {v.avatar ? (
                    <img src={v.avatar} alt={v.name} className="w-4 h-4 rounded-full object-cover" />
                  ) : (
                    <span className={cn("w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0", ativo ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary")}>
                      {v.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-28 truncate">{v.name.split(' ')[0]}</span>
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", ativo ? "bg-primary-foreground/20" : "bg-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar empresa, comprador, cidade..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterEstado || 'all'} onValueChange={v => setFilterEstado(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-28"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMaterial} onValueChange={v => setFilterMaterial(v === 'all' ? '' : v as Material)}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Material" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {MATERIAIS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus || 'all'} onValueChange={v => setFilterStatus(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
            <SelectItem value="em_risco">Em risco</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Cards de clientes */}
      {myClientes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/40 py-16 text-center">
          <Building2 className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-foreground font-medium">Nenhum cliente cadastrado ainda</p>
          <p className="text-sm text-muted-foreground mt-1">
            Clique em <span className="font-semibold text-foreground">Novo Cliente</span> para registrar o primeiro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {myClientes.map(c => {
            const si = statusInfo[c.status];
            const resp = data.users.find(u => u.id === c.responsavelId)?.name.split(' ')[0] || '—';
            const temVendaMes = vendasNoMes(c.empresa);
            return (
              <div
                key={c.id}
                className={cn(
                  "group rounded-xl border p-4 flex flex-col gap-3 hover:shadow-md transition-all cursor-pointer",
                  temVendaMes
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600 hover:border-emerald-500"
                    : "bg-card border-border hover:border-primary/40"
                )}
                onClick={() => openEdit(c)}
              >
                {/* topo */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", temVendaMes ? "bg-emerald-500/15" : "bg-primary/10")}>
                      {temVendaMes
                        ? <Trophy className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                        : <Building2 className="w-4 h-4 text-primary" />}
                    </div>
                    <div className="min-w-0">
                      <p className={cn("font-semibold truncate leading-tight", temVendaMes ? "text-emerald-800 dark:text-emerald-200" : "text-foreground")}>{c.empresa || 'Sem nome'}</p>
                      <p className="text-xs text-muted-foreground truncate">{c.comprador || '—'}</p>
                    </div>
                  </div>
                  <span className={cn("inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-full font-medium shrink-0", si.className)}>
                    {si.icon}{si.label}
                  </span>
                </div>

                {/* localização */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{c.cidade || '—'}/{c.estado}</span>
                  <span className="ml-auto text-muted-foreground/70">Resp.: {resp}</span>
                </div>

                {/* materiais */}
                <div className="flex flex-wrap gap-1.5">
                  {(c.materiais || []).slice(0, 3).map(m => (
                    <span key={m} className="text-[11px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-medium">{m}</span>
                  ))}
                  {(c.materiais || []).length > 3 && (
                    <span className="text-[11px] text-muted-foreground px-1">+{(c.materiais || []).length - 3}</span>
                  )}
                  {(c.materiais || []).length === 0 && (
                    <span className="text-[11px] text-muted-foreground/60">Sem materiais</span>
                  )}
                </div>

                {/* embalagens + última visita */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {temVendaMes && (
                    <span className="text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold inline-flex items-center gap-1">
                      <Trophy className="w-3 h-3" /> Venda este mês
                    </span>
                  )}
                  {c.recebeBag && (
                    <span className="text-[11px] bg-chart-2/15 text-chart-2 px-2 py-0.5 rounded-full font-medium">Recebe em bag</span>
                  )}
                  {c.recebeSacariaLisa && (
                    <span className="text-[11px] bg-chart-3/15 text-chart-3 px-2 py-0.5 rounded-full font-medium">Recebe sacaria lisa</span>
                  )}
                  {!c.recebeBag && !c.recebeSacariaLisa && (
                    <span className="text-[11px] text-muted-foreground/60">Sem tipo de embalagem</span>
                  )}
                  {c.dataUltimaVisita && (
                    <span className="ml-auto text-[11px] text-muted-foreground inline-flex items-center gap-1">
                      <CalendarClock className="w-3 h-3" />Última visita: {new Date(c.dataUltimaVisita + 'T12:00:00').toLocaleDateString('pt-BR')}
                    </span>
                  )}
                </div>

                {/* contato + volume */}
                <div className="flex items-end justify-between gap-3 pt-2 border-t border-border">
                  <div className="space-y-0.5 min-w-0">
                    {c.telefone && (
                      <p className="text-xs flex items-center gap-1.5 text-muted-foreground truncate">
                        <Phone className="w-3 h-3 shrink-0" />{c.telefone}
                      </p>
                    )}
                    {c.email && (
                      <p className="text-xs flex items-center gap-1.5 text-muted-foreground truncate">
                        <Mail className="w-3 h-3 shrink-0" />{c.email}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="flex items-center gap-1 text-sm font-semibold text-foreground">
                      <Package className="w-3.5 h-3.5 text-primary" />
                      {c.volumeMensal ? c.volumeMensal.toLocaleString('pt-BR') : 0} kg
                    </div>
                    <p className="text-[10px] text-muted-foreground">{c.condicaoPagamento}</p>
                  </div>
                </div>

                {/* editar */}
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 gap-1.5 text-muted-foreground hover:text-foreground"
                    onClick={(e) => { e.stopPropagation(); openEdit(c); }}
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="grid grid-cols-2 gap-4 pr-4">
              <div className="space-y-1 col-span-2">
                <Label className="text-xs">Empresa *</Label>
                <Input
                  value={form.empresa}
                  onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}
                  className={duplicadoCliente ? 'border-amber-400 focus-visible:ring-amber-400' : ''}
                />
                {duplicadoCliente && (
                  <div className="flex items-start gap-2 mt-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Empresa já cadastrada como <span className="font-semibold">{duplicadoCliente.tipo === 'lead' ? 'lead' : 'cliente'}</span> pelo <span className="font-semibold">{duplicadoCliente.responsavel}</span>: &ldquo;{duplicadoCliente.empresa}&rdquo;
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Comprador <span className="text-destructive">*</span></Label>
                <Input value={form.comprador} onChange={e => setForm(f => ({ ...f, comprador: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Telefone <span className="text-destructive">*</span></Label>
                <Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email <span className="text-destructive">*</span></Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">CNPJ <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cidade <span className="text-destructive">*</span></Label>
                <Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estado <span className="text-destructive">*</span></Label>
                <Select value={form.estado} onValueChange={v => setForm(f => ({ ...f, estado: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cond. de Pagamento <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="Ex: 30/60/90, 28 DDL, À vista..."
                  value={form.condicaoPagamento}
                  onChange={e => setForm(f => ({ ...f, condicaoPagamento: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Volume Mensal (kg) <span className="text-destructive">*</span></Label>
                <Input type="number" value={form.volumeMensal || ''} onChange={e => setForm(f => ({ ...f, volumeMensal: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status <span className="text-destructive">*</span></Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as Cliente['status'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="em_risco">Em risco</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Análise de Crédito <span className="text-destructive">*</span></Label>
                <Select value={form.analiseCredito} onValueChange={v => setForm(f => ({ ...f, analiseCredito: v as Cliente['analiseCredito'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sim">Aprovada</SelectItem>
                    <SelectItem value="nao">Não solicitada</SelectItem>
                    <SelectItem value="em_andamento">Em andamento</SelectItem>
                    <SelectItem value="informacoes_solicitadas">Informações solicitadas</SelectItem>
                    <SelectItem value="reprovada">Reprovada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Contato <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.ultimoContato} onChange={e => setForm(f => ({ ...f, ultimoContato: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Pedido <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.ultimoPedido} onChange={e => setForm(f => ({ ...f, ultimoPedido: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Recebe em bag <span className="text-destructive">*</span></Label>
                <Select value={form.recebeBag ? 'sim' : 'nao'} onValueChange={v => setForm(f => ({ ...f, recebeBag: v === 'sim' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nao">Não</SelectItem>
                    <SelectItem value="sim">Sim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Recebe sacaria lisa <span className="text-destructive">*</span></Label>
                <Select value={form.recebeSacariaLisa ? 'sim' : 'nao'} onValueChange={v => setForm(f => ({ ...f, recebeSacariaLisa: v === 'sim' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nao">Não</SelectItem>
                    <SelectItem value="sim">Sim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data da última visita <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.dataUltimaVisita} onChange={e => setForm(f => ({ ...f, dataUltimaVisita: e.target.value }))} />
              </div>
              {isAdmin && (
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs">Responsável</Label>
                  <Select value={form.responsavelId} onValueChange={v => setForm(f => ({ ...f, responsavelId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecionar vendedor" /></SelectTrigger>
                    <SelectContent>
                      {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor').map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs">Materiais Comprados <span className="text-destructive">*</span></Label>
                <div className="flex flex-wrap gap-2">
                  {MATERIAIS.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMaterial(m)}
                      className={cn(
                        "text-xs px-3 py-1.5 rounded-full border transition-all",
                        form.materiais.includes(m)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Observações <span className="text-destructive">*</span></Label>
                <Textarea rows={3} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>
            </div>
          </ScrollArea>
          {erro && (
            <div className="flex items-start gap-2 mt-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}
          <DialogFooter className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground order-2 sm:order-1">
              {camposFaltando.length > 0
                ? <>Faltam <span className="font-semibold text-foreground">{camposFaltando.length}</span> {camposFaltando.length === 1 ? 'campo' : 'campos'} obrigatórios.</>
                : <span className="text-chart-3">Todos os campos preenchidos.</span>}
            </p>
            <div className="flex gap-2 order-1 sm:order-2 sm:ml-auto">
              <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={!podeSalvar}>
                {isEditing ? 'Salvar' : 'Cadastrar Cliente'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}