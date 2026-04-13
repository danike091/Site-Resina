import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Ligacao } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Phone, Plus, Calendar, TrendingUp, Filter, Clock, CheckCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

const today = new Date().toISOString().split('T')[0];

export default function Ligacoes() {
  const { currentUser, data, addLigacao } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [filterDate, setFilterDate] = useState(today);
  const [filterVendedor, setFilterVendedor] = useState('');
  const [form, setForm] = useState({
    vendedorId: currentUser?.id || '',
    data: today,
    clienteContato: '',
    resultado: '',
    proximaAcao: '',
  });

  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'gestor';

  const ligacoes = data.ligacoes.filter(l => {
    const matchVend = isAdmin ? (filterVendedor ? l.vendedorId === filterVendedor : true) : l.vendedorId === currentUser?.id;
    const matchDate = !filterDate || l.data === filterDate;
    return matchVend && matchDate;
  });

  // Stats
  const myLigacoesHoje = data.ligacoes.filter(l => l.vendedorId === currentUser?.id && l.data === today).length;
  const myLigacoesSemana = data.ligacoes.filter(l => {
    if (l.vendedorId !== currentUser?.id) return false;
    const d = new Date(l.data);
    const now = new Date();
    const weekAgo = new Date(now.setDate(now.getDate() - 7));
    return d >= weekAgo;
  }).length;

  const handleSave = () => {
    addLigacao({ ...form, vendedorId: isAdmin ? form.vendedorId : (currentUser?.id || '') });
    setFormOpen(false);
    setForm({ vendedorId: currentUser?.id || '', data: today, clienteContato: '', resultado: '', proximaAcao: '' });
  };

  const getVendedorName = (id: string) => data.users.find(u => u.id === id)?.name.split(' ')[0] || id;

  // Agrupar por vendedor para relatório
  const vendedorLigacoes = data.users.filter(u => u.role === 'vendedor').map(v => ({
    user: v,
    hoje: data.ligacoes.filter(l => l.vendedorId === v.id && l.data === today).length,
    total: data.ligacoes.filter(l => l.vendedorId === v.id).length,
    meta: data.metas.find(m => m.userId === v.id && m.month === new Date().getMonth() + 1 && m.year === new Date().getFullYear())?.metaLigacoes || 0,
  }));

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Ligações & Follow-up</h1>
          <p className="text-muted-foreground text-sm mt-0.5">Registro diário de atividades</p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus className="w-4 h-4 mr-1.5" /> Registrar Ligação
        </Button>
      </div>

      {/* Stats pessoais */}
      {!isAdmin && (
        <div className="grid grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-primary/10">
                <Phone className="w-4 h-4 text-primary" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{myLigacoesHoje}</p>
                <p className="text-xs text-muted-foreground">Hoje</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Calendar className="w-4 h-4 text-chart-2" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{myLigacoesSemana}</p>
                <p className="text-xs text-muted-foreground">Esta semana</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-chart-3/10">
                <TrendingUp className="w-4 h-4 text-chart-3" />
              </div>
              <div>
                <p className="text-xl font-bold text-foreground">{data.ligacoes.filter(l => l.vendedorId === currentUser?.id).length}</p>
                <p className="text-xs text-muted-foreground">Total</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Admin: visão por vendedor */}
      {isAdmin && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {vendedorLigacoes.map(vl => (
            <Card key={vl.user.id}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                      <span className="text-primary-foreground font-bold text-xs">{vl.user.name.charAt(0)}</span>
                    </div>
                    <p className="font-medium text-foreground text-sm">{vl.user.name.split(' ')[0]}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">{vl.hoje}</p>
                    <p className="text-xs text-muted-foreground">ligações hoje</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Meta diária: <span className="font-medium text-foreground">{vl.meta}</span></span>
                  <span>Total: <span className="font-medium text-foreground">{vl.total}</span></span>
                </div>
                <div className="mt-2 h-1.5 bg-muted rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full"
                    style={{ width: `${vl.meta ? Math.min(100, (vl.hoje / vl.meta) * 100) : 0}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <Input
            type="date"
            value={filterDate}
            onChange={e => setFilterDate(e.target.value)}
            className="w-40"
          />
        </div>
        {isAdmin && (
          <Select value={filterVendedor || 'all'} onValueChange={v => setFilterVendedor(v === 'all' ? '' : v)}>
            <SelectTrigger className="w-44">
              <Filter className="w-3.5 h-3.5 mr-1" />
              <SelectValue placeholder="Todos vendedores" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos</SelectItem>
              {data.users.filter(u => u.role === 'vendedor').map(u => (
                <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* List */}
      <div className="space-y-2">
        {ligacoes.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <Phone className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-40" />
              <p className="text-muted-foreground">Nenhuma ligação registrada para esta data.</p>
            </CardContent>
          </Card>
        ) : (
          ligacoes.map(l => (
            <Card key={l.id}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <div className="p-2 rounded-lg bg-primary/10 shrink-0 mt-0.5">
                      <Phone className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-foreground text-sm">{l.clienteContato}</p>
                      <p className="text-sm text-muted-foreground mt-0.5">{l.resultado}</p>
                      {l.proximaAcao && (
                        <div className="flex items-center gap-1.5 mt-2">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                          <p className="text-xs text-muted-foreground">Próxima ação: <span className="text-foreground font-medium">{l.proximaAcao}</span></p>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-muted-foreground">{l.data}</p>
                    {isAdmin && <p className="text-xs font-medium text-foreground mt-0.5">{getVendedorName(l.vendedorId)}</p>}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Registrar Ligação</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <Input type="date" value={form.data} onChange={e => setForm(f => ({ ...f, data: e.target.value }))} />
            </div>
            {isAdmin && (
              <div className="space-y-1">
                <Label className="text-xs">Vendedor</Label>
                <Select value={form.vendedorId} onValueChange={v => setForm(f => ({ ...f, vendedorId: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {data.users.filter(u => u.role === 'vendedor').map(u => (
                      <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1">
              <Label className="text-xs">Contato / Empresa</Label>
              <Input
                placeholder="Ex: João Silva - Embalagens SP"
                value={form.clienteContato}
                onChange={e => setForm(f => ({ ...f, clienteContato: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Resultado da Ligação</Label>
              <Textarea
                rows={3}
                placeholder="O que foi discutido, decisões tomadas..."
                value={form.resultado}
                onChange={e => setForm(f => ({ ...f, resultado: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Próxima Ação</Label>
              <Input
                placeholder="Ex: Enviar cotação amanhã"
                value={form.proximaAcao}
                onChange={e => setForm(f => ({ ...f, proximaAcao: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave} disabled={!form.clienteContato || !form.resultado}>Registrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
