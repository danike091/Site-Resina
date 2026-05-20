import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Target, TrendingUp, Package, Users, Eye,
  FileText, Star, Edit, Trophy, AlertTriangle, Clock, Building2, ChevronRight
} from 'lucide-react';
import { Meta, MetaEscritorio } from '@/types';
import { useNavigate } from 'react-router-dom';

const now = new Date();
const MONTH = now.getMonth() + 1;
const YEAR = now.getFullYear();

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}
function pct(atual: number, meta: number) {
  if (!meta) return 0;
  return Math.round((atual / meta) * 100);
}

interface MetricCardProps {
  label: string;
  atual: number;
  meta: number;
  icon: React.ReactNode;
  format?: 'currency' | 'kg' | 'number';
  color?: string;
}

function MetricCard({ label, atual, meta, icon, format = 'number', color = 'bg-primary' }: MetricCardProps) {
  const p = pct(atual, meta);
  const falta = Math.max(0, meta - atual);
  const fmt = (v: number) => format === 'currency' ? formatCurrency(v) : format === 'kg' ? formatKg(v) : v.toLocaleString('pt-BR');
  // barra sempre clamped em 100, mas badge e texto mostram % real
  const progressValue = Math.min(100, p);

  return (
    <Card className="overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className={`p-2 rounded-lg ${color}/10`}>
            <div className={`${color.replace('bg-', 'text-')}`}>{icon}</div>
          </div>
          <Badge
            variant={p >= 100 ? 'default' : p >= 70 ? 'secondary' : 'outline'}
            className={`text-xs ${p > 100 ? 'bg-green-600 text-white hover:bg-green-600' : ''}`}
          >
            {p}%
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground mb-1">{label}</p>
        <p className="text-2xl font-bold text-foreground">{fmt(atual)}</p>
        <p className="text-xs text-muted-foreground mt-0.5">Meta: {fmt(meta)}</p>
        <Progress value={progressValue} className="mt-3 h-1.5" />
        {falta > 0 && (
          <p className="text-xs text-muted-foreground mt-1.5">Falta: <span className="font-medium text-foreground">{fmt(falta)}</span></p>
        )}
        {p === 100 && (
          <p className="text-xs text-primary font-medium mt-1.5 flex items-center gap-1">
            <Star className="w-3 h-3" /> Meta atingida!
          </p>
        )}
        {p > 100 && (
          <p className="text-xs font-medium mt-1.5 flex items-center gap-1 text-green-600">
            <Trophy className="w-3 h-3" /> Meta superada em {p - 100}%!
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default function Metas() {
  const { currentUser, data, updateMeta, updateMetaEscritorio, getTotalVendidoReais, getTotalVendidoKg } = useApp();
  const navigate = useNavigate();
  const [editMetaOpen, setEditMetaOpen] = useState(false);
  const [editEscritorioOpen, setEditEscritorioOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [formMeta, setFormMeta] = useState<Partial<Meta>>({});
  const [formEscritorio, setFormEscritorio] = useState<Partial<MetaEscritorio>>({});

  const isAdmin = currentUser?.role === 'gestor';
  const userId = currentUser?.id || '';

  // Cliente novo = cliente cadastrado neste mês, pelo vendedor,
  // sem nenhum pedido registrado ANTES deste mês (pedido inaugural não desqualifica).
  // clienteNovo=false no lead = cliente antigo migrado para o sistema → não conta.
  function clientesNovos(responsavelId: string | null, mes: number, ano: number): number {
    const inicioMes = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const fimMes = mes === 12
      ? `${ano + 1}-01-01`
      : `${ano}-${String(mes + 1).padStart(2, '0')}-01`;

    // Clientes cadastrados neste mês pelo vendedor
    const clientesDoMes = data.clientes.filter(c => {
      const dataCriacao = c.criadoEm?.split('T')[0] || '';
      const dentroDoMes = dataCriacao >= inicioMes && dataCriacao < fimMes;
      if (!dentroDoMes) return false;
      if (responsavelId !== null && c.responsavelId !== responsavelId) return false;
      return true;
    });

    return clientesDoMes.filter(c => {
      const empresa = c.empresa?.toLowerCase().trim();

      // Exclui se possui pedido registrado ANTES do início deste mês
      // (pedidos feitos no próprio mês do cadastro são permitidos — são o pedido inaugural)
      const temPedidoAnterior = data.vendas.some(v => {
        const dataVenda = v.dataEmissao?.split('T')[0] || '';
        const ehMesmaEmpresa =
          (c.id && v.clienteId === c.id) ||
          (empresa && v.clienteNome?.toLowerCase().trim() === empresa);
        return ehMesmaEmpresa && dataVenda < inicioMes;
      });
      if (temPedidoAnterior) return false;

      // Exclui se existe lead com clienteNovo=false (cliente antigo migrado)
      const lead = data.leads.find(l => l.empresa?.toLowerCase().trim() === empresa);
      if (lead && lead.clienteNovo === false) return false;

      return true;
    }).length;
  }

  const myMeta = data.metas.find(m => m.userId === userId && m.month === MONTH && m.year === YEAR);
  const myVendasReais = getTotalVendidoReais(userId, MONTH, YEAR);
  const myVendasKg = getTotalVendidoKg(userId, MONTH, YEAR);
  const myLeads = data.leads.filter(l => {
    if (l.responsavelId !== userId) return false;
    if (!l.qualificado) return false;
    if (!l.atualizadoEm) return false;
    const p = l.atualizadoEm.split('T')[0].split('-').map(Number);
    return p[1] === MONTH && p[0] === YEAR;
  }).length;
  const myClientes = clientesNovos(userId, MONTH, YEAR);
  const myVisitas = data.visitas.filter(v => v.responsavelId === userId && v.realizada && v.data?.split('-')[1] && Number(v.data.split('-')[1]) === MONTH && Number(v.data.split('-')[0]) === YEAR).length;
  const myCotacoes = data.leads.filter(l => l.responsavelId === userId && l.status === 'cotacao_enviada').length;

  // Escritório
  const metaEsc = data.metaEscritorio.find(m => m.month === MONTH && m.year === YEAR);
  const totalReais = data.vendas.filter(v => {
    const d = new Date(v.dataEmissao);
    return d.getMonth() + 1 === MONTH && d.getFullYear() === YEAR;
  }).reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas.filter(v => {
    const d = new Date(v.dataEmissao);
    return d.getMonth() + 1 === MONTH && d.getFullYear() === YEAR;
  }).reduce((s, v) => s + v.totalKg, 0);

  // Ranking — inclui gestores que também vendem
  const vendedores = data.users;
  const ranking = vendedores.map(v => ({
    user: v,
    reais: getTotalVendidoReais(v.id, MONTH, YEAR),
    kg: getTotalVendidoKg(v.id, MONTH, YEAR),
    meta: data.metas.find(m => m.userId === v.id && m.month === MONTH && m.year === YEAR),
  })).sort((a, b) => b.reais - a.reais);

  const openEditMeta = (uid: string) => {
    setSelectedUserId(uid);
    const m = data.metas.find(x => x.userId === uid && x.month === MONTH && x.year === YEAR);
    setFormMeta(m || { userId: uid, month: MONTH, year: YEAR, metaReais: 0, metaKg: 0, metaClientes: 1, metaLeads: 5, metaVisitas: 3, metaCotacoes: 8 });
    setEditMetaOpen(true);
  };

  const openEditEscritorio = () => {
    setFormEscritorio(metaEsc || { month: MONTH, year: YEAR, metaReais: 0, metaKg: 0, metaClientes: 4, metaLeads: 20, metaVisitas: 12 });
    setEditEscritorioOpen(true);
  };

  const saveMeta = () => {
    updateMeta(formMeta as Meta);
    setEditMetaOpen(false);
  };

  const saveEscritorio = () => {
    updateMetaEscritorio(formEscritorio as MetaEscritorio);
    setEditEscritorioOpen(false);
  };

  const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

  // Follow ups atrasados do usuário atual
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const userLeads = data.leads.filter(l =>
    currentUser?.role === 'gestor' ? true : l.responsavelId === currentUser?.id
  );
  const followupsAtrasados = userLeads
    .filter(l => {
      if (!l.dataRetorno) return false;
      const d = new Date(l.dataRetorno + 'T00:00:00');
      return d <= hoje;
    })
    .map(l => {
      const d = new Date(l.dataRetorno + 'T00:00:00');
      const diffMs = hoje.getTime() - d.getTime();
      const diasAtraso = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const responsavel = data.users.find(u => u.id === l.responsavelId);
      return { ...l, diasAtraso, responsavelNome: responsavel?.name ?? '—' };
    })
    .sort((a, b) => b.diasAtraso - a.diasAtraso);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Metas</h1>
          <p className="text-muted-foreground text-sm mt-0.5">{monthNames[MONTH - 1]} de {YEAR}</p>
        </div>
        {isAdmin && (
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={openEditEscritorio}>
              <Edit className="w-4 h-4 mr-1.5" /> Meta do Escritório
            </Button>
          </div>
        )}
      </div>

      {/* Follow ups atrasados */}
      {followupsAtrasados.length > 0 && (
        <section>
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-destructive" />
              Follow-ups Atrasados
              <Badge variant="destructive" className="text-xs px-1.5 py-0">{followupsAtrasados.length}</Badge>
            </h2>
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground h-6 px-2" onClick={() => navigate('/leads')}>
              Ver leads <ChevronRight className="w-3 h-3 ml-0.5" />
            </Button>
          </div>
          <Card className="border-destructive/20">
            <CardContent className="p-0">
              <div className="overflow-y-auto max-h-44" style={{ scrollbarWidth: 'thin' }}>
                <div className="divide-y divide-border">
                  {followupsAtrasados.map(lead => (
                    <div
                      key={lead.id}
                      className="flex items-center gap-3 px-3 py-2 hover:bg-muted/40 transition-colors cursor-pointer"
                      onClick={() => navigate('/leads')}
                    >
                      <Building2 className="w-3.5 h-3.5 text-destructive shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-foreground truncate">{lead.empresa}</p>
                        {lead.proximaAcao && (
                          <p className="text-xs text-muted-foreground truncate">{lead.proximaAcao}</p>
                        )}
                        {currentUser?.role === 'gestor' && (
                          <p className="text-xs text-muted-foreground truncate">{lead.responsavelNome}</p>
                        )}
                      </div>
                      <div className="shrink-0 flex items-center gap-1">
                        <Clock className="w-3 h-3 text-destructive" />
                        <span className="text-xs font-medium text-destructive whitespace-nowrap">
                          {lead.diasAtraso === 0 ? 'Hoje' : `${lead.diasAtraso}d`}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </section>
      )}

      {/* Minhas metas */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" /> Minhas Metas
          </h2>
          {isAdmin && (
            <Button variant="outline" size="sm" onClick={() => openEditMeta(userId)}>
              <Edit className="w-4 h-4 mr-1.5" /> Editar Metas
            </Button>
          )}
        </div>
        {myMeta ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            <MetricCard label="Faturamento" atual={myVendasReais} meta={myMeta.metaReais} icon={<TrendingUp className="w-4 h-4" />} format="currency" color="bg-primary" />
            <MetricCard label="Volume (KG)" atual={myVendasKg} meta={myMeta.metaKg} icon={<Package className="w-4 h-4" />} format="kg" color="bg-chart-2" />
            <MetricCard label="Novos Leads Qualificados" atual={myLeads} meta={myMeta.metaLeads} icon={<Users className="w-4 h-4" />} color="bg-chart-3" />
            <MetricCard label="Novos Clientes" atual={myClientes} meta={myMeta.metaClientes} icon={<Star className="w-4 h-4" />} color="bg-chart-4" />
            <MetricCard label="Visitas" atual={myVisitas} meta={myMeta.metaVisitas} icon={<Eye className="w-4 h-4" />} color="bg-primary" />
            <MetricCard label="Cotações" atual={myCotacoes} meta={myMeta.metaCotacoes} icon={<FileText className="w-4 h-4" />} color="bg-chart-2" />
          </div>
        ) : (
          <Card>
            <CardContent className="p-8 text-center">
              <Target className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-muted-foreground">Nenhuma meta definida para este mês.</p>
              {isAdmin && (
                <Button size="sm" className="mt-4" onClick={() => openEditMeta(userId)}>Definir Metas</Button>
              )}
            </CardContent>
          </Card>
        )}
      </section>

      {/* Meta do Escritório */}
      {isAdmin && metaEsc && (
        <section>
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-primary" /> Meta do Escritório
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            <MetricCard label="Faturamento Total" atual={totalReais} meta={metaEsc.metaReais} icon={<TrendingUp className="w-4 h-4" />} format="currency" color="bg-primary" />
            <MetricCard label="Volume Total (KG)" atual={totalKg} meta={metaEsc.metaKg} icon={<Package className="w-4 h-4" />} format="kg" color="bg-chart-2" />
            <MetricCard label="Novos Clientes" atual={clientesNovos(null, MONTH, YEAR)} meta={metaEsc.metaClientes} icon={<Users className="w-4 h-4" />} color="bg-chart-3" />
            <MetricCard label="Novos Leads Qualificados" atual={data.leads.filter(l => {
              if (!l.qualificado) return false;
              if (!l.atualizadoEm) return false;
              const p = l.atualizadoEm.split('T')[0].split('-').map(Number);
              return p[1] === MONTH && p[0] === YEAR;
            }).length} meta={metaEsc.metaLeads} icon={<Star className="w-4 h-4" />} color="bg-chart-4" />
            <MetricCard label="Visitas Realizadas" atual={data.visitas.filter(v => v.realizada && v.data?.split('-')[1] && Number(v.data.split('-')[1]) === MONTH && Number(v.data.split('-')[0]) === YEAR).length} meta={metaEsc.metaVisitas} icon={<Eye className="w-4 h-4" />} color="bg-chart-5" />
          </div>
        </section>
      )}

      {/* Ranking de Vendedores */}
      <section>
        <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
          <Trophy className="w-4 h-4 text-primary" /> Ranking de Vendedores
        </h2>
        <Card>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {ranking.map((item, idx) => {
                const p = item.meta ? pct(item.reais, item.meta.metaReais) : 0;
                return (
                  <div key={item.user.id} className="flex items-center gap-4 p-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                      idx === 0 ? 'bg-yellow-400/20 text-yellow-600' :
                      idx === 1 ? 'bg-muted text-muted-foreground' :
                      'bg-muted text-muted-foreground'
                    }`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm text-foreground">{item.user.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <Progress value={Math.min(100, p)} className="flex-1 h-1.5" />
                        <span className={`text-xs shrink-0 ${p > 100 ? 'text-green-600 font-semibold' : 'text-muted-foreground'}`}>{p}%</span>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-foreground">{formatCurrency(item.reais)}</p>
                      <p className="text-xs text-muted-foreground">{formatKg(item.kg)}</p>
                    </div>
                    {isAdmin && (
                      <Button variant="ghost" size="icon" className="w-7 h-7 shrink-0" onClick={() => openEditMeta(item.user.id)}>
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                );
              })}
              {ranking.length === 0 && (
                <div className="p-8 text-center text-muted-foreground text-sm">Nenhum vendedor cadastrado</div>
              )}
            </div>
          </CardContent>
        </Card>
      </section>

      {/* Edit Meta Dialog */}
      <Dialog open={editMetaOpen} onOpenChange={setEditMetaOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Definir Metas — {monthNames[MONTH - 1]}</DialogTitle>
          </DialogHeader>
          {isAdmin && (
            <div className="space-y-2 mb-4">
              <Label>Vendedor</Label>
              <Select value={selectedUserId} onValueChange={uid => {
                setSelectedUserId(uid);
                const m = data.metas.find(x => x.userId === uid && x.month === MONTH && x.year === YEAR);
                setFormMeta(m || { userId: uid, month: MONTH, year: YEAR });
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecionar vendedor" />
                </SelectTrigger>
                <SelectContent>
                  {data.users.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'metaReais', label: 'Meta R$' },
              { key: 'metaKg', label: 'Meta KG' },
              { key: 'metaClientes', label: 'Meta Clientes' },
              { key: 'metaLeads', label: 'Meta Leads' },
              { key: 'metaVisitas', label: 'Meta Visitas' },
              { key: 'metaCotacoes', label: 'Meta Cotações' },
            ].map(f => (
              <div key={f.key} className="space-y-1">
                <Label className="text-xs">{f.label}</Label>
                <Input
                  type="number"
                  value={(formMeta as Record<string, number>)[f.key] || ''}
                  onChange={e => setFormMeta(p => ({ ...p, [f.key]: Number(e.target.value) }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMetaOpen(false)}>Cancelar</Button>
            <Button onClick={saveMeta}>Salvar Metas</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Meta Escritório Dialog */}
      <Dialog open={editEscritorioOpen} onOpenChange={setEditEscritorioOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Meta do Escritório — {monthNames[MONTH - 1]}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4">
            {[
              { key: 'metaReais', label: 'Meta Total R$' },
              { key: 'metaKg', label: 'Meta Total KG' },
              { key: 'metaClientes', label: 'Meta Novos Clientes' },
              { key: 'metaLeads', label: 'Meta Total Leads' },
              { key: 'metaVisitas', label: 'Meta Total Visitas' },
            ].map(f => (
              <div key={f.key} className="space-y-1">
                <Label className="text-xs">{f.label}</Label>
                <Input
                  type="number"
                  value={(formEscritorio as Record<string, number>)[f.key] || ''}
                  onChange={e => setFormEscritorio(p => ({ ...p, [f.key]: Number(e.target.value) }))}
                />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditEscritorioOpen(false)}>Cancelar</Button>
            <Button onClick={saveEscritorio}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
