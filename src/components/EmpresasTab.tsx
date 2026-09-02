import { useState, useEffect, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Lead, Cliente, Venda, Material, LeadStatus } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Building2, TrendingUp, Package, ShieldCheck, ChevronRight,
  Search, FileText, CalendarDays, ShoppingCart, ArrowLeft,
  History as HistoryIcon, AlertCircle,
} from 'lucide-react';

// ─── Helpers ────────────────────────────────────────────────────────────────
function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}
function formatData(s: string) {
  if (!s) return '—';
  const [y, m, d] = s.split('T')[0].split('-').map(Number);
  if (!y || !m || !d) return '—';
  return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
}
function chaveEmpresa(nome: string): string {
  return (nome || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

// Tipo de análise de crédito
type AnaliseCredito = Lead['analiseCredito'];

function labelAnaliseCredito(s: AnaliseCredito): string {
  const mapa: Record<AnaliseCredito, string> = {
    sim: 'Aprovada',
    nao: 'Não solicitada',
    em_andamento: 'Em andamento',
    informacoes_solicitadas: 'Informações solicitadas',
    reprovada: 'Reprovada',
  };
  return mapa[s] || 'Não solicitada';
}
function corAnaliseCredito(s: AnaliseCredito): { badge: string; dot: string } {
  switch (s) {
    case 'sim':                       return { badge: 'bg-green-500/15 text-green-700',    dot: 'bg-green-500' };
    case 'em_andamento':              return { badge: 'bg-amber-500/15 text-amber-600',    dot: 'bg-amber-500' };
    case 'informacoes_solicitadas':   return { badge: 'bg-blue-500/15 text-blue-600',      dot: 'bg-blue-500' };
    case 'reprovada':                 return { badge: 'bg-red-500/15 text-red-600',         dot: 'bg-red-500' };
    default:                          return { badge: 'bg-muted text-muted-foreground',   dot: 'bg-muted-foreground/50' };
  }
}

function labelStatusLead(s: LeadStatus | string): string {
  const mapa: Record<string, string> = {
    novo_lead: 'Novo Lead',
    identificacao: 'Identificação',
    qualificado: 'Qualificado',
    negociacao: 'Negociação',
    negociacao_perdida: 'Negociação Perdida',
  };
  return mapa[s] || s;
}

// ─── Tipo do relatório de uma empresa ────────────────────────────────────────
interface EmpresaRel {
  nome: string;
  chave: string;
  lead?: Lead;
  cliente?: Cliente;
  vendas: Venda[];
  totalReais: number;
  totalKg: number;
  numPedidos: number;
  analiseCredito: AnaliseCredito;
  materiaisKg: { material: Material; kg: number }[];
  materiaisInteresse: Material[];
  primeiroPedido?: string;
  ultimoPedido?: string;
  cidade?: string;
  estado?: string;
  comprador?: string;
}

// ─── Monta a lista de empresas a partir do pipeline ─────────────────────────
// Empresas = todas que aparecem em leads, clientes ou vendas.
// Empresas que estão SOMENTE em prospecção (sem lead/cliente/venda) não aparecem.
function montarEmpresas(leads: Lead[], clientes: Cliente[], vendas: Venda[]): EmpresaRel[] {
  const mapa = new Map<string, EmpresaRel>();

  const garantir = (nome: string): EmpresaRel | undefined => {
    const c = chaveEmpresa(nome);
    if (!c) return undefined;
    let r = mapa.get(c);
    if (!r) {
      r = {
        nome: (nome || '').trim(),
        chave: c,
        vendas: [],
        totalReais: 0,
        totalKg: 0,
        numPedidos: 0,
        analiseCredito: 'nao',
        materiaisKg: [],
        materiaisInteresse: [],
      };
      mapa.set(c, r);
    }
    return r;
  };

  // 1) Vendas (pedidos) — fonte principal de "quanto comprou"
  for (const v of vendas) {
    const r = garantir(v.clienteNome || '');
    if (!r) continue;
    r.vendas.push(v);
    r.totalReais += v.valorTotal || 0;
    r.totalKg += v.totalKg || 0;
    r.numPedidos += 1;
    if (v.dataEmissao) {
      if (!r.primeiroPedido || v.dataEmissao < r.primeiroPedido) r.primeiroPedido = v.dataEmissao;
      if (!r.ultimoPedido || v.dataEmissao > r.ultimoPedido) r.ultimoPedido = v.dataEmissao;
    }
    // agregação de materiais por kg
    for (const mv of v.materiais || []) {
      const mat = mv.material;
      const kg = Number(mv.quantidade) || 0;
      const exist = r.materiaisKg.find(m => m.material === mat);
      if (exist) exist.kg += kg;
      else r.materiaisKg.push({ material: mat, kg });
    }
  }

  // 2) Leads — enriquece com cidade/estado/comprador/análise/status
  for (const l of leads) {
    const r = garantir(l.empresa || '');
    if (!r) continue;
    r.lead = l;
    if (!r.cidade) r.cidade = l.cidade;
    if (!r.estado) r.estado = l.estado;
    if (!r.comprador) r.comprador = l.comprador;
    if (l.materiais && l.materiais.length > 0) {
      for (const m of l.materiais) {
        if (!r.materiaisInteresse.includes(m)) r.materiaisInteresse.push(m);
      }
    }
  }

  // 3) Clientes — enriquece e sobrescreve análise de crédito (cliente tem prioridade)
  for (const c of clientes) {
    const r = garantir(c.empresa || '');
    if (!r) continue;
    r.cliente = c;
    if (!r.cidade) r.cidade = c.cidade;
    if (!r.estado) r.estado = c.estado;
    if (!r.comprador) r.comprador = c.comprador;
    if (c.materiais && c.materiais.length > 0) {
      for (const m of c.materiais) {
        if (!r.materiaisInteresse.includes(m)) r.materiaisInteresse.push(m);
      }
    }
  }

  // Análise de crédito: cliente tem prioridade, depois lead, depois 'nao'
  for (const r of mapa.values()) {
    if (r.cliente?.analiseCredito) r.analiseCredito = r.cliente.analiseCredito;
    else if (r.lead?.analiseCredito) r.analiseCredito = r.lead.analiseCredito;
    r.materiaisKg.sort((a, b) => b.kg - a.kg);
  }

  return Array.from(mapa.values());
}

// ─── Movimentação (linha do lead_history) ────────────────────────────────────
interface Movimentacao {
  id: string;
  statusDe: string | null;
  statusPara: string;
  vendedorId: string | null;
  registradoEm: string;
}

// ════════════════════════════════════════════════════════════════════════════
//  Componente principal — aba Empresas
// ════════════════════════════════════════════════════════════════════════════
export default function EmpresasTab() {
  const { data } = useApp();
  const [busca, setBusca] = useState('');
  const [ordenacao, setOrdenacao] = useState<'faturamento' | 'pedidos' | 'nome'>('faturamento');
  const [empresaSel, setEmpresaSel] = useState<EmpresaRel | null>(null);

  const todas = useMemo(
    () => montarEmpresas(data.leads, data.clientes, data.vendas),
    [data.leads, data.clientes, data.vendas]
  );

  const empresas = useMemo(() => {
    let lista = todas;
    const q = busca.trim().toLowerCase();
    if (q) lista = lista.filter(e => e.nome.toLowerCase().includes(q));
    if (ordenacao === 'faturamento') lista = [...lista].sort((a, b) => b.totalReais - a.totalReais);
    else if (ordenacao === 'pedidos') lista = [...lista].sort((a, b) => b.numPedidos - a.numPedidos);
    else lista = [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
    return lista;
  }, [todas, busca, ordenacao]);

  const totais = useMemo(() => {
    const totalReais = todas.reduce((s, e) => s + e.totalReais, 0);
    const totalKg = todas.reduce((s, e) => s + e.totalKg, 0);
    const totalPedidos = todas.reduce((s, e) => s + e.numPedidos, 0);
    const comVendas = todas.filter(e => e.numPedidos > 0).length;
    return { totalReais, totalKg, totalPedidos, comVendas, total: todas.length };
  }, [todas]);

  return (
    <div className="space-y-5">
      {/* Cabeçalho */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary" />
          <h2 className="text-lg font-semibold text-foreground">Empresas</h2>
        </div>
        <p className="text-sm text-muted-foreground">
          Relatório de todas as empresas que entraram no pipeline (leads, clientes e pedidos).
          Empresas que estão apenas em prospecção não aparecem aqui.
        </p>
      </div>

      {/* KPIs gerais */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Empresas no pipeline</p>
            <p className="text-xl font-bold text-foreground mt-1">{totais.total}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{totais.comVendas} com pedidos</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Faturamento total</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatCurrency(totais.totalReais)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Volume total</p>
            <p className="text-xl font-bold text-foreground mt-1">{formatKg(totais.totalKg)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Pedidos registrados</p>
            <p className="text-xl font-bold text-foreground mt-1">{totais.totalPedidos}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="Buscar empresa pelo nome..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          {([
            { v: 'faturamento', label: 'Por faturamento' },
            { v: 'pedidos', label: 'Por pedidos' },
            { v: 'nome', label: 'Por nome' },
          ] as const).map(opt => (
            <Button
              key={opt.v}
              size="sm"
              variant={ordenacao === opt.v ? 'default' : 'outline'}
              onClick={() => setOrdenacao(opt.v)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Lista de empresas */}
      {empresas.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <Building2 className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground font-medium">Nenhuma empresa encontrada</p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              {busca ? 'Tente outro termo de busca.' : 'As empresas aparecem aqui assim que entrarem no pipeline.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          {empresas.map(e => {
            const ac = corAnaliseCredito(e.analiseCredito);
            return (
              <Card
                key={e.chave}
                className="cursor-pointer hover:border-primary/40 hover:shadow-md transition-all group"
                onClick={() => setEmpresaSel(e)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-foreground truncate">{e.nome}</p>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors shrink-0 mt-0.5" />
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {e.cidade ? `${e.cidade}${e.estado ? '/' + e.estado : ''}` : 'Sem cidade'}
                        {e.comprador ? ` · ${e.comprador}` : ''}
                      </p>

                      {/* badges de status */}
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${ac.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${ac.dot}`} />
                          Crédito: {labelAnaliseCredito(e.analiseCredito)}
                        </span>
                        {e.lead && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            Lead: {labelStatusLead(e.lead.status)}
                          </span>
                        )}
                        {!e.cliente && e.numPedidos === 0 && !e.lead && (
                          <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                            Sem movimentação
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* mini KPIs */}
                  <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-border">
                    <div className="text-center">
                      <p className="text-sm font-bold text-foreground">{formatCurrency(e.totalReais)}</p>
                      <p className="text-[11px] text-muted-foreground">Faturamento</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-foreground">{formatKg(e.totalKg)}</p>
                      <p className="text-[11px] text-muted-foreground">Volume</p>
                    </div>
                    <div className="text-center">
                      <p className="text-sm font-bold text-foreground">{e.numPedidos}</p>
                      <p className="text-[11px] text-muted-foreground">Pedido{e.numPedidos !== 1 ? 's' : ''}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Relatório individual (modal) */}
      <RelatorioEmpresaDialog empresa={empresaSel} onClose={() => setEmpresaSel(null)} />
    </div>
  );
}

// ════════════════════════════════════════════════════════════════════════════
//  Modal com o relatório detalhado de uma empresa
// ════════════════════════════════════════════════════════════════════════════
function RelatorioEmpresaDialog({ empresa, onClose }: { empresa: EmpresaRel | null; onClose: () => void }) {
  const { data } = useApp();
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([]);
  const [loadingMov, setLoadingMov] = useState(false);

  useEffect(() => {
    if (!empresa) { setMovimentacoes([]); return; }
    let cancelado = false;
    setLoadingMov(true);
    (async () => {
      try {
        // Busca histórico pelo nome da empresa (e, se houver lead, também pelo lead_id).
        const queries: Promise<{ data: Movimentacao[] | null }>[] = [
          supabase
            .from('lead_history')
            .select('id, status_de, status_para, vendedor, registrado_em')
            .ilike('empresa', empresa.nome)
            .order('registrado_em', { ascending: false })
            .limit(30) as Promise<{ data: Movimentacao[] | null }>,
        ];
        if (empresa.lead?.id) {
          queries.push(
            supabase
              .from('lead_history')
              .select('id, status_de, status_para, vendedor, registrado_em')
              .eq('lead_id', empresa.lead.id)
              .order('registrado_em', { ascending: false })
              .limit(30) as Promise<{ data: Movimentacao[] | null }>
          );
        }
        const resultados = await Promise.all(queries);
        const vistos = new Set<string>();
        const unicas: Movimentacao[] = [];
        for (const r of resultados) {
          for (const m of r.data || []) {
            if (vistos.has(m.id)) continue;
            vistos.add(m.id);
            unicas.push(m);
          }
        }
        unicas.sort((a, b) => (b.registradoEm || '').localeCompare(a.registradoEm || ''));
        if (!cancelado) setMovimentacoes(unicas.slice(0, 30));
      } catch (err) {
        console.error('Erro ao carregar movimentações:', err);
        if (!cancelado) setMovimentacoes([]);
      } finally {
        if (!cancelado) setLoadingMov(false);
      }
    })();
    return () => { cancelado = true; };
  }, [empresa]);

  if (!empresa) return null;

  const ac = corAnaliseCredito(empresa.analiseCredito);
  const nomeVendedor = (id: string | null) => {
    if (!id) return '—';
    return data.users.find(u => u.id === id)?.name || '—';
  };
  const maxMat = Math.max(1, ...empresa.materiaisKg.map(m => m.kg));

  return (
    <Dialog open={!!empresa} onOpenChange={open => { if (!open) onClose(); }}>
      <DialogContent className="max-w-4xl w-[95vw] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-6">
            <Building2 className="w-5 h-5 text-primary shrink-0" />
            <span className="truncate">{empresa.nome}</span>
          </DialogTitle>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground -mt-0.5">
            {empresa.cidade && <span>{empresa.cidade}{empresa.estado ? '/' + empresa.estado : ''}</span>}
            {empresa.comprador && <span>· {empresa.comprador}</span>}
            {empresa.cliente && <span>· Cliente cadastrado</span>}
          </div>
        </DialogHeader>

        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                <p className="text-xs text-muted-foreground">Total comprado</p>
              </div>
              <p className="text-lg font-bold text-foreground">{formatCurrency(empresa.totalReais)}</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <Package className="w-3.5 h-3.5 text-primary" />
                <p className="text-xs text-muted-foreground">Volume total</p>
              </div>
              <p className="text-lg font-bold text-foreground">{formatKg(empresa.totalKg)}</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
                <p className="text-xs text-muted-foreground">Pedidos</p>
              </div>
              <p className="text-lg font-bold text-foreground">{empresa.numPedidos}</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1">
                <CalendarDays className="w-3.5 h-3.5 text-amber-600" />
                <p className="text-xs text-muted-foreground">Período</p>
              </div>
              <p className="text-sm font-bold text-foreground">
                {empresa.numPedidos > 0
                  ? `${formatData(empresa.primeiroPedido)} — ${formatData(empresa.ultimoPedido)}`
                  : '—'}
              </p>
            </div>
          </div>

          {/* Análise de crédito */}
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
              <ShieldCheck className="w-4 h-4 text-primary" /> Análise de Crédito
            </h3>
            <div className="bg-muted/30 rounded-lg p-3 flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Status atual</span>
              <span className={`inline-flex items-center gap-1.5 text-sm font-semibold px-3 py-1 rounded-full ${ac.badge}`}>
                <span className={`w-2 h-2 rounded-full ${ac.dot}`} />
                {labelAnaliseCredito(empresa.analiseCredito)}
              </span>
            </div>
          </div>

          {/* Materiais que mais compra */}
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
              <Package className="w-4 h-4 text-primary" /> Materiais que mais compra
            </h3>
            {empresa.materiaisKg.length === 0 ? (
              <div className="bg-muted/30 rounded-lg p-4 text-sm text-muted-foreground flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {empresa.materiaisInteresse.length > 0
                  ? 'Sem pedidos registrados com materiais ainda. Materiais de interesse: '
                  : 'Nenhum material registrado em pedidos ainda.'}
                {empresa.materiaisInteresse.length > 0 && (
                  <span className="font-medium text-foreground">
                    {empresa.materiaisInteresse.join(', ')}
                  </span>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                {empresa.materiaisKg.map((m, i) => (
                  <div key={m.material + i} className="flex items-center gap-3">
                    <span className="text-sm text-foreground w-28 shrink-0 truncate">{m.material}</span>
                    <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary rounded-full transition-all flex items-center justify-end pr-2"
                        style={{ width: `${Math.max(8, (m.kg / maxMat) * 100)}%` }}
                      >
                        <span className="text-white text-xs font-bold">{formatKg(m.kg)}</span>
                      </div>
                    </div>
                  </div>
                ))}
                {empresa.materiaisInteresse.length > 0 && (
                  <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                    Materiais de interesse (lead/cliente): {empresa.materiaisInteresse.join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Todas as movimentações (lead_history) */}
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
              <HistoryIcon className="w-4 h-4 text-primary" /> Últimas movimentações
            </h3>
            {loadingMov ? (
              <div className="flex items-center justify-center py-6">
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : movimentacoes.length === 0 ? (
              <div className="bg-muted/30 rounded-lg p-4 text-sm text-muted-foreground flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Nenhuma movimentação registrada no histórico para esta empresa.
              </div>
            ) : (
              <div className="relative pl-4">
                <div className="absolute left-[5px] top-1 bottom-1 w-px bg-border" />
                <div className="space-y-3">
                  {movimentacoes.map(m => (
                    <div key={m.id} className="relative">
                      <div className="absolute -left-[14px] top-1.5 w-2.5 h-2.5 rounded-full bg-primary ring-2 ring-background" />
                      <div className="bg-muted/30 rounded-lg p-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <p className="text-sm text-foreground">
                            {m.statusDe
                              ? <>{labelStatusLead(m.statusDe)} <ArrowLeft className="w-3 h-3 inline mx-1 text-muted-foreground" /> <span className="font-semibold">{labelStatusLead(m.statusPara)}</span></>
                              : <span className="font-semibold">{labelStatusLead(m.statusPara)}</span>}
                          </p>
                          <span className="text-xs text-muted-foreground shrink-0">
                            {new Date(m.registradoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {m.vendedor && (
                          <p className="text-xs text-muted-foreground mt-0.5">Responsável: {nomeVendedor(m.vendedor)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Todos os pedidos */}
          <div>
            <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-2">
              <FileText className="w-4 h-4 text-primary" /> Pedidos registrados
              <span className="ml-auto text-xs font-bold text-foreground normal-case">
                {empresa.numPedidos} · {formatCurrency(empresa.totalReais)} · {formatKg(empresa.totalKg)}
              </span>
            </h3>
            {empresa.vendas.length === 0 ? (
              <div className="bg-muted/30 rounded-lg p-4 text-sm text-muted-foreground flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                Nenhum pedido registrado no nome desta empresa.
              </div>
            ) : (
              <div className="overflow-x-auto border border-border rounded-lg">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/30">
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Data</th>
                      <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Materiais</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Volume</th>
                      <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {[...empresa.vendas]
                      .sort((a, b) => (b.dataEmissao || '').localeCompare(a.dataEmissao || ''))
                      .map(v => (
                        <tr key={v.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-3 py-2.5 text-muted-foreground whitespace-nowrap">{formatData(v.dataEmissao)}</td>
                          <td className="px-3 py-2.5 text-muted-foreground hidden sm:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {(v.materiais || []).map((mv, i) => (
                                <span key={i} className="text-xs px-1.5 py-0.5 rounded bg-muted text-foreground">
                                  {mv.material}
                                </span>
                              ))}
                              {(!v.materiais || v.materiais.length === 0) && <span className="text-xs text-muted-foreground">—</span>}
                            </div>
                          </td>
                          <td className="px-3 py-2.5 text-right text-muted-foreground whitespace-nowrap">{formatKg(v.totalKg)}</td>
                          <td className="px-3 py-2.5 text-right font-bold text-foreground whitespace-nowrap">{formatCurrency(v.valorTotal)}</td>
                        </tr>
                      ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-border bg-muted/30">
                      <td className="px-3 py-2.5 font-semibold text-foreground" colSpan={2}>Total</td>
                      <td className="px-3 py-2.5 text-right font-semibold text-foreground">{formatKg(empresa.totalKg)}</td>
                      <td className="px-3 py-2.5 text-right font-bold text-primary">{formatCurrency(empresa.totalReais)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
