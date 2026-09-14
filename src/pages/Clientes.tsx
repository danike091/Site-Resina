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
  Plus, Search, Phone, Mail,
  Building2, Edit, CheckCircle, AlertCircle, Clock, AlertTriangle
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO'];
const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

const emptyCliente: Omit<Cliente, 'id' | 'criadoEm'> = {
  empresa: '', comprador: '', telefone: '', email: '', cnpj: '', cidade: '', estado: 'SP',
  materiais: [], condicaoPagamento: '30 DDL', volumeMensal: 0, ultimoPedido: '',
  ultimoContato: '', status: 'ativo', analiseCredito: 'sim', observacoes: '', responsavelId: '',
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
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<Omit<Cliente, 'id' | 'criadoEm'>>(emptyCliente);

  const isAdmin = currentUser?.role === 'gestor';

  const myClientes = data.clientes.filter(c =>
    isAdmin ? true : c.responsavelId === currentUser?.id
  ).filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !search || c.empresa.toLowerCase().includes(q) || c.comprador.toLowerCase().includes(q) || c.cidade.toLowerCase().includes(q);
    const matchEstado = !filterEstado || c.estado === filterEstado;
    const matchMaterial = !filterMaterial || c.materiais.includes(filterMaterial as Material);
    const matchStatus = !filterStatus || c.status === filterStatus;
    return matchSearch && matchEstado && matchMaterial && matchStatus;
  });

  const openNew = () => {
    setForm({ ...emptyCliente, responsavelId: currentUser?.id || '' });
    setIsEditing(false);
    setFormOpen(true);
  };

  const openEdit = (c: Cliente) => {
    setForm({ ...c });
    setSelectedId(c.id);
    setIsEditing(true);
    setFormOpen(true);
  };

  // Detecta duplicados: busca parcial em leads e clientes existentes
  function detectarDuplicado(nomeEmpresa: string, ignorarClienteId?: string): { tipo: 'lead' | 'cliente'; empresa: string; responsavel: string } | null {
    if (!nomeEmpresa.trim() || nomeEmpresa.trim().length < 3) return null;
    const q = nomeEmpresa.toLowerCase().trim();

    // Verifica clientes existentes
    const clienteDup = data.clientes.find(c => {
      if (ignorarClienteId && c.id === ignorarClienteId) return false;
      return c.empresa?.toLowerCase().includes(q) || q.includes(c.empresa?.toLowerCase().trim());
    });
    if (clienteDup) {
      const responsavel = data.users.find(u => u.id === clienteDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'cliente', empresa: clienteDup.empresa, responsavel };
    }

    // Verifica leads existentes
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

  const handleSave = () => {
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Meus Clientes</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{myClientes.length} clientes encontrados</p>
        </div>
        <Button onClick={openNew}>
          <Plus className="w-4 h-4 mr-1.5" /> Novo Cliente
        </Button>
      </div>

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
          <SelectTrigger className="w-28">
            <SelectValue placeholder="Estado" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMaterial} onValueChange={v => setFilterMaterial(v === 'all' ? '' : v as Material)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Material" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {MATERIAIS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus || 'all'} onValueChange={v => setFilterStatus(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
            <SelectItem value="em_risco">Em risco</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40">
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Empresa</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Comprador</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Contato</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Cidade/UF</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Materiais</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Vol./mês</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Último pedido</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Status</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {myClientes.map(c => {
                const si = statusInfo[c.status];
                return (
                  <tr key={c.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-foreground">{c.empresa}</p>
                      <p className="text-xs text-muted-foreground">{c.condicaoPagamento}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.comprador}</td>
                    <td className="px-4 py-3">
                      <div className="space-y-0.5">
                        <p className="text-xs flex items-center gap-1"><Phone className="w-3 h-3" />{c.telefone}</p>
                        <p className="text-xs flex items-center gap-1 truncate max-w-36"><Mail className="w-3 h-3" />{c.email}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{c.cidade}/{c.estado}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        {c.materiais.slice(0, 2).map(m => (
                          <span key={m} className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{m}</span>
                        ))}
                        {c.materiais.length > 2 && <span className="text-xs text-muted-foreground">+{c.materiais.length - 2}</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-medium text-foreground">{c.volumeMensal.toLocaleString()} kg</td>
                    <td className="px-4 py-3 text-muted-foreground">{c.ultimoPedido || '—'}</td>
                    <td className="px-4 py-3">
                      <span className={cn("inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full font-medium", si.className)}>
                        {si.icon}{si.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEdit(c)}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {myClientes.length === 0 && (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-muted-foreground">
                  <Building2 className="w-8 h-8 mx-auto mb-2 opacity-40" />
                  Nenhum cliente encontrado
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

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
                <Label className="text-xs">Comprador</Label>
                <Input value={form.comprador} onChange={e => setForm(f => ({ ...f, comprador: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Telefone</Label>
                <Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">CNPJ</Label>
                <Input
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cidade</Label>
                <Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estado</Label>
                <Select value={form.estado} onValueChange={v => setForm(f => ({ ...f, estado: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cond. de Pagamento</Label>
                <Input
                  placeholder="Ex: 30/60/90, 28 DDL, À vista..."
                  value={form.condicaoPagamento}
                  onChange={e => setForm(f => ({ ...f, condicaoPagamento: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Volume Mensal (kg)</Label>
                <Input type="number" value={form.volumeMensal || ''} onChange={e => setForm(f => ({ ...f, volumeMensal: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status</Label>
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
                <Label className="text-xs">Análise de Crédito</Label>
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
                <Label className="text-xs">Último Contato</Label>
                <Input type="date" value={form.ultimoContato} onChange={e => setForm(f => ({ ...f, ultimoContato: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Pedido</Label>
                <Input type="date" value={form.ultimoPedido} onChange={e => setForm(f => ({ ...f, ultimoPedido: e.target.value }))} />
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
                <Label className="text-xs">Materiais Comprados</Label>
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
                <Label className="text-xs">Observações</Label>
                <Textarea rows={3} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!isEditing && !!duplicadoCliente}>
              {isEditing ? 'Salvar' : 'Cadastrar Cliente'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
