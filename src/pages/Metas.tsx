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
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { RadialBarChart, RadialBar, PolarAngleAxis } from 'recharts';
import {
  Target, TrendingUp, Package, Users, Eye,
  FileText, Star, Edit, Trophy
} from 'lucide-react';
import { Meta, MetaEscritorio } from '@/types';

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
  const [editMetaOpen, setEditMetaOpen] = useState(false);
  const [editEscritorioOpen, setEditEscritorioOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [formMeta, setFormMeta] = useState<Partial<Meta>>({});
  const [formEscritorio, setFormEscritorio] = useState<Partial<MetaEscritorio>>({});

  const isAdmin = currentUser?.role === 'gestor';
  const isRepExterno = currentUser?.role === 'representante_externo';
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
  const myCotacoes = data.leads.filter(l => l.responsavelId === userId && l.status === 'informacoes_registradas').length;

  // Escritório
  const metaEsc = data.metaEscritorio.find(m => m.month === MONTH && m.year === YEAR);
  function isDoMes(dataStr: string, mes: number, ano: number): boolean {
    if (!dataStr) return false;
    const p = dataStr.split('T')[0].split('-');
    return parseInt(p[1]) === mes && parseInt(p[0]) === ano;
  }
  const totalReais = data.vendas
    .filter(v => isDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas
    .filter(v => isDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.totalKg, 0);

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

      {/* Meta do Escritório — gráfico moderno */}
      {!isRepExterno && metaEsc && (() => {
        const clientesTotal = clientesNovos(null, MONTH, YEAR);
        const leadsTotal = data.leads.filter(l => {
          if (!l.qualificado) return false;
          if (!l.atualizadoEm) return false;
          const p = l.atualizadoEm.split('T')[0].split('-').map(Number);
          return p[1] === MONTH && p[0] === YEAR;
        }).length;
        const visitasTotal = data.visitas.filter(v => v.realizada && v.data?.split('-')[1] && Number(v.data.split('-')[1]) === MONTH && Number(v.data.split('-')[0]) === YEAR).length;

        const escMetricas = [
          { key: 'reais', label: 'Faturamento', atual: totalReais, meta: metaEsc.metaReais, fmt: (v: number) => formatCurrency(v), color: 'var(--chart-1)', icon: TrendingUp },
          { key: 'kg', label: 'Volume (KG)', atual: totalKg, meta: metaEsc.metaKg, fmt: (v: number) => formatKg(v), color: 'var(--chart-2)', icon: Package },
          { key: 'clientes', label: 'Novos Clientes', atual: clientesTotal, meta: metaEsc.metaClientes, fmt: (v: number) => v.toLocaleString('pt-BR'), color: 'var(--chart-3)', icon: Users },
          { key: 'leads', label: 'Leads Qualificados', atual: leadsTotal, meta: metaEsc.metaLeads, fmt: (v: number) => v.toLocaleString('pt-BR'), color: 'var(--chart-4)', icon: Star },
          { key: 'visitas', label: 'Visitas', atual: visitasTotal, meta: metaEsc.metaVisitas, fmt: (v: number) => v.toLocaleString('pt-BR'), color: 'var(--chart-5)', icon: Eye },
        ];

        // Progresso geral médio (média das %, clamp 0-100) para o anel central
        const progressoGeral = Math.round(
          escMetricas.reduce((s, m) => s + Math.min(100, pct(m.atual, m.meta)), 0) / escMetricas.length
        );

        const chartData = escMetricas.map(m => ({
          name: m.label,
          value: Math.min(100, pct(m.atual, m.meta)),
          fill: m.color,
          real: m.atual,
          meta: m.meta,
        }));

        const chartConfig = {
          reais: { label: 'Faturamento' },
          kg: { label: 'Volume (KG)' },
          clientes: { label: 'Novos Clientes' },
          leads: { label: 'Leads Qualificados' },
          visitas: { label: 'Visitas' },
        } satisfies import('@/components/ui/chart').ChartConfig;

        return (
          <section>
            <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
              <Trophy className="w-4 h-4 text-primary" /> Meta do Escritório
            </h2>
            <Card className="border-border shadow-sm shadow-foreground/5">
              <CardContent className="p-6">
                <div className="grid grid-cols-1 lg:grid-cols-[300px_1fr] gap-6 items-center">
                  {/* Gráfico radial moderno */}
                  <div className="relative flex items-center justify-center">
                    <ChartContainer
                      config={chartConfig}
                      className="mx-auto aspect-square w-full max-w-[280px]"
                    >
                      <RadialBarChart
                        data={chartData}
                        startAngle={90}
                        endAngle={-270}
                        innerRadius="48%"
                        outerRadius="100%"
                        barSize={11}
                        stackOffset="silhouette"
                      >
                        <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
                        <RadialBar
                          dataKey="value"
                          cornerRadius={10}
                          background={{ fill: 'color-mix(in oklch, var(--foreground) 8%, transparent)' }}
                          isAnimationActive
                        />
                        <ChartTooltip
                          cursor={false}
                          content={
                            <ChartTooltipContent
                              indicator="dot"
                              formatter={(value, _name, item) => {
                                const d = item.payload as { name: string; real: number; meta: number };
                                return (
                                  <div className="flex w-full items-center justify-between gap-3">
                                    <span className="text-muted-foreground">{d.name}</span>
                                    <span className="font-medium text-foreground tabular-nums">
                                      {value}% da meta
                                    </span>
                                  </div>
                                );
                              }}
                              hideLabel
                            />
                          }
                        />
                      </RadialBarChart>
                    </ChartContainer>
                    {/* Centro do anel — progresso geral */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold text-foreground tabular-nums tracking-tight leading-none">{progressoGeral}%</span>
                      <span className="text-[11px] text-muted-foreground mt-1">progresso geral</span>
                    </div>
                  </div>

                  {/* Lista de métricas com barras */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
                    {escMetricas.map(m => {
                      const p = pct(m.atual, m.meta);
                      const falta = Math.max(0, m.meta - m.atual);
                      const Icon = m.icon;
                      return (
                        <div key={m.key} className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-md flex items-center justify-center" style={{ backgroundColor: `color-mix(in oklch, ${m.color} 14%, transparent)` }}>
                              <Icon className="w-3.5 h-3.5" style={{ color: m.color }} />
                            </div>
                            <span className="text-xs text-muted-foreground font-medium">{m.label}</span>
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="text-lg font-bold text-foreground tabular-nums">{m.fmt(m.atual)}</span>
                            <span className="text-xs text-muted-foreground">/ {m.fmt(m.meta)}</span>
                          </div>
                          <div className="relative h-2 rounded-full overflow-hidden bg-muted">
                            <div
                              className="absolute inset-y-0 left-0 rounded-full transition-all"
                              style={{ width: `${Math.min(100, p)}%`, backgroundColor: p > 100 ? 'var(--chart-3)' : m.color }}
                            />
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {p >= 100 ? (
                              <span className="text-emerald-600 font-medium flex items-center gap-1">
                                <Trophy className="w-3 h-3" /> Meta {p > 100 ? `superada em ${p - 100}%` : 'atingida!'}
                              </span>
                            ) : (
                              <>Faltam <span className="font-medium text-foreground">{m.fmt(falta)}</span> · {p}%</>
                            )}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>
        );
      })()}

      {/* Ranking de Vendedores */}
      {!isRepExterno && (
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
      )}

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
