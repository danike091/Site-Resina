import { useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  X, TrendingUp, Package, Users, Eye, Trophy, Star, Building2,
  ShoppingCart, Crown
} from 'lucide-react';

const now = new Date();
const MONTH = now.getMonth() + 1;
const YEAR = now.getFullYear();

const monthNames = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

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
function isDoMes(dataStr: string, mes: number, ano: number): boolean {
  if (!dataStr) return false;
  const p = dataStr.split('T')[0].split('-');
  return parseInt(p[1]) === mes && parseInt(p[0]) === ano;
}

interface MetasViewProps {
  open: boolean;
  onClose: () => void;
}

export default function MetasView({ open, onClose }: MetasViewProps) {
  const { data, getTotalVendidoReais, getTotalVendidoKg } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  // ---- Escritório ----
  const metaEsc = data.metaEscritorio.find(m => m.month === MONTH && m.year === YEAR);

  const totalReais = data.vendas
    .filter(v => isDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas
    .filter(v => isDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.totalKg, 0);

  const clientesTotal = data.clientes.filter(c => {
    const dataCriacao = c.criadoEm?.split('T')[0] || '';
    return isDoMes(c.criadoEm, MONTH, YEAR) && dataCriacao >= `${YEAR}-${String(MONTH).padStart(2, '0')}-01`;
  }).filter(c => {
    const empresa = c.empresa?.toLowerCase().trim();
    const temPedidoAnterior = data.vendas.some(v => {
      const dataVenda = v.dataEmissao?.split('T')[0] || '';
      const ehMesmaEmpresa =
        (c.id && v.clienteId === c.id) ||
        (empresa && v.clienteNome?.toLowerCase().trim() === empresa);
      const inicioMes = `${YEAR}-${String(MONTH).padStart(2, '0')}-01`;
      return ehMesmaEmpresa && dataVenda < inicioMes;
    });
    if (temPedidoAnterior) return false;
    const lead = data.leads.find(l => l.empresa?.toLowerCase().trim() === empresa);
    if (lead && lead.clienteNovo === false) return false;
    return true;
  }).length;

  const visitasTotal = data.visitas.filter(v =>
    v.realizada && v.data?.split('-')[1] && Number(v.data.split('-')[1]) === MONTH && Number(v.data.split('-')[0]) === YEAR
  ).length;

  // ---- Pedidos do mês ----
  const vendasMes = data.vendas.filter(v => isDoMes(v.dataEmissao, MONTH, YEAR));
  const totalPedidos = vendasMes.length;

  // Clientes distintos atendidos no mês (por id ou nome)
  const clientesAtendidosSet = new Set<string>();
  vendasMes.forEach(v => {
    const key = v.clienteId || v.clienteNome?.toLowerCase().trim();
    if (key) clientesAtendidosSet.add(key);
  });
  const clientesAtendidos = clientesAtendidosSet.size;

  // Top 5 clientes que mais compraram no mês (agrupado por cliente)
  const topClientesMap = new Map<string, { nome: string; total: number; kg: number; pedidos: number; vendedorId?: string }>();
  vendasMes.forEach(v => {
    const key = v.clienteId || v.clienteNome?.toLowerCase().trim() || v.clienteNome;
    const entry = topClientesMap.get(key);
    if (entry) {
      entry.total += v.valorTotal;
      entry.kg += v.totalKg;
      entry.pedidos += 1;
    } else {
      topClientesMap.set(key, {
        nome: v.clienteNome || '—',
        total: v.valorTotal,
        kg: v.totalKg,
        pedidos: 1,
        vendedorId: v.vendedorId,
      });
    }
  });
  const topClientes = Array.from(topClientesMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 5);

  const escMetricas = [
    { key: 'reais', label: 'Faturamento', atual: totalReais, meta: metaEsc?.metaReais ?? 0, fmt: (v: number) => formatCurrency(v), color: 'var(--chart-1)', icon: TrendingUp },
    { key: 'kg', label: 'Volume (KG)', atual: totalKg, meta: metaEsc?.metaKg ?? 0, fmt: (v: number) => formatKg(v), color: 'var(--chart-2)', icon: Package },
    { key: 'clientes', label: 'Novos Clientes', atual: clientesTotal, meta: metaEsc?.metaClientes ?? 0, fmt: (v: number) => v.toLocaleString('pt-BR'), color: 'var(--chart-3)', icon: Users },
    { key: 'visitas', label: 'Visitas Feitas', atual: visitasTotal, meta: metaEsc?.metaVisitas ?? 0, fmt: (v: number) => v.toLocaleString('pt-BR'), color: 'var(--chart-5)', icon: Eye },
  ];

  // ---- Vendedores ----
  const vendedores = data.users;
  const ranking = vendedores.map(v => {
    const reais = getTotalVendidoReais(v.id, MONTH, YEAR);
    const kg = getTotalVendidoKg(v.id, MONTH, YEAR);
    const meta = data.metas.find(m => m.userId === v.id && m.month === MONTH && m.year === YEAR);
    return { user: v, reais, kg, meta };
  }).sort((a, b) => b.reais - a.reais);

  return (
    <div className="fixed inset-0 z-[100] bg-background overflow-y-auto animate-in fade-in duration-200">
      {/* Top bar fixa com botão X */}
      <div className="sticky top-0 z-10 bg-background/80 backdrop-blur-xl border-b border-border">
        <div className="px-4 sm:px-6 lg:px-8 xl:px-10 h-16 flex items-center gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <Building2 className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="leading-none">
              <h1 className="text-[15px] font-bold text-foreground tracking-tight">Visão de Metas</h1>
              <p className="text-[11px] text-muted-foreground mt-0.5">{monthNames[MONTH - 1]} de {YEAR}</p>
            </div>
          </div>
          <div className="flex-1" />
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="w-10 h-10 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent transition-colors border border-border"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <div className="px-4 sm:px-6 lg:px-8 xl:px-10 py-6 pb-16 space-y-8">
        {/* Meta do Escritório */}
        <section>
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
            <Trophy className="w-4 h-4 text-primary" /> Meta do Escritório
          </h2>
          {metaEsc ? (
            <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {escMetricas.map(m => {
                const p = pct(m.atual, m.meta);
                const falta = Math.max(0, m.meta - m.atual);
                const Icon = m.icon;
                return (
                  <Card key={m.key} className="overflow-hidden">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between mb-3">
                        <div className="p-2 rounded-lg" style={{ backgroundColor: `color-mix(in oklch, ${m.color} 12%, transparent)` }}>
                          <Icon className="w-4 h-4" style={{ color: m.color }} />
                        </div>
                        <Badge
                          variant={p >= 100 ? 'default' : p >= 70 ? 'secondary' : 'outline'}
                          className={`text-xs ${p > 100 ? 'bg-green-600 text-white hover:bg-green-600' : ''}`}
                        >
                          {p}%
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
                      <p className="text-2xl font-bold text-foreground tabular-nums">{m.fmt(m.atual)}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">Meta: {m.fmt(m.meta)}</p>
                      <Progress value={Math.min(100, p)} className="mt-3 h-1.5" />
                      {falta > 0 ? (
                        <p className="text-xs text-muted-foreground mt-1.5">
                          Falta: <span className="font-medium text-foreground">{m.fmt(falta)}</span>
                        </p>
                      ) : (
                        <p className="text-xs font-medium mt-1.5 flex items-center gap-1 text-green-600">
                          <Star className="w-3 h-3" /> {p > 100 ? `Superada em ${p - 100}%` : 'Meta atingida!'}
                        </p>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Clientes atendidos, total de pedidos e top 5 clientes do mês */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 mt-4">
              {/* Clientes atendidos */}
              <Card className="overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 rounded-lg bg-primary/10">
                      <Users className="w-4 h-4 text-primary" />
                    </div>
                    <Badge variant="outline" className="text-xs">mês</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">Clientes Atendidos</p>
                  <p className="text-2xl font-bold text-foreground tabular-nums">{clientesAtendidos.toLocaleString('pt-BR')}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">com pedido no mês</p>
                </CardContent>
              </Card>

              {/* Total de pedidos */}
              <Card className="overflow-hidden">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between mb-3">
                    <div className="p-2 rounded-lg bg-chart-2/10">
                      <ShoppingCart className="w-4 h-4 text-chart-2" />
                    </div>
                    <Badge variant="outline" className="text-xs">mês</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mb-1">Total de Pedidos</p>
                  <p className="text-2xl font-bold text-foreground tabular-nums">{totalPedidos.toLocaleString('pt-BR')}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">emitidos no mês</p>
                </CardContent>
              </Card>

              {/* Top 5 clientes que mais compraram no mês */}
              <Card className="overflow-hidden xl:col-span-2">
                <CardContent className="p-5">
                  <div className="flex items-center gap-2 mb-4">
                    <div className="p-2 rounded-lg bg-yellow-400/15">
                      <Crown className="w-4 h-4 text-yellow-600" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-foreground">Top 5 Clientes do Mês</p>
                      <p className="text-[11px] text-muted-foreground">por valor comprado</p>
                    </div>
                  </div>
                  {topClientes.length > 0 ? (
                    <div className="space-y-2.5">
                      {topClientes.map((c, idx) => {
                        const vendedor = data.users.find(u => u.id === c.vendedorId);
                        return (
                          <div key={idx} className="flex items-center gap-3">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                              idx === 0 ? 'bg-yellow-400/20 text-yellow-600' :
                              idx === 1 ? 'bg-muted-foreground/20 text-muted-foreground' :
                              idx === 2 ? 'bg-orange-400/20 text-orange-600' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {idx + 1}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-foreground truncate">{c.nome}</p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {c.pedidos} {c.pedidos === 1 ? 'pedido' : 'pedidos'} · {formatKg(c.kg)}
                                {vendedor ? ` · ${vendedor.name}` : ''}
                              </p>
                            </div>
                            <p className="text-sm font-semibold text-foreground tabular-nums shrink-0">{formatCurrency(c.total)}</p>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground py-4 text-center">Nenhum pedido no mês ainda.</p>
                  )}
                </CardContent>
              </Card>
            </div>
            </>
          ) : (
            <Card>
              <CardContent className="p-8 text-center">
                <Trophy className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
                <p className="text-muted-foreground">Nenhuma meta de escritório definida para este mês.</p>
              </CardContent>
            </Card>
          )}
        </section>

        {/* Meta de cada Vendedor */}
        <section>
          <h2 className="text-base font-semibold text-foreground flex items-center gap-2 mb-4">
            <Users className="w-4 h-4 text-primary" /> Meta de cada Vendedor
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {ranking.map((item, idx) => {
              const pReais = item.meta ? pct(item.reais, item.meta.metaReais) : 0;
              const pKg = item.meta ? pct(item.kg, item.meta.metaKg) : 0;
              return (
                <Card key={item.user.id} className="overflow-hidden">
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                        idx === 0 ? 'bg-yellow-400/20 text-yellow-600' :
                        idx === 1 ? 'bg-muted text-muted-foreground' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {idx + 1}
                      </div>
                      <Avatar className="w-8 h-8">
                        <AvatarFallback className="bg-primary text-primary-foreground text-xs">
                          {item.user.name.charAt(0)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-sm text-foreground truncate">{item.user.name}</p>
                        <p className="text-[11px] text-muted-foreground">{item.user.role === 'gestor' ? 'Gestor' : 'Vendedor'}</p>
                      </div>
                      {!item.meta && (
                        <Badge variant="outline" className="text-[10px]">Sem meta</Badge>
                      )}
                    </div>

                    {/* Faturamento em valor */}
                    <div className="space-y-1.5 mb-3">
                      <div className="flex items-center gap-2">
                        <TrendingUp className="w-3.5 h-3.5 text-primary" />
                        <span className="text-xs text-muted-foreground font-medium">Faturamento (R$)</span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-bold text-foreground tabular-nums">{formatCurrency(item.reais)}</span>
                        <span className="text-xs text-muted-foreground">/ {item.meta ? formatCurrency(item.meta.metaReais) : '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(100, pReais)} className="flex-1 h-1.5" />
                        <span className={`text-xs shrink-0 ${pReais > 100 ? 'text-green-600 font-semibold' : 'text-muted-foreground'}`}>{pReais}%</span>
                      </div>
                    </div>

                    {/* Faturamento em KG */}
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <Package className="w-3.5 h-3.5 text-chart-2" />
                        <span className="text-xs text-muted-foreground font-medium">Volume (KG)</span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-bold text-foreground tabular-nums">{formatKg(item.kg)}</span>
                        <span className="text-xs text-muted-foreground">/ {item.meta ? formatKg(item.meta.metaKg) : '—'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(100, pKg)} className="flex-1 h-1.5" />
                        <span className={`text-xs shrink-0 ${pKg > 100 ? 'text-green-600 font-semibold' : 'text-muted-foreground'}`}>{pKg}%</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            {ranking.length === 0 && (
              <Card className="md:col-span-2 lg:col-span-3 xl:col-span-4">
                <CardContent className="p-8 text-center text-muted-foreground text-sm">
                  Nenhum vendedor cadastrado.
                </CardContent>
              </Card>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}