import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { User } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from 'recharts';
import {
  Users, TrendingUp, Package, Plus, Edit, Trash2,
  BarChart3, Phone, Target, Trophy, UserPlus, ShieldCheck
} from 'lucide-react';

const now = new Date();
const MONTH = now.getMonth() + 1;
const YEAR = now.getFullYear();

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

const CHART_COLORS = ['var(--color-chart-1)', 'var(--color-chart-2)', 'var(--color-chart-3)', 'var(--color-chart-4)', 'var(--color-chart-5)'];

export default function Gestao() {
  const { currentUser, data, addUser, updateUser, deleteUser, getTotalVendidoReais, getTotalVendidoKg } = useApp();
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editUserId, setEditUserId] = useState('');
  const [userForm, setUserForm] = useState({ name: '', email: '', password: '', role: 'vendedor' as User['role'] });

  if (currentUser?.role !== 'admin' && currentUser?.role !== 'gestor') {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <ShieldCheck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Acesso restrito a gestores e administradores.</p>
        </div>
      </div>
    );
  }

  const vendedores = data.users.filter(u => u.role === 'vendedor');

  // Dados por vendedor
  const vendedorStats = vendedores.map(v => {
    const reais = getTotalVendidoReais(v.id, MONTH, YEAR);
    const kg = getTotalVendidoKg(v.id, MONTH, YEAR);
    const meta = data.metas.find(m => m.userId === v.id && m.month === MONTH && m.year === YEAR);
    const leads = data.leads.filter(l => l.responsavelId === v.id).length;
    const clientes = data.clientes.filter(c => c.responsavelId === v.id).length;
    const ligacoes = data.ligacoes.filter(l => l.vendedorId === v.id && l.data.startsWith(`${YEAR}-${String(MONTH).padStart(2, '0')}`)).length;
    const visitas = data.leads.filter(l => l.responsavelId === v.id && l.status === 'visita_marcada').length;
    const cotacoes = data.leads.filter(l => l.responsavelId === v.id && l.status === 'cotacao_enviada').length;
    const pct = meta ? Math.min(100, Math.round((reais / meta.metaReais) * 100)) : 0;
    return { user: v, reais, kg, meta, leads, clientes, ligacoes, visitas, cotacoes, pct };
  });

  // Gráfico: faturamento por vendedor
  const faturamentoData = vendedorStats.map(v => ({
    name: v.user.name.split(' ')[0],
    faturamento: v.reais,
    meta: v.meta?.metaReais || 0,
  }));

  // Gráfico: leads por etapa (funil)
  const etapaLabels: Record<string, string> = {
    novo_lead: 'Novo Lead', primeiro_contato: '1º Contato',
    qualificado: 'Qualificado', cotacao_enviada: 'Cotação',
    em_negociacao: 'Negociação', cliente_ativo: 'Cliente',
  };
  const leadsEtapa = Object.entries(etapaLabels).map(([status, label]) => ({
    name: label,
    value: data.leads.filter(l => l.status === status).length,
  })).filter(e => e.value > 0);

  // Top clientes
  const clienteVendas = data.clientes.map(c => ({
    nome: c.empresa,
    total: data.vendas.filter(v => v.clienteId === c.id).reduce((s, v) => s + v.valorTotal, 0),
  })).sort((a, b) => b.total - a.total).slice(0, 5);

  // Total escritório no mês
  const totalReais = data.vendas.filter(v => {
    const d = new Date(v.dataEmissao);
    return d.getMonth() + 1 === MONTH && d.getFullYear() === YEAR;
  }).reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas.filter(v => {
    const d = new Date(v.dataEmissao);
    return d.getMonth() + 1 === MONTH && d.getFullYear() === YEAR;
  }).reduce((s, v) => s + v.totalKg, 0);
  const metaEsc = data.metaEscritorio.find(m => m.month === MONTH && m.year === YEAR);

  const openNewUser = () => {
    setEditUserId('');
    setUserForm({ name: '', email: '', password: '', role: 'vendedor' });
    setUserFormOpen(true);
  };

  const openEditUser = (u: User) => {
    setEditUserId(u.id);
    setUserForm({ name: u.name, email: u.email, password: u.password, role: u.role });
    setUserFormOpen(true);
  };

  const saveUser = () => {
    if (editUserId) {
      updateUser(editUserId, userForm);
    } else {
      addUser(userForm);
    }
    setUserFormOpen(false);
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Gestão</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Visão completa do escritório</p>
      </div>

      <Tabs defaultValue="dashboard">
        <TabsList className="mb-4">
          <TabsTrigger value="dashboard"><BarChart3 className="w-4 h-4 mr-1.5" />Dashboard</TabsTrigger>
          <TabsTrigger value="equipe"><Users className="w-4 h-4 mr-1.5" />Equipe</TabsTrigger>
          <TabsTrigger value="usuarios"><ShieldCheck className="w-4 h-4 mr-1.5" />Usuários</TabsTrigger>
        </TabsList>

        {/* DASHBOARD */}
        <TabsContent value="dashboard" className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Fat. Escritório</p>
                <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totalReais)}</p>
                {metaEsc && <p className="text-xs text-muted-foreground mt-0.5">{Math.round((totalReais / metaEsc.metaReais) * 100)}% da meta</p>}
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total KG</p>
                <p className="text-xl font-bold text-foreground mt-1">{(totalKg / 1000).toFixed(1)}t</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Leads Ativos</p>
                <p className="text-xl font-bold text-foreground mt-1">{data.leads.filter(l => l.status !== 'perdido' && l.status !== 'cliente_ativo').length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Clientes</p>
                <p className="text-xl font-bold text-foreground mt-1">{data.clientes.filter(c => c.status === 'ativo').length}</p>
              </CardContent>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Faturamento vs Meta por Vendedor</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart data={faturamentoData} barSize={18}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                    <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                    <Tooltip formatter={(v: number) => formatCurrency(v)} />
                    <Bar dataKey="faturamento" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} name="Realizado" />
                    <Bar dataKey="meta" fill="var(--color-border)" radius={[4, 4, 0, 0]} name="Meta" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold">Funil de Leads</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={leadsEtapa} cx="50%" cy="50%" innerRadius={55} outerRadius={90} dataKey="value">
                      {leadsEtapa.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend iconSize={10} iconType="circle" />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Top Clientes */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-primary" /> Top 5 Clientes por Faturamento
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {clienteVendas.map((c, idx) => (
                <div key={c.nome} className="flex items-center gap-3">
                  <span className="text-xs font-bold text-muted-foreground w-5 shrink-0">{idx + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{c.nome}</p>
                    <div className="mt-1 bg-muted rounded-full h-1.5 overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full"
                        style={{ width: `${clienteVendas[0].total ? (c.total / clienteVendas[0].total) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                  <span className="text-sm font-bold text-foreground shrink-0">{formatCurrency(c.total)}</span>
                </div>
              ))}
              {clienteVendas.length === 0 && (
                <p className="text-muted-foreground text-sm text-center py-4">Nenhuma venda registrada</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* EQUIPE */}
        <TabsContent value="equipe" className="space-y-4">
          {vendedorStats.map(vs => (
            <Card key={vs.user.id}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <span className="text-primary-foreground font-bold">{vs.user.name.charAt(0)}</span>
                    </div>
                    <div>
                      <p className="font-semibold text-foreground">{vs.user.name}</p>
                      <p className="text-xs text-muted-foreground">{vs.user.email}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-foreground">{formatCurrency(vs.reais)}</p>
                    <p className="text-xs text-muted-foreground">{(vs.kg / 1000).toFixed(1)}t vendidos</p>
                  </div>
                </div>

                {vs.meta && (
                  <div className="mb-4">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-muted-foreground">Meta {formatCurrency(vs.meta.metaReais)}</span>
                      <span className="font-medium text-foreground">{vs.pct}%</span>
                    </div>
                    <Progress value={vs.pct} className="h-2" />
                  </div>
                )}

                <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
                  {[
                    { label: 'Leads', value: vs.leads, icon: <Users className="w-3.5 h-3.5" /> },
                    { label: 'Clientes', value: vs.clientes, icon: <UserPlus className="w-3.5 h-3.5" /> },
                    { label: 'Ligações', value: vs.ligacoes, icon: <Phone className="w-3.5 h-3.5" /> },
                    { label: 'Visitas', value: vs.visitas, icon: <Target className="w-3.5 h-3.5" /> },
                    { label: 'Cotações', value: vs.cotacoes, icon: <TrendingUp className="w-3.5 h-3.5" /> },
                    { label: 'KG', value: `${(vs.kg / 1000).toFixed(1)}t`, icon: <Package className="w-3.5 h-3.5" /> },
                  ].map(m => (
                    <div key={m.label} className="bg-muted rounded-lg p-2.5 text-center">
                      <div className="flex justify-center text-muted-foreground mb-1">{m.icon}</div>
                      <p className="text-sm font-bold text-foreground">{m.value}</p>
                      <p className="text-xs text-muted-foreground">{m.label}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
          {vendedorStats.length === 0 && (
            <Card>
              <CardContent className="p-8 text-center text-muted-foreground">
                <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
                Nenhum vendedor cadastrado
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* USUÁRIOS */}
        <TabsContent value="usuarios" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{data.users.length} usuários cadastrados</p>
            {currentUser?.role === 'admin' && (
              <Button size="sm" onClick={openNewUser}>
                <Plus className="w-4 h-4 mr-1.5" /> Novo Usuário
              </Button>
            )}
          </div>
          <div className="bg-card rounded-xl border border-border overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Nome</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Email</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Perfil</th>
                  {currentUser?.role === 'admin' && <th className="px-4 py-3"></th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.users.map(u => (
                  <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
                          <span className="text-primary-foreground font-bold text-xs">{u.name.charAt(0)}</span>
                        </div>
                        <span className="font-medium text-foreground">{u.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                        u.role === 'admin' ? 'bg-destructive/10 text-destructive' :
                        u.role === 'gestor' ? 'bg-primary/10 text-primary' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {u.role === 'admin' ? 'Administrador' : u.role === 'gestor' ? 'Gestor' : 'Vendedor'}
                      </span>
                    </td>
                    {currentUser?.role === 'admin' && (
                      <td className="px-4 py-3">
                        <div className="flex gap-1 justify-end">
                          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => openEditUser(u)}>
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          {u.id !== currentUser?.id && (
                            <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive" onClick={() => deleteUser(u.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TabsContent>
      </Tabs>

      {/* User Form Dialog */}
      <Dialog open={userFormOpen} onOpenChange={setUserFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editUserId ? 'Editar Usuário' : 'Novo Usuário'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Nome completo</Label>
              <Input value={userForm.name} onChange={e => setUserForm(f => ({ ...f, name: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Email</Label>
              <Input type="email" value={userForm.email} onChange={e => setUserForm(f => ({ ...f, email: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Senha</Label>
              <Input type="password" value={userForm.password} onChange={e => setUserForm(f => ({ ...f, password: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Perfil de Acesso</Label>
              <Select value={userForm.role} onValueChange={v => setUserForm(f => ({ ...f, role: v as User['role'] }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="vendedor">Vendedor</SelectItem>
                  <SelectItem value="gestor">Gestor</SelectItem>
                  <SelectItem value="admin">Administrador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setUserFormOpen(false)}>Cancelar</Button>
            <Button onClick={saveUser}>{editUserId ? 'Salvar' : 'Criar Usuário'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
