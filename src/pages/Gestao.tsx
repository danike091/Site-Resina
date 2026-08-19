import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Relatorio, RelatorioVendedor, EmpresaProspecacao, ProspecacaoStatus, LeadStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  Users, TrendingUp, Package, Plus, Edit, Trash2,
  BarChart3, Target, Trophy, UserPlus, ShieldCheck,
  FileText, ChevronRight, ArrowLeft, ArrowRight, Building2,
  DollarSign, Lock, Eye, EyeOff, TrendingDown, Wallet,
  PiggyBank, AlertCircle, CheckCircle2, XCircle, CalendarDays,
  RefreshCw, CircleDollarSign, ExternalLink,
  Receipt, Filter, FileDown,
  Upload, FileSpreadsheet, Download, Paperclip, ClipboardList,
  Sparkles
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import RelatoriosIndividuais from '@/components/RelatoriosIndividuais';
import {
  agruparClientesPorVendedor,
  exportarRelatorioGeralPDF,
  type BlocoVendedorRelatorio,
} from '@/lib/relatorio-geral-pdf';
import {
  arquivoParaTexto,
  interpretarComissaoPorVendedor,
  iaDisponivel,
  type ResultadoComissaoIA,
} from '@/lib/comissao-ia';

const now = new Date();
const MONTH = now.getMonth() + 1;
const YEAR = now.getFullYear();

// Extrai mês e ano diretamente da string "YYYY-MM-DD" sem depender de new Date()
// (new Date("YYYY-MM-DD") interpreta como UTC e pode mudar o mês por fuso horário)
function mesAnoDeData(dataStr: string): { mes: number; ano: number } {
  if (!dataStr) return { mes: 0, ano: 0 };
  const partes = dataStr.split('T')[0].split('-');
  return { ano: parseInt(partes[0]), mes: parseInt(partes[1]) };
}

function vendaDoMes(dataEmissao: string, mes: number, ano: number): boolean {
  const { mes: m, ano: a } = mesAnoDeData(dataEmissao);
  return m === mes && a === ano;
}

const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho',
  'Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}
function formatPctRel(v: number) {
  return `${v.toFixed(1)}%`;
}

// ─── Componente do relatório aberto ───────────────────────────────────────────
function RelatorioViewer({ rel, onBack }: { rel: Relatorio; onBack: () => void }) {
  const { data } = useApp();

  const faturamentoData = rel.vendedores.map(v => ({
    name: v.nome.split(' ')[0],
    faturamento: v.reais,
  }));

  const mesChave = `${rel.ano}-${String(rel.mes).padStart(2, '0')}`;
  const [lancamentosMes, setLancamentosMes] = useState<LancamentoFinanceiro[]>([]);
  const [salariosMes, setSalariosMes] = useState<SalarioVendedor[]>([]);
  const [comprovanteModalUrl, setComprovanteModalUrl] = useState<string | null>(null);
  const [comprovanteModalNome, setComprovanteModalNome] = useState<string | null>(null);
  const [loadingRelFin, setLoadingRelFin] = useState(true);

  useEffect(() => {
    async function carregarDadosFinanceiros() {
      setLoadingRelFin(true);
      try {
        const [{ data: lancs }, { data: sals }] = await Promise.all([
          supabase.from('financeiro_lancamentos').select('*').gte('data', `${mesChave}-01`).lt('data', (() => { const [a, m] = mesChave.split('-'); return Number(m) === 12 ? `${Number(a)+1}-01-01` : `${a}-${String(Number(m)+1).padStart(2,'0')}-01`; })()),
          supabase.from('financeiro_salarios').select('*').eq('mes_comissao', mesChave),
        ]);
        setLancamentosMes((lancs || []).map(r => ({
          id: r.id,
          tipo: r.tipo as 'receita' | 'despesa',
          categoria: r.categoria,
          descricao: r.descricao,
          valor: Number(r.valor),
          data: r.data,
        })));
        setSalariosMes((sals || []).map(r => ({
          userId: r.user_id,
          fixo: Number(r.fixo),
          comissao: Number(r.comissao),
          rendimento: Number(r.rendimento ?? 0),
          mesComissao: r.mes_comissao,
        })));
      } catch (err) {
        console.error('Erro ao carregar financeiro do relatório:', err);
      } finally {
        setLoadingRelFin(false);
      }
    }
    carregarDadosFinanceiros();
  }, [mesChave]);

  // Busca o nome de qualquer usuário (vendedor ou gestor) pelo ID
  const getNomeUsuario = (userId: string): string => {
    const user = data.users.find(u => u.id === userId);
    if (user) return user.name;
    const doRel = rel.vendedores.find(v => v.userId === userId);
    return doRel?.nome ?? `Usuário ${userId}`;
  };

  // Monta remuneração combinando salários do banco + lançamentos [AUTO]
  const remuneracaoEquipe: { userId: string; nome: string; fixo: number; comissao: number; rendimento: number }[] = (() => {
    const salariosSalvos = salariosMes.filter(s => s.fixo > 0 || s.comissao > 0 || s.rendimento > 0);
    const idsJaAdicionados = new Set(salariosSalvos.map(s => s.userId));
    const remuAll = [...salariosSalvos.map(s => ({
      userId: s.userId,
      nome: getNomeUsuario(s.userId),
      fixo: s.fixo,
      comissao: s.comissao,
      rendimento: s.rendimento,
    }))];

    lancamentosMes
      .filter(l => l.tipo === 'despesa' && l.descricao.startsWith('[AUTO] Salário/Comissão — ') && l.id.startsWith('sal-'))
      .forEach(l => {
        const semPrefix = l.id.replace(/^sal-/, '');
        const userId = semPrefix.replace(/-\d{4}-\d{2}$/, '');
        if (!idsJaAdicionados.has(userId)) {
          idsJaAdicionados.add(userId);
          remuAll.push({
            userId,
            nome: getNomeUsuario(userId),
            fixo: 0,
            comissao: l.valor,
            rendimento: 0,
          });
        }
      });

    return remuAll.sort((a, b) => (b.fixo + b.comissao) - (a.fixo + a.comissao));
  })();

  // ── Resumo financeiro — tudo vem do Financeiro (localStorage) ────────────────
  // Receitas lançadas manualmente no Financeiro
  const totalReceitas = lancamentosMes.filter(l => l.tipo === 'receita').reduce((s, l) => s + l.valor, 0);

  // Todas as despesas lançadas (manuais + automáticas de salário)
  const todasDespesas = lancamentosMes.filter(l => l.tipo === 'despesa').sort((a, b) => b.valor - a.valor);
  const totalDespesas = todasDespesas.reduce((s, l) => s + l.valor, 0);

  // Saldo = receitas - despesas (ambos do Financeiro)
  const saldoMes = totalReceitas - totalDespesas;

  // Despesas manuais (não automáticas de salário) para exibição detalhada
  const despesasManuais = todasDespesas.filter(l => !l.id.startsWith('sal-'));
  const totalDespesasManuais = despesasManuais.reduce((s, l) => s + l.valor, 0);

  // Comissão do Juan — apenas do localStorage
  const juanNoStorage = remuneracaoEquipe.find(r => r.userId === JUAN_USER_ID);
  const juanNome = getNomeUsuario(JUAN_USER_ID);

  // Remuneração dos demais (sem o Juan)
  const outrasRemuneracoes = remuneracaoEquipe.filter(r => r.userId !== JUAN_USER_ID);
  const totalOutrasRemuneracoes = outrasRemuneracoes.reduce((s, r) => s + r.fixo + r.comissao, 0);

  // Indica se há algum dado financeiro registrado neste mês
  const temFinanceiro = lancamentosMes.length > 0 || remuneracaoEquipe.length > 0;

  // ── Desempenho completo por vendedor ────────────────────────────────────────
  // Combina: faturamento/kg + % do escritório, clientes novos, visitas,
  // remuneração (do Financeiro) e os clientes vendidos no mês com valor/kg/qtd. vendas.
  const vendasMesRelatorio = data.vendas.filter(v => vendaDoMes(v.dataEmissao, rel.mes, rel.ano));
  const gruposClientes = agruparClientesPorVendedor(vendasMesRelatorio);
  const blocosVendedores: BlocoVendedorRelatorio[] = [...rel.vendedores]
    .sort((a, b) => b.reais - a.reais)
    .map(v => {
      const grupo = gruposClientes.get(v.userId);
      const sal = salariosMes.find(s => s.userId === v.userId);
      const fixo = sal?.fixo ?? 0;
      const comissao = sal?.comissao ?? 0;
      return {
        userId: v.userId,
        nome: v.nome,
        reais: v.reais,
        kg: v.kg,
        pctReais: rel.faturamentoTotal > 0 ? (v.reais / rel.faturamentoTotal) * 100 : 0,
        pctKg: rel.kgTotal > 0 ? (v.kg / rel.kgTotal) * 100 : 0,
        novosClientes: v.clientes,
        visitas: v.visitas,
        fixo,
        comissao,
        remuneracaoTotal: fixo + comissao,
        clientes: grupo?.clientes ?? [],
      };
    });

  const handleExportarPDF = () => {
    try {
      exportarRelatorioGeralPDF({
        mes: rel.mes,
        ano: rel.ano,
        mesNome: MESES[rel.mes - 1],
        geradoEm: rel.geradoEm,
        faturamentoTotal: rel.faturamentoTotal,
        kgTotal: rel.kgTotal,
        vendedores: blocosVendedores,
      });
      toast.success('PDF gerado com sucesso!');
    } catch {
      toast.error('Erro ao gerar o PDF do relatório.');
    }
  };

  if (loadingRelFin) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando relatório...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5 text-muted-foreground">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Button>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-foreground">
            Relatório — {MESES[rel.mes - 1]} de {rel.ano}
          </h2>
          <p className="text-xs text-muted-foreground">
            Gerado em {new Date(rel.geradoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={handleExportarPDF} className="gap-1.5 shrink-0">
          <FileDown className="w-4 h-4" /> Exportar PDF
        </Button>
      </div>

      {/* KPIs do escritório */}
      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-primary/10">
                <TrendingUp className="w-4 h-4 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Faturamento Total</p>
            </div>
            <p className="text-3xl font-bold text-foreground">{formatCurrency(rel.faturamentoTotal)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-chart-2/10">
                <Package className="w-4 h-4 text-chart-2" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Volume Total</p>
            </div>
            <p className="text-3xl font-bold text-foreground">{formatKg(rel.kgTotal)}</p>
          </CardContent>
        </Card>
      </div>

      {/* ─── Desempenho Completo por Vendedor ─── */}
      {blocosVendedores.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Desempenho Completo por Vendedor</h3>
            <span className="text-xs text-muted-foreground">— participação no faturamento e no volume, clientes, visitas e remuneração</span>
          </div>

          {blocosVendedores.map(v => {
            const user = data.users.find(u => u.id === v.userId);
            return (
              <Card key={v.userId}>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                      {user?.avatar
                        ? <img src={user.avatar} alt={v.nome} className="w-full h-full object-cover" />
                        : <span className="text-primary-foreground font-bold text-xs">{v.nome.charAt(0)}</span>
                      }
                    </div>
                    {v.nome}
                    <span className="ml-auto text-xs font-bold text-primary normal-case">
                      {formatCurrency(v.reais)} · {formatPctRel(v.pctReais)}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pb-4 px-4 space-y-3">
                  {/* Métricas resumidas */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                    <div className="bg-muted/30 rounded-lg p-2.5">
                      <p className="text-xs text-muted-foreground">Faturamento</p>
                      <p className="text-sm font-bold text-foreground">{formatCurrency(v.reais)}</p>
                      <p className="text-xs text-primary">{formatPctRel(v.pctReais)} do total</p>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-2.5">
                      <p className="text-xs text-muted-foreground">Volume</p>
                      <p className="text-sm font-bold text-foreground">{formatKg(v.kg)}</p>
                      <p className="text-xs text-chart-2">{formatPctRel(v.pctKg)} do total</p>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-2.5">
                      <p className="text-xs text-muted-foreground">Clientes novos</p>
                      <p className="text-sm font-bold text-foreground">{v.novosClientes}</p>
                      <p className="text-xs text-muted-foreground">abertos no mês</p>
                    </div>
                    <div className="bg-muted/30 rounded-lg p-2.5">
                      <p className="text-xs text-muted-foreground">Visitas</p>
                      <p className="text-sm font-bold text-foreground">{v.visitas}</p>
                      <p className="text-xs text-muted-foreground">feitas no mês</p>
                    </div>
                    <div className="bg-primary/5 border border-primary/20 rounded-lg p-2.5">
                      <p className="text-xs text-muted-foreground">Remuneração</p>
                      <p className="text-sm font-bold text-primary">{formatCurrency(v.remuneracaoTotal)}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.fixo > 0 || v.comissao > 0
                          ? `Fixo ${formatCurrency(v.fixo)} + Comissão ${formatCurrency(v.comissao)}`
                          : 'não registrada'}
                      </p>
                    </div>
                  </div>

                  {/* Clientes vendidos no mês */}
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Clientes vendidos no mês
                    </p>
                    <div className="overflow-x-auto -mx-1">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="text-left px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Cliente</th>
                            <th className="text-center px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vendas</th>
                            <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quantidade</th>
                            <th className="text-right px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {v.clientes.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="px-3 py-3 text-center text-muted-foreground">
                                Nenhuma venda registrada no período
                              </td>
                            </tr>
                          ) : v.clientes.map(c => (
                            <tr key={c.empresa} className="hover:bg-muted/20 transition-colors">
                              <td className="px-3 py-2.5 text-foreground font-medium">
                                <div className="flex items-center gap-1.5">
                                  <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                                  <span className="truncate max-w-[200px]">{c.empresa}</span>
                                </div>
                              </td>
                              <td className="px-3 py-2.5 text-center text-muted-foreground">{c.vendas}</td>
                              <td className="px-3 py-2.5 text-right text-muted-foreground">{formatKg(c.kg)}</td>
                              <td className="px-3 py-2.5 text-right font-semibold text-foreground">{formatCurrency(c.valor)}</td>
                            </tr>
                          ))}
                        </tbody>
                        {v.clientes.length > 0 && (
                          <tfoot>
                            <tr className="border-t-2 border-border bg-muted/20">
                              <td className="px-3 py-2.5 font-semibold text-foreground">Total do vendedor</td>
                              <td className="px-3 py-2.5 text-center font-semibold text-foreground">
                                {v.clientes.reduce((s, c) => s + c.vendas, 0)}
                              </td>
                              <td className="px-3 py-2.5 text-right font-semibold text-foreground">{formatKg(v.kg)}</td>
                              <td className="px-3 py-2.5 text-right font-bold text-foreground">{formatCurrency(v.reais)}</td>
                            </tr>
                          </tfoot>
                        )}
                      </table>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* ─── Resumo Financeiro do Mês ─── */}
      {temFinanceiro && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Resumo Financeiro do Mês</h3>
          </div>

          {/* KPIs financeiros */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="p-1.5 rounded-lg bg-green-500/10">
                    <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Receita</p>
                </div>
                <p className="text-xl font-bold text-green-700">{formatCurrency(totalReceitas)}</p>
                <p className="text-xs text-muted-foreground mt-1">Lançado no Financeiro</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className="p-1.5 rounded-lg bg-red-500/10">
                    <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Gastos</p>
                </div>
                <p className="text-xl font-bold text-red-500">{formatCurrency(totalDespesas)}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {totalDespesasManuais > 0 && remuneracaoEquipe.length > 0
                    ? 'Despesas + Remunerações'
                    : totalDespesasManuais > 0
                    ? 'Despesas registradas'
                    : 'Remunerações da equipe'}
                </p>
              </CardContent>
            </Card>
            <Card className={`border-2 ${saldoMes >= 0 ? 'border-green-500/40' : 'border-red-500/40'}`}>
              <CardContent className="p-4">
                <div className="flex items-center gap-2 mb-1.5">
                  <div className={`p-1.5 rounded-lg ${saldoMes >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                    <Wallet className={`w-3.5 h-3.5 ${saldoMes >= 0 ? 'text-green-600' : 'text-red-500'}`} />
                  </div>
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">
                    {saldoMes >= 0 ? 'Lucro' : 'Prejuízo'}
                  </p>
                </div>
                <p className={`text-xl font-bold ${saldoMes >= 0 ? 'text-green-700' : 'text-red-500'}`}>
                  {saldoMes >= 0 ? '+' : ''}{formatCurrency(saldoMes)}
                </p>
                <p className="text-xs text-muted-foreground mt-1">Receita − Gastos</p>
              </CardContent>
            </Card>
          </div>

          {/* Comissão/Remuneração do Juan (gestor) — somente se configurada no Financeiro */}
          {juanNoStorage && (
            <Card className="border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-primary" /> Remuneração do {juanNome.split(' ')[0]}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="px-5 py-4 flex items-center justify-between">
                  <div>
                    {juanNoStorage.fixo > 0 && juanNoStorage.comissao > 0 ? (
                      <p className="text-sm text-muted-foreground">
                        Fixo: {formatCurrency(juanNoStorage.fixo)} + Comissão: {formatCurrency(juanNoStorage.comissao)}
                      </p>
                    ) : juanNoStorage.fixo > 0 ? (
                      <p className="text-sm text-muted-foreground">Salário fixo</p>
                    ) : (
                      <p className="text-sm text-muted-foreground">Comissão</p>
                    )}
                  </div>
                  <p className="text-2xl font-bold text-primary">
                    {formatCurrency(juanNoStorage.fixo + juanNoStorage.comissao)}
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Gastos manuais registrados */}
          {despesasManuais.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <TrendingDown className="w-4 h-4 text-red-500" /> Gastos Registrados
                  <span className="ml-auto text-xs font-bold text-red-500 normal-case">
                    Total: {formatCurrency(totalDespesasManuais)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {despesasManuais.map(l => (
                    <div key={l.id} className="flex items-center justify-between px-5 py-3">
                      <div>
                        <p className="text-sm font-medium text-foreground">{l.descricao}</p>
                        <p className="text-xs text-muted-foreground">{l.categoria} · {new Date(l.data + 'T12:00:00').toLocaleDateString('pt-BR')}</p>
                      </div>
                      <p className="text-sm font-bold text-red-500 shrink-0 ml-4">- {formatCurrency(l.valor)}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Remuneração dos demais membros da equipe (vendedores) */}
          {outrasRemuneracoes.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" /> Remuneração da Equipe
                  <span className="ml-auto text-xs font-bold text-foreground normal-case">
                    Total: {formatCurrency(totalOutrasRemuneracoes)}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border">
                  {outrasRemuneracoes.map(s => {
                    const user = data.users.find(u => u.id === s.userId);
                    const isGestor = user?.role === 'gestor';
                    const total = s.fixo + s.comissao;
                    const lucro = s.rendimento - total;
                    return (
                      <div key={s.userId} className="flex items-center gap-3 px-5 py-3.5">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden ${isGestor ? 'bg-chart-2' : 'bg-primary'}`}>
                          {user?.avatar ? (
                            <img src={user.avatar} alt={s.nome} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-white font-bold text-xs">{s.nome.charAt(0)}</span>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-foreground">{s.nome}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                            {s.fixo > 0 && <span className="text-xs text-muted-foreground">Fixo: {formatCurrency(s.fixo)}</span>}
                            {s.comissao > 0 && <span className="text-xs text-green-700">Comissão: {formatCurrency(s.comissao)}</span>}
                            {s.rendimento > 0 && <span className="text-xs text-primary">Rendeu: {formatCurrency(s.rendimento)}</span>}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-foreground">{formatCurrency(total)}</p>
                          <p className="text-xs text-muted-foreground">custo</p>
                          {s.rendimento > 0 && (
                            <p className={`text-xs font-semibold mt-0.5 ${lucro >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                              Lucro: {lucro > 0 ? '+' : ''}{formatCurrency(lucro)}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* Gráfico faturamento por vendedor */}
      {faturamentoData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold">Faturamento por Vendedor</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={faturamentoData} barSize={28}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="faturamento" fill="var(--color-chart-1)" radius={[4, 4, 0, 0]} name="Faturamento" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Tabela por vendedor */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Users className="w-4 h-4 text-primary" /> Desempenho por Vendedor
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vendedor</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Faturamento</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Volume</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Leads</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Clientes</th>
                  <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Visitas</th>
                </tr>
              </thead>
              <tbody>
                {rel.vendedores.sort((a, b) => b.reais - a.reais).map((v, idx) => (
                  <tr key={v.userId} className={`border-b border-border last:border-0 ${idx % 2 === 0 ? '' : 'bg-muted/20'}`}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
                          <span className="text-primary-foreground font-bold text-xs">{v.nome.charAt(0)}</span>
                        </div>
                        <span className="font-medium text-foreground">{v.nome}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-foreground">{formatCurrency(v.reais)}</td>
                    <td className="px-4 py-3.5 text-right text-muted-foreground">{formatKg(v.kg)}</td>
                    <td className="px-4 py-3.5 text-right text-muted-foreground hidden sm:table-cell">{v.leads}</td>
                    <td className="px-4 py-3.5 text-right text-muted-foreground hidden sm:table-cell">{v.clientes}</td>
                    <td className="px-4 py-3.5 text-right text-muted-foreground hidden md:table-cell">{v.visitas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Top 3 clientes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" /> Top 3 Clientes do Mês
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-2">
          {rel.topClientes.map((c, idx) => (
            <div key={c.empresa} className="flex items-center gap-3 p-3 bg-muted/30 rounded-lg">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${
                idx === 0 ? 'bg-yellow-400/20 text-yellow-600' :
                idx === 1 ? 'bg-muted text-muted-foreground' :
                'bg-muted/60 text-muted-foreground'
              }`}>
                {idx + 1}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                  <p className="font-semibold text-foreground text-sm truncate">{c.empresa}</p>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {c.vendedorNome} · {formatKg(c.kg)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <p className="font-bold text-foreground text-sm">{formatCurrency(c.total)}</p>
              </div>
            </div>
          ))}
          {rel.topClientes.length === 0 && (
            <p className="text-muted-foreground text-sm text-center py-4">Nenhuma venda registrada no período</p>
          )}
        </CardContent>
      </Card>

      {/* ─── Movimentação do Funil — oculto para maio/2026 (sistema implantado no final do mês) ─── */}
      {rel.pipeline && (rel.pipeline.novoLead > 0 || rel.pipeline.vendasFechadas > 0) && !(rel.mes === 5 && rel.ano === 2026) && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Movimentação do Funil</h3>
            <span className="text-xs text-muted-foreground">— leads que passaram por cada etapa no mês</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Novo Lead',        value: rel.pipeline.novoLead,         color: 'bg-blue-500/10 text-blue-600 border-blue-200 dark:border-blue-800' },
              { label: 'Identificação',    value: rel.pipeline.identificacao,     color: 'bg-yellow-500/10 text-yellow-600 border-yellow-200 dark:border-yellow-800' },
              { label: 'Qualificado',      value: rel.pipeline.qualificado,       color: 'bg-green-500/10 text-green-600 border-green-200 dark:border-green-800' },
              { label: 'Negociação',       value: rel.pipeline.negociacao,        color: 'bg-orange-500/10 text-orange-600 border-orange-200 dark:border-orange-800' },
              { label: 'Neg. Perdida',     value: rel.pipeline.negociacaoPerdida, color: 'bg-red-500/10 text-red-600 border-red-200 dark:border-red-800' },
              { label: 'Vendas Fechadas',  value: rel.pipeline.vendasFechadas,    color: 'bg-emerald-500/10 text-emerald-700 border-emerald-200 dark:border-emerald-800' },
              { label: 'Clientes Novos',   value: rel.pipeline.clientesNovos,     color: 'bg-primary/10 text-primary border-primary/20' },
            ].map(item => (
              <Card key={item.label} className={`border ${item.color.split(' ').find(c => c.startsWith('border-'))}`}>
                <CardContent className="p-3">
                  <p className={`text-2xl font-bold ${item.color.split(' ').find(c => c.startsWith('text-'))}`}>{item.value}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{item.label}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Funil visual */}
          {rel.pipeline.novoLead > 0 && (
            <Card>
              <CardContent className="pt-4 pb-4 space-y-2">
                {[
                  { label: 'Novo Lead',       value: rel.pipeline.novoLead,         color: 'bg-blue-500' },
                  { label: 'Identificação',   value: rel.pipeline.identificacao,     color: 'bg-yellow-400' },
                  { label: 'Qualificado',     value: rel.pipeline.qualificado,       color: 'bg-green-500' },
                  { label: 'Negociação',      value: rel.pipeline.negociacao,        color: 'bg-orange-500' },
                  { label: 'Vendas Fechadas', value: rel.pipeline.vendasFechadas,    color: 'bg-emerald-600' },
                ].map(item => {
                  const pct = rel.pipeline.novoLead > 0 ? Math.max(4, (item.value / rel.pipeline.novoLead) * 100) : 4;
                  return (
                    <div key={item.label} className="flex items-center gap-3">
                      <span className="text-xs text-muted-foreground w-28 shrink-0">{item.label}</span>
                      <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                        <div
                          className={`h-full ${item.color} rounded-full transition-all flex items-center justify-end pr-2`}
                          style={{ width: `${pct}%` }}
                        >
                          <span className="text-white text-xs font-bold">{item.value}</span>
                        </div>
                      </div>
                      <span className="text-xs text-muted-foreground w-10 text-right shrink-0">
                        {rel.pipeline.novoLead > 0 ? `${Math.round((item.value / rel.pipeline.novoLead) * 100)}%` : '—'}
                      </span>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      {/* ─── Conversão — oculto para maio/2026 ─── */}
      {rel.conversao && rel.pipeline?.novoLead > 0 && !(rel.mes === 5 && rel.ano === 2026) && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Taxas de Conversão</h3>
          </div>
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="space-y-1">
                {[
                  { label: 'Novo Lead → Identificação',   pct: rel.conversao.novoParaIdentificacao,          danger: false },
                  { label: 'Identificação → Qualificado', pct: rel.conversao.identificacaoParaQualificado,   danger: false },
                  { label: 'Qualificado → Negociação',    pct: rel.conversao.qualificadoParaNegociacao,      danger: false },
                  { label: 'Negociação → Venda',          pct: rel.conversao.negociacaoParaVenda,            danger: false },
                  { label: 'Negociação → Perda',          pct: rel.conversao.taxaPerda,                      danger: true  },
                ].map(item => (
                  <div key={item.label} className="flex items-center gap-3 py-1.5">
                    <span className="text-sm text-muted-foreground flex-1 min-w-0 truncate">{item.label}</span>
                    <div className="w-24 h-2 bg-muted rounded-full overflow-hidden shrink-0">
                      <div className={`h-full ${item.danger ? 'bg-destructive' : 'bg-primary'} rounded-full`} style={{ width: `${Math.min(100, item.pct)}%` }} />
                    </div>
                    <span className={`text-sm font-semibold w-12 text-right shrink-0 ${item.danger ? 'text-destructive' : 'text-foreground'}`}>{item.pct}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* ─── Metas do Mês ─── */}
      {rel.metas && (rel.metas.metaReais > 0 || rel.metas.metaKg > 0 || rel.metas.metaVisitas > 0) && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Metas do Mês</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              {
                label: 'Faturamento', icon: <TrendingUp className="w-4 h-4 text-primary" />,
                realizado: rel.metas.realizadoReais, meta: rel.metas.metaReais,
                format: (v: number) => formatCurrency(v), show: rel.metas.metaReais > 0,
              },
              {
                label: 'Volume (kg)', icon: <Package className="w-4 h-4 text-chart-2" />,
                realizado: rel.metas.realizadoKg, meta: rel.metas.metaKg,
                format: (v: number) => `${v.toLocaleString('pt-BR')} kg`, show: rel.metas.metaKg > 0,
              },
              {
                label: 'Visitas', icon: <CalendarDays className="w-4 h-4 text-orange-500" />,
                realizado: rel.metas.realizadoVisitas, meta: rel.metas.metaVisitas,
                format: (v: number) => `${v}`, show: rel.metas.metaVisitas > 0,
              },
              {
                label: 'Leads Criados', icon: <UserPlus className="w-4 h-4 text-blue-500" />,
                realizado: rel.metas.realizadoLeads, meta: rel.metas.metaLeads,
                format: (v: number) => `${v}`, show: rel.metas.metaLeads > 0,
              },
            ].filter(m => m.show).map(m => {
              const pct = m.meta > 0 ? Math.min(100, Math.round((m.realizado / m.meta) * 100)) : 0;
              const atingido = m.realizado >= m.meta;
              return (
                <Card key={m.label}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-3">
                      {m.icon}
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{m.label}</p>
                      {atingido && <span className="ml-auto text-xs font-bold text-emerald-600 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Meta atingida</span>}
                    </div>
                    <div className="flex items-end justify-between mb-2">
                      <p className="text-xl font-bold text-foreground">{m.format(m.realizado)}</p>
                      <p className="text-xs text-muted-foreground">meta: {m.format(m.meta)}</p>
                    </div>
                    <Progress value={pct} className="h-2" />
                    <p className="text-xs text-muted-foreground mt-1 text-right">{pct}% da meta</p>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Metas por Vendedor ─── */}
      {rel.metasPorVendedor && rel.metasPorVendedor.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Metas por Vendedor</h3>
          </div>
          <div className="space-y-4">
            {rel.metasPorVendedor.map(mv => {
              const user = data.users.find(u => u.id === mv.userId);
              const metricas = [
                { label: 'Faturamento', realizado: mv.realizadoReais, meta: mv.metaReais, format: (v: number) => formatCurrency(v), show: mv.metaReais > 0 },
                { label: 'Volume (kg)', realizado: mv.realizadoKg, meta: mv.metaKg, format: (v: number) => formatKg(v), show: mv.metaKg > 0 },
                { label: 'Novos Clientes', realizado: mv.realizadoClientes, meta: mv.metaClientes, format: (v: number) => `${v}`, show: mv.metaClientes > 0 },
                { label: 'Leads Qualificados', realizado: mv.realizadoLeads, meta: mv.metaLeads, format: (v: number) => `${v}`, show: mv.metaLeads > 0 },
                { label: 'Visitas', realizado: mv.realizadoVisitas, meta: mv.metaVisitas, format: (v: number) => `${v}`, show: mv.metaVisitas > 0 },
                { label: 'Cotações', realizado: mv.realizadoCotacoes, meta: mv.metaCotacoes, format: (v: number) => `${v}`, show: mv.metaCotacoes > 0 },
              ].filter(m => m.show);
              return (
                <Card key={mv.userId}>
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                      <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                        {user?.avatar
                          ? <img src={user.avatar} alt={mv.nome} className="w-full h-full object-cover" />
                          : <span className="text-primary-foreground font-bold text-xs">{mv.nome.charAt(0)}</span>
                        }
                      </div>
                      {mv.nome}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {metricas.map(m => {
                        const p = m.meta > 0 ? Math.min(100, Math.round((m.realizado / m.meta) * 100)) : 0;
                        const atingido = m.realizado >= m.meta;
                        return (
                          <div key={m.label} className="bg-muted/30 rounded-lg p-3">
                            <p className="text-xs text-muted-foreground mb-1">{m.label}</p>
                            <p className="text-base font-bold text-foreground">{m.format(m.realizado)}</p>
                            <p className="text-xs text-muted-foreground">meta: {m.format(m.meta)}</p>
                            <Progress value={p} className="mt-2 h-1.5" />
                            <p className={`text-xs mt-1 font-medium ${atingido ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                              {atingido ? '✓ Meta atingida' : `${p}%`}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Produtividade por Vendedor — oculto para maio/2026 ─── */}
      {rel.vendedores.length > 0 && rel.vendedores.some(v => v.novoLead > 0 || v.negociacao > 0) && !(rel.mes === 5 && rel.ano === 2026) && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Produtividade por Vendedor</h3>
          </div>

          {/* Tabela de volumes por etapa */}
          <Card>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vendedor</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-blue-600 uppercase tracking-wide">Novo Lead</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-yellow-600 uppercase tracking-wide hidden sm:table-cell">Identificação</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-green-600 uppercase tracking-wide">Qualificado</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-orange-600 uppercase tracking-wide">Negociação</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-red-500 uppercase tracking-wide hidden md:table-cell">Perdas</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-emerald-700 uppercase tracking-wide">Vendas</th>
                      <th className="text-center px-3 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Visitas</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rel.vendedores.map((v, idx) => (
                      <tr key={v.userId} className={`border-b border-border last:border-0 ${idx % 2 === 0 ? '' : 'bg-muted/20'}`}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shrink-0">
                              <span className="text-primary-foreground font-bold text-xs">{v.nome.charAt(0)}</span>
                            </div>
                            <span className="font-medium text-foreground text-xs">{v.nome.split(' ')[0]}</span>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-center text-blue-600 font-semibold">{v.novoLead ?? 0}</td>
                        <td className="px-3 py-3 text-center text-yellow-600 font-semibold hidden sm:table-cell">{v.identificacao ?? 0}</td>
                        <td className="px-3 py-3 text-center text-green-600 font-semibold">{v.qualificado ?? 0}</td>
                        <td className="px-3 py-3 text-center text-orange-600 font-semibold">{v.negociacao ?? 0}</td>
                        <td className="px-3 py-3 text-center text-red-500 font-semibold hidden md:table-cell">{v.negociacaoPerdida ?? 0}</td>
                        <td className="px-3 py-3 text-center text-emerald-700 font-semibold">{v.vendasFechadas ?? 0}</td>
                        <td className="px-3 py-3 text-center text-muted-foreground hidden sm:table-cell">{v.visitas}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {/* Cards de taxas de conversão individuais */}
          <div className="space-y-3">
            {rel.vendedores.filter((v: RelatorioVendedor) => (v.novoLead ?? 0) > 0).map((v: RelatorioVendedor) => {
              const pctV = (n: number, d: number) => d > 0 ? Math.round((n / d) * 1000) / 10 : 0;
              const nl  = v.novoLead        ?? 0;
              const id  = v.identificacao   ?? 0;
              const ql  = v.qualificado     ?? 0;
              const ng  = v.negociacao      ?? 0;
              const pd  = v.negociacaoPerdida ?? 0;
              const vd  = v.vendasFechadas  ?? 0;

              const taxas = [
                { label: 'Novo Lead → Identificação',   valor: pctV(id, nl),  cor: 'text-blue-600',    bg: 'bg-blue-500/10',    danger: false },
                { label: 'Identificação → Qualificado', valor: pctV(ql, id),  cor: 'text-yellow-600',  bg: 'bg-yellow-500/10',  danger: false },
                { label: 'Qualificado → Negociação',    valor: pctV(ng, ql),  cor: 'text-orange-600',  bg: 'bg-orange-500/10',  danger: false },
                { label: 'Negociação → Venda',          valor: pctV(vd, ng),  cor: 'text-emerald-700', bg: 'bg-emerald-500/10', danger: false },
                { label: 'Negociação → Perda',          valor: pctV(pd, ng),  cor: 'text-red-500',     bg: 'bg-red-500/10',     danger: true  },
              ];

              const user = data.users.find(u => u.id === v.userId);

              return (
                <Card key={v.userId} className="border-border">
                  <CardHeader className="pb-2 pt-4 px-4">
                    <CardTitle className="text-xs font-semibold flex items-center gap-2 text-foreground">
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                        {user?.avatar
                          ? <img src={user.avatar} alt={v.nome} className="w-full h-full object-cover" />
                          : <span className="text-primary-foreground font-bold text-xs">{v.nome.charAt(0)}</span>
                        }
                      </div>
                      Taxas de Conversão — {v.nome}
                      <span className="ml-auto text-muted-foreground font-normal">{nl} leads · {vd} vendas</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pb-4 px-4">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {taxas.map(t => (
                        <div key={t.label} className={`rounded-lg p-2.5 ${t.bg} text-center`}>
                          <p className={`text-lg font-bold ${t.cor}`}>{t.valor}%</p>
                          <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{t.label}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── Gastos dos Vendedores ─── */}
      {rel.gastosVendedores && rel.gastosVendedores.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <CircleDollarSign className="w-4 h-4 text-primary" />
            <h3 className="text-sm font-semibold text-foreground">Gastos dos Vendedores</h3>
            <span className="ml-auto text-xs font-semibold text-foreground">
              Total: {rel.gastosVendedores.reduce((s, g) => s + g.totalGastos, 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>
          <div className="space-y-3">
            {rel.gastosVendedores.map(gv => (
              <Card key={gv.userId}>
                <CardHeader className="pb-2 pt-4 px-4">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0">
                      <span className="text-primary-foreground font-bold text-xs">{gv.nome.charAt(0)}</span>
                    </div>
                    {gv.nome}
                    <span className="ml-auto text-sm font-bold text-foreground">
                      {gv.totalGastos.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-t border-b border-border bg-muted/30">
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Data</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tipo</th>
                        <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor</th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden sm:table-cell">Observação</th>
                        <th className="px-4 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Comp.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {gv.gastos.map(g => (
                        <tr key={g.id} className="hover:bg-muted/20 transition-colors">
                          <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                            {new Date(g.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                          </td>
                          <td className="px-4 py-2.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                              {g.tipo_gasto}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-right font-semibold text-foreground whitespace-nowrap">
                            {Number(g.valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </td>
                          <td className="px-4 py-2.5 text-muted-foreground hidden sm:table-cell max-w-xs">
                            <span className="truncate block">{g.observacao || '—'}</span>
                          </td>
                          <td className="px-4 py-2.5 text-center">
                            {g.comprovante_url ? (
                              <button
                                onClick={() => { setComprovanteModalUrl(g.comprovante_url); setComprovanteModalNome(g.comprovante_nome); }}
                                className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                Ver
                              </button>
                            ) : (
                              <span className="text-xs text-muted-foreground">—</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modal Comprovante - RelatorioViewer */}
      <Dialog open={!!comprovanteModalUrl} onOpenChange={open => { if (!open) { setComprovanteModalUrl(null); setComprovanteModalNome(null); } }}>
        <DialogContent className="max-w-2xl w-full">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              {comprovanteModalNome || 'Comprovante'}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2 flex flex-col items-center gap-4">
            {comprovanteModalUrl && (() => {
              const isPdf = comprovanteModalUrl.toLowerCase().includes('.pdf') || comprovanteModalUrl.toLowerCase().includes('application/pdf');
              return isPdf ? (
                <iframe
                  src={comprovanteModalUrl}
                  className="w-full rounded border"
                  style={{ height: '70vh' }}
                  title="Comprovante PDF"
                />
              ) : (
                <img
                  src={comprovanteModalUrl}
                  alt="Comprovante"
                  className="max-w-full max-h-[70vh] rounded object-contain border"
                />
              );
            })()}
            <a
              href={comprovanteModalUrl ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir em nova aba
            </a>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Tipos financeiros ────────────────────────────────────────────────────────
interface MesPublicado {
  id: string;
  mesChave: string;
  mes: number;
  ano: number;
  totalReceitas: number;
  totalDespesas: number;
  saldo: number;
  publicadoEm: string;
}

interface LancamentoFinanceiro {
  id: string;
  tipo: 'receita' | 'despesa';
  categoria: string;
  descricao: string;
  valor: number;
  data: string;
}

const CATEGORIAS_RECEITA = ['Comissão', 'Bônus', 'Outros'];
const CATEGORIAS_DESPESA = ['Aluguel', 'Salários', 'Marketing', 'Operacional', 'Impostos', 'Outros'];

const FINANCEIRO_SENHA = '56969826899';
const SENHA_RELATORIOS_GERAIS = '56969826899';
const SENHA_RELATORIOS_PESSOAIS = '56969826899';

// ID do Juan — caixa da empresa (recebe todas as comissões e arca com as despesas)
const JUAN_USER_ID = '1';

interface SalarioVendedor {
  userId: string;
  fixo: number;
  comissao: number;
  rendimento: number;
  mesComissao: string; // "YYYY-MM"
}

interface PagamentoStatus {
  userId: string;
  mes: string; // "YYYY-MM"
  pago: boolean;
}

// ─── Comissão do Mês + Caixa da Empresa ───────────────────────────────────────
function ComissaoMesTab({ mesChave, onAtualizado }: { mesChave: string; onAtualizado?: () => void }) {
  const { data } = useApp();
  const vendedores = data.users.filter(u => u.role === 'vendedor');

  const [loading, setLoading] = useState(true);
  const [comissaoTotal, setComissaoTotal] = useState('');
  const [planilhaUrl, setPlanilhaUrl] = useState<string | null>(null);
  const [planilhaNome, setPlanilhaNome] = useState<string | null>(null);
  // comissão por vendedor (userId -> valor string)
  const [comissaoVend, setComissaoVend] = useState<Record<string, string>>({});
  // despesas do mês (para o caixa)
  const [despesasMes, setDespesasMes] = useState<LancamentoFinanceiro[]>([]);
  const [sobraLancadaValor, setSobraLancadaValor] = useState(0);
  const [salvando, setSalvando] = useState(false);
  const [uploading, setUploading] = useState(false);

  // ── Mapeamento de empresas por vendedor + interpretação por IA ─────────────
  const [fileObj, setFileObj] = useState<File | null>(null);
  const [mapeamentoTexto, setMapeamentoTexto] = useState('');
  const [interpretando, setInterpretando] = useState(false);
  const [resultadoIA, setResultadoIA] = useState<ResultadoComissaoIA | null>(null);

  // Form de gasto rápido
  const [gastoForm, setGastoForm] = useState({
    data: new Date().toISOString().slice(0, 10),
    categoria: 'Operacional',
    descricao: '',
    valor: '',
  });
  const [salvandoGasto, setSalvandoGasto] = useState(false);

  const carregar = async () => {
    setLoading(true);
    try {
      const inicioMes = `${mesChave}-01`;
      const [y, m] = mesChave.split('-').map(Number);
      const fimMes = m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`;

      const [{ data: comRow }, { data: salRows }, { data: lancRows }] = await Promise.all([
        supabase.from('financeiro_comissao_mes').select('*').eq('mes_chave', mesChave).maybeSingle(),
        supabase.from('financeiro_salarios').select('*').eq('mes_comissao', mesChave),
        supabase.from('financeiro_lancamentos').select('*').gte('data', inicioMes).lt('data', fimMes),
      ]);

      setComissaoTotal(comRow?.comissao_total ? String(comRow.comissao_total) : '');
      setPlanilhaUrl((comRow?.planilha_url as string) || null);
      setPlanilhaNome((comRow?.planilha_nome as string) || null);

      const mapa: Record<string, string> = {};
      (salRows || []).forEach(r => {
        const v = Number(r.comissao ?? 0);
        if (v > 0) mapa[r.user_id as string] = String(v);
      });
      setComissaoVend(mapa);

      const lancs = (lancRows || []).map(r => ({
        id: r.id as string,
        tipo: r.tipo as 'receita' | 'despesa',
        categoria: r.categoria as string,
        descricao: r.descricao as string,
        valor: Number(r.valor),
        data: r.data as string,
      }));
      setDespesasMes(lancs.filter(l => l.tipo === 'despesa'));

      const sobraLanc = lancs.find(l => l.id === `comissao-caixa-${mesChave}`);
      setSobraLancadaValor(sobraLanc?.valor ?? 0);
    } catch (err) {
      console.error('Erro ao carregar comissão do mês:', err);
      toast.error('Erro ao carregar comissão do mês');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { carregar(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [mesChave]);

  const totalComissaoNum = parseFloat(comissaoTotal.replace(',', '.')) || 0;
  const comissaoVendedoresNum = vendedores.reduce((s, v) => s + (parseFloat((comissaoVend[v.id] || '').replace(',', '.')) || 0), 0);
  const sobraCaixa = Math.max(0, totalComissaoNum - comissaoVendedoresNum);
  const totalDespesas = despesasMes.reduce((s, l) => s + l.valor, 0);
  const caixaEmpresa = sobraCaixa - totalDespesas;

  const salvarComissaoTotal = async () => {
    setSalvando(true);
    try {
      const { error } = await supabase.from('financeiro_comissao_mes').upsert({
        mes_chave: mesChave,
        comissao_total: totalComissaoNum,
        planilha_url: planilhaUrl,
        planilha_nome: planilhaNome,
        atualizado_em: new Date().toISOString(),
      }, { onConflict: 'mes_chave' });
      if (error) throw error;
      toast.success('Comissão total do mês salva!');
      onAtualizado?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar comissão';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  const salvarComissaoVendedor = async (userId: string) => {
    const valor = parseFloat((comissaoVend[userId] || '').replace(',', '.')) || 0;
    try {
      // preserva fixo/rendimento existente
      const { data: existente } = await supabase
        .from('financeiro_salarios').select('fixo, rendimento').eq('user_id', userId).eq('mes_comissao', mesChave).maybeSingle();
      const { error } = await supabase.from('financeiro_salarios').upsert({
        user_id: userId,
        mes_comissao: mesChave,
        fixo: Number(existente?.fixo ?? 0),
        comissao: valor,
        rendimento: Number(existente?.rendimento ?? 0),
      }, { onConflict: 'user_id,mes_comissao' });
      if (error) throw error;
      toast.success('Comissão do vendedor atualizada!');
      onAtualizado?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar comissão do vendedor';
      toast.error(msg);
    }
  };

  const handleUploadPlanilha = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const ext = file.name.split('.').pop();
      const nomeArquivo = `${mesChave}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from('planilhas-comissao')
        .upload(nomeArquivo, file, { upsert: false });
      if (upErr) throw upErr;
      const { data: urlData } = supabase.storage.from('planilhas-comissao').getPublicUrl(nomeArquivo);
      const url = urlData.publicUrl;
      const nome = file.name;

      const { error } = await supabase.from('financeiro_comissao_mes').upsert({
        mes_chave: mesChave,
        comissao_total: totalComissaoNum,
        planilha_url: url,
        planilha_nome: nome,
        atualizado_em: new Date().toISOString(),
      }, { onConflict: 'mes_chave' });
      if (error) throw error;

      setPlanilhaUrl(url);
      setPlanilhaNome(nome);
      setFileObj(file);
      setResultadoIA(null);
      toast.success('Planilha anexada com sucesso!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao anexar planilha';
      toast.error(msg);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const removerPlanilha = async () => {
    try {
      const { error } = await supabase.from('financeiro_comissao_mes').update({
        planilha_url: null, planilha_nome: null, atualizado_em: new Date().toISOString(),
      }).eq('mes_chave', mesChave);
      if (error) throw error;
      setPlanilhaUrl(null);
      setPlanilhaNome(null);
      setFileObj(null);
      setResultadoIA(null);
      toast.success('Planilha removida.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao remover planilha';
      toast.error(msg);
    }
  };

  const obterTextoPlanilha = async (): Promise<string | null> => {
    // 1) Tenta o arquivo que ainda está em memória (mais rápido e confiável)
    if (fileObj) {
      try {
        const { texto } = await arquivoParaTexto(fileObj);
        if (texto.trim()) return texto;
      } catch { /* tenta via URL abaixo */ }
    }
    // 2) Senão, baixa a planilha do storage (ex.: recarregou a página)
    if (planilhaUrl) {
      try {
        const resp = await fetch(planilhaUrl);
        if (!resp.ok) return null;
        const blob = await resp.blob();
        const nomeArq = planilhaNome || 'planilha.csv';
        const file = new File([blob], nomeArq, { type: blob.type || 'application/octet-stream' });
        const { texto } = await arquivoParaTexto(file);
        setFileObj(file);
        return texto.trim() ? texto : null;
      } catch {
        return null;
      }
    }
    return null;
  };

  const interpretarComissao = async () => {
    if (!mapeamentoTexto.trim()) {
      toast.error('Cole a lista informando quais empresas são de cada vendedor.');
      return;
    }
    if (!planilhaUrl && !fileObj) {
      toast.error('Anexe a planilha de comissão do mês antes de interpretar.');
      return;
    }
    if (!iaDisponivel()) {
      toast.error('Configure a chave da IA (OpenAI) para interpretar a planilha.');
      return;
    }
    setInterpretando(true);
    setResultadoIA(null);
    try {
      const texto = await obterTextoPlanilha();
      if (!texto || !texto.trim()) {
        toast.error('Não consegui ler o conteúdo da planilha. Reanexe o arquivo.');
        return;
      }
      const res = await interpretarComissaoPorVendedor(texto, mapeamentoTexto);
      setResultadoIA(res);

      // Preenche a comissão total
      setComissaoTotal(res.comissaoTotal > 0 ? String(res.comissaoTotal) : comissaoTotal);

      // Casa o resultado da IA com os vendedores do CRM (por nome) e preenche a comissão de cada um
      const novosValores: Record<string, string> = { ...comissaoVend };
      let casados = 0;
      res.vendedores.forEach(rv => {
        const vend = vendedores.find(v =>
          v.name.trim().toLowerCase() === rv.nome.trim().toLowerCase() ||
          v.name.trim().toLowerCase().startsWith(rv.nome.trim().toLowerCase()) ||
          rv.nome.trim().toLowerCase().startsWith(v.name.trim().toLowerCase()),
        );
        if (vend) {
          novosValores[vend.id] = String(rv.comissao);
          casados++;
        }
      });
      setComissaoVend(novosValores);

      if (casados === 0) {
        toast('A IA leu a planilha, mas não casou os nomes com os vendedores do CRM. Confira os nomes.', {
          description: 'Você pode ajustar a comissão manualmente abaixo.',
        });
      } else {
        toast.success(`Comissão separada por vendedor! ${casados} vendedor(es) preenchido(s).`);
      }
      onAtualizado?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao interpretar a planilha';
      if (msg === 'NO_KEY') {
        toast.error('Configure a chave da IA (OpenAI) para usar esta função.');
      } else {
        toast.error(msg.startsWith('IA_ERROR_') ? 'A IA retornou um erro. Tente novamente.' : msg);
      }
    } finally {
      setInterpretando(false);
    }
  };

  const lancarSobraReceita = async () => {
    if (sobraCaixa <= 0) {
      toast.error('Não há sobra de comissão para lançar (verifique a comissão total e as comissões dos vendedores).');
      return;
    }
    const lancId = `comissao-caixa-${mesChave}`;
    try {
      // remove se já existir e recria com o valor atual
      await supabase.from('financeiro_lancamentos').delete().eq('id', lancId);
      const { error } = await supabase.from('financeiro_lancamentos').insert({
        id: lancId,
        tipo: 'receita',
        categoria: 'Comissão',
        descricao: `Sobra de comissão — caixa da empresa (${MESES[parseInt(mesChave.split('-')[1]) - 1]}/${mesChave.split('-')[0]})`,
        valor: sobraCaixa,
        data: `${mesChave}-28`,
      });
      if (error) throw error;
      toast.success('Sobra lançada como receita do caixa!');
      onAtualizado?.();
      carregar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao lançar sobra';
      toast.error(msg);
    }
  };

  const registrarGasto = async () => {
    if (!gastoForm.valor || !gastoForm.categoria) {
      toast.error('Preencha a categoria e o valor do gasto.');
      return;
    }
    const valor = parseFloat(gastoForm.valor.replace(',', '.'));
    if (isNaN(valor) || valor <= 0) {
      toast.error('Informe um valor válido.');
      return;
    }
    setSalvandoGasto(true);
    try {
      const { error } = await supabase.from('financeiro_lancamentos').insert({
        id: `gasto-${Date.now()}`,
        tipo: 'despesa',
        categoria: gastoForm.categoria,
        descricao: gastoForm.descricao.trim() || gastoForm.categoria,
        valor,
        data: gastoForm.data,
      });
      if (error) throw error;
      toast.success('Gasto registrado e descontado do caixa!');
      setGastoForm({ data: new Date().toISOString().slice(0, 10), categoria: 'Operacional', descricao: '', valor: '' });
      onAtualizado?.();
      carregar();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao registrar gasto';
      toast.error(msg);
    } finally {
      setSalvandoGasto(false);
    }
  };

  // Atribuir cliente a um vendedor
  const atribuirCliente = async (clienteId: string, vendedorId: string) => {
    try {
      const { error } = await supabase.from('clientes').update({ vendedor_responsavel: vendedorId || null }).eq('id', clienteId);
      if (error) throw error;
      toast.success('Cliente atribuído ao vendedor!');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao atribuir cliente';
      toast.error(msg);
    }
  };

  const [numMes, anoMes] = mesChave.split('-').map(Number);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho do mês */}
      <div className="flex items-center gap-2">
        <CircleDollarSign className="w-4 h-4 text-primary" />
        <h3 className="text-sm font-semibold text-foreground">Comissão &amp; Caixa — {MESES[numMes - 1]} de {anoMes}</h3>
      </div>

      {/* ── Comissão do Mês ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-primary" /> Comissão do Mês
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Planilha */}
          <div className="space-y-2">
            <Label className="text-xs">Planilha de comissão do mês</Label>
            {planilhaUrl ? (
              <div className="flex items-center justify-between gap-3 bg-muted/40 rounded-lg px-3 py-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Paperclip className="w-4 h-4 text-primary shrink-0" />
                  <a href={planilhaUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-primary hover:underline truncate">
                    {planilhaNome || 'Abrir planilha'}
                  </a>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a href={planilhaUrl} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground"><Download className="w-4 h-4" /></a>
                  <button onClick={removerPlanilha} className="text-destructive hover:opacity-80"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
            ) : (
              <label className={`flex items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg py-4 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-colors ${uploading ? 'opacity-60 pointer-events-none' : ''}`}>
                {uploading ? (
                  <><div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" /> Enviando...</>
                ) : (
                  <><Upload className="w-4 h-4 text-muted-foreground" /> <span className="text-sm text-muted-foreground">Anexar planilha (Excel, PDF ou CSV)</span></>
                )}
                <input type="file" accept=".xlsx,.xls,.csv,.pdf,image/*" className="hidden" onChange={handleUploadPlanilha} disabled={uploading} />
              </label>
            )}
          </div>

          {/* ── Interpretar comissão por vendedor (IA) ── */}
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-primary shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-foreground">Interpretar comissão por vendedor (IA)</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Os nomes da planilha podem ser diferentes dos do CRM. Cole abaixo quais empresas (com os nomes que constam <span className="font-medium">na planilha</span>) são de cada vendedor, e a IA separa a comissão de cada um automaticamente.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Empresas por vendedor (uma lista por vendedor)</Label>
              <textarea
                value={mapeamentoTexto}
                onChange={e => setMapeamentoTexto(e.target.value)}
                rows={6}
                placeholder={`Clientes Juan\ncbs\naguia plast\n\nClientes Gian Luca\nral plast\n...`}
                className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-primary/30 resize-y"
              />
              <p className="text-xs text-muted-foreground">
                Ex.: comece um grupo com “Clientes [nome do vendedor]” e, nas linhas seguintes, uma empresa por linha.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              <Button size="sm" onClick={interpretarComissao} disabled={interpretando || !planilhaUrl} className="gap-1.5">
                {interpretando
                  ? <><div className="w-3.5 h-3.5 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" /> Interpretando...</>
                  : <><Sparkles className="w-3.5 h-3.5" /> Interpretar e separar comissão</>}
              </Button>
              {!iaDisponivel() && (
                <span className="text-xs text-amber-600 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> Configure a chave da IA (OpenAI) para usar esta função.
                </span>
              )}
              {!planilhaUrl && (
                <span className="text-xs text-muted-foreground">Anexe a planilha primeiro.</span>
              )}
            </div>

            {resultadoIA && (
              <div className="space-y-2 pt-2 border-t border-border">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Resultado da IA — comissão total: {formatCurrency(resultadoIA.comissaoTotal)}
                </p>
                <div className="space-y-1.5">
                  {resultadoIA.vendedores.map((rv, i) => (
                    <div key={i} className="flex items-center gap-2 text-sm bg-background rounded-lg px-3 py-2 border border-border">
                      <span className="font-semibold text-foreground w-32 shrink-0 truncate">{rv.nome}</span>
                      <span className="text-xs text-muted-foreground flex-1 min-w-0 truncate">
                        {rv.empresas.length} {rv.empresas.length === 1 ? 'empresa' : 'empresas'}{rv.empresas.length > 0 ? `: ${rv.empresas.join(', ')}` : ''}
                      </span>
                      <span className="font-bold text-primary shrink-0">{formatCurrency(rv.comissao)}</span>
                    </div>
                  ))}
                </div>
                {resultadoIA.naoIdentificados.length > 0 && (
                  <p className="text-xs text-amber-600">
                    Empresas na planilha sem vendedor informado: {resultadoIA.naoIdentificados.join(', ')}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Comissão total */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Comissão total do mês (R$)</Label>
              <Input
                type="number" min="0" step="0.01" placeholder="Ex: 5000"
                value={comissaoTotal}
                onChange={e => setComissaoTotal(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Valor total de comissão do mês (conforme a planilha)</p>
            </div>
            <div className="flex items-end">
              <Button size="sm" onClick={salvarComissaoTotal} disabled={salvando} className="gap-1.5">
                <CheckCircle2 className="w-4 h-4" /> Salvar comissão total
              </Button>
            </div>
          </div>

          {/* Comissão por vendedor */}
          <div>
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
              Comissão que cada vendedor recebe
            </p>
            {vendedores.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nenhum vendedor cadastrado.</p>
            ) : (
              <div className="space-y-2">
                {vendedores.map(v => (
                  <div key={v.id} className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                      {v.avatar
                        ? <img src={v.avatar} alt={v.name} className="w-full h-full object-cover" />
                        : <span className="text-primary-foreground font-bold text-xs">{v.name.charAt(0)}</span>}
                    </div>
                    <span className="text-sm font-medium text-foreground flex-1 truncate">{v.name}</span>
                    <Input
                      type="number" min="0" step="0.01" placeholder="0,00"
                      value={comissaoVend[v.id] || ''}
                      onChange={e => setComissaoVend(s => ({ ...s, [v.id]: e.target.value }))}
                      className="w-32"
                    />
                    <Button size="sm" variant="outline" onClick={() => salvarComissaoVendedor(v.id)}>Salvar</Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Resumo sobra pro caixa */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-border">
            <div className="bg-muted/30 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Comissão total</p>
              <p className="text-sm font-bold text-foreground">{formatCurrency(totalComissaoNum)}</p>
            </div>
            <div className="bg-muted/30 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Pago aos vendedores</p>
              <p className="text-sm font-bold text-red-500">- {formatCurrency(comissaoVendedoresNum)}</p>
            </div>
            <div className="bg-primary/5 border border-primary/20 rounded-lg p-3">
              <p className="text-xs text-muted-foreground">Sobra pro caixa</p>
              <p className="text-sm font-bold text-primary">{formatCurrency(sobraCaixa)}</p>
            </div>
            <div className="flex items-end">
              <Button size="sm" variant="outline" onClick={lancarSobraReceita} className="gap-1.5 border-primary/40 text-primary hover:bg-primary/5">
                <TrendingUp className="w-4 h-4" /> Lançar sobra como receita
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Caixa da Empresa ── */}
      <Card className={`border-2 ${caixaEmpresa >= 0 ? 'border-green-500/40' : 'border-red-500/40'}`}>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" /> Caixa da Empresa
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-green-500/10 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1"><TrendingUp className="w-3.5 h-3.5 text-green-600" /><p className="text-xs text-muted-foreground">Sobra (receita)</p></div>
              <p className="text-lg font-bold text-green-700">{formatCurrency(sobraCaixa)}</p>
              {sobraLancadaValor > 0 && <p className="text-xs text-muted-foreground">já lançada: {formatCurrency(sobraLancadaValor)}</p>}
            </div>
            <div className="bg-red-500/10 rounded-lg p-3">
              <div className="flex items-center gap-1.5 mb-1"><TrendingDown className="w-3.5 h-3.5 text-red-500" /><p className="text-xs text-muted-foreground">Gastos do mês</p></div>
              <p className="text-lg font-bold text-red-500">- {formatCurrency(totalDespesas)}</p>
              <p className="text-xs text-muted-foreground">{despesasMes.length} registro(s)</p>
            </div>
            <div className={`${caixaEmpresa >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'} rounded-lg p-3`}>
              <div className="flex items-center gap-1.5 mb-1"><Wallet className="w-3.5 h-3.5 text-primary" /><p className="text-xs text-muted-foreground">Caixa atual</p></div>
              <p className={`text-lg font-bold ${caixaEmpresa >= 0 ? 'text-green-700' : 'text-red-500'}`}>
                {caixaEmpresa >= 0 ? '+' : ''}{formatCurrency(caixaEmpresa)}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ── Registrar Gasto ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Receipt className="w-4 h-4 text-primary" /> Registrar Gasto
            <span className="ml-auto text-xs font-normal text-muted-foreground">desconta do caixa da empresa</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <Input type="date" value={gastoForm.data} onChange={e => setGastoForm(f => ({ ...f, data: e.target.value }))} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Categoria</Label>
              <Select value={gastoForm.categoria} onValueChange={v => setGastoForm(f => ({ ...f, categoria: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIAS_DESPESA.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs">Descrição</Label>
              <Input placeholder="Ex: Conta de luz" value={gastoForm.descricao} onChange={e => setGastoForm(f => ({ ...f, descricao: e.target.value }))} />
            </div>
          </div>
          <div className="flex items-end gap-3">
            <div className="space-y-1 flex-1 sm:max-w-[200px]">
              <Label className="text-xs">Valor (R$)</Label>
              <Input type="number" min="0" step="0.01" placeholder="0,00" value={gastoForm.valor} onChange={e => setGastoForm(f => ({ ...f, valor: e.target.value }))} />
            </div>
            <Button onClick={registrarGasto} disabled={salvandoGasto} className="gap-1.5">
              {salvandoGasto ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />} Registrar gasto
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* ── Clientes por Vendedor ── */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-primary" /> Clientes por Vendedor
            <span className="ml-auto text-xs font-normal text-muted-foreground">{data.clientes.length} clientes</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {data.clientes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhum cliente cadastrado.</p>
          ) : (
            <div className="max-h-80 overflow-y-auto divide-y divide-border">
              {data.clientes.map(c => {
                const responsavel = data.users.find(u => u.id === c.responsavelId);
                return (
                  <div key={c.id} className="flex items-center gap-3 px-4 py-2.5">
                    <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="text-sm font-medium text-foreground truncate flex-1 min-w-0">{c.empresa}</span>
                    <Select
                      value={c.responsavelId || 'nenhum'}
                      onValueChange={v => atribuirCliente(c.id, v === 'nenhum' ? '' : v)}
                    >
                      <SelectTrigger className="w-48 h-8 text-xs"><SelectValue placeholder="Sem vendedor" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nenhum">Sem vendedor</SelectItem>
                        {vendedores.map(v => <SelectItem key={v.id} value={v.id}>{v.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <span className="text-xs text-muted-foreground w-28 text-right shrink-0 hidden sm:block">{responsavel?.name || '—'}</span>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Componente Financeiro ─────────────────────────────────────────────────────
function FinanceiroTab({
  onPublicar,
  mesChaveControlado,
  setMesChaveControlado,
  refreshSignal,
}: {
  onPublicar?: () => void;
  mesChaveControlado?: string;
  setMesChaveControlado?: (m: string) => void;
  refreshSignal?: number;
} = {}) {
  const { data } = useApp();
  const vendedores = data.users.filter(u => u.role === 'vendedor');

  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [salarios, setSalariosState] = useState<SalarioVendedor[]>([]);
  const [pagamentos, setPagamentosState] = useState<PagamentoStatus[]>([]);
  const [loadingFin, setLoadingFin] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState({
    tipo: 'receita' as 'receita' | 'despesa',
    categoria: '',
    descricao: '',
    valor: '',
    data: new Date().toISOString().slice(0, 10),
  });
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [filtroMesInterno, setFiltroMesInterno] = useState(`${YEAR}-${String(MONTH).padStart(2, '0')}`);
  const filtroMes = mesChaveControlado ?? filtroMesInterno;
  const setFiltroMes = (m: string) => {
    if (setMesChaveControlado) setMesChaveControlado(m);
    else setFiltroMesInterno(m);
  };
  const [publicandoMes, setPublicandoMes] = useState(false);
  const [confirmPublicarOpen, setConfirmPublicarOpen] = useState(false);

  // Estado do dialog de edição de salário
  const [salarioDialogOpen, setSalarioDialogOpen] = useState(false);
  const [salarioEditUserId, setSalarioEditUserId] = useState('');
  const [salarioFixoInput, setSalarioFixoInput] = useState('');
  const [comissaoInput, setComissaoInput] = useState('');
  const [rendimentoInput, setRendimentoInput] = useState('');

  // Carrega dados do banco
  const carregarFinanceiro = async () => {
    setLoadingFin(true);
    try {
      const [{ data: lancs }, { data: sals }, { data: pags }] = await Promise.all([
        supabase.from('financeiro_lancamentos').select('*').order('data', { ascending: false }),
        supabase.from('financeiro_salarios').select('*'),
        supabase.from('financeiro_pagamentos').select('*'),
      ]);
      setLancamentos((lancs || []).map(r => ({
        id: r.id,
        tipo: r.tipo as 'receita' | 'despesa',
        categoria: r.categoria,
        descricao: r.descricao,
        valor: Number(r.valor),
        data: r.data,
      })));
      setSalariosState((sals || []).map(r => ({
        userId: r.user_id,
        fixo: Number(r.fixo),
        comissao: Number(r.comissao),
        rendimento: Number(r.rendimento ?? 0),
        mesComissao: r.mes_comissao,
      })));
      setPagamentosState((pags || []).map(r => ({
        userId: r.user_id,
        mes: r.mes,
        pago: r.pago,
      })));
    } catch (err) {
      console.error('Erro ao carregar financeiro:', err);
      toast.error('Erro ao carregar dados financeiros');
    } finally {
      setLoadingFin(false);
    }
  };

  useEffect(() => { carregarFinanceiro(); }, [refreshSignal]); // eslint-disable-line react-hooks/exhaustive-deps

  const lancamentosFiltrados = lancamentos.filter(l => l.data.startsWith(filtroMes));

  const totalReceitas = lancamentosFiltrados
    .filter(l => l.tipo === 'receita')
    .reduce((s, l) => s + l.valor, 0);

  const totalDespesas = lancamentosFiltrados
    .filter(l => l.tipo === 'despesa')
    .reduce((s, l) => s + l.valor, 0);

  const getSalarioVendedor = (userId: string): SalarioVendedor => {
    const found = salarios.find(s => s.userId === userId && s.mesComissao === filtroMes);
    return found ?? { userId, fixo: 0, comissao: 0, rendimento: 0, mesComissao: filtroMes };
  };

  const isPago = (userId: string): boolean => {
    return pagamentos.some(p => p.userId === userId && p.mes === filtroMes && p.pago);
  };

  const togglePagamento = async (userId: string, pagar: boolean) => {
    const nome = vendedores.find(v => v.id === userId)?.name ?? 'Vendedor';

    // Salva status no banco (upsert)
    await supabase.from('financeiro_pagamentos').upsert(
      { user_id: userId, mes: filtroMes, pago: pagar },
      { onConflict: 'user_id,mes' }
    );

    if (pagar) {
      const sal = getSalarioVendedor(userId);
      const totalSal = sal.fixo + sal.comissao;
      if (totalSal > 0) {
        const dataLanc = `${filtroMes}-28`;
        const lancId = `sal-${userId}-${filtroMes}`;
        const PREFIXO_AUTO = `[AUTO] Salário/Comissão — ${nome}`;
        // Remove duplicata se houver e insere novo
        await supabase.from('financeiro_lancamentos').delete().eq('id', lancId);
        await supabase.from('financeiro_lancamentos').insert({
          id: lancId,
          tipo: 'despesa',
          categoria: 'Salários',
          descricao: PREFIXO_AUTO,
          valor: totalSal,
          data: dataLanc,
        });
      }
      toast.success(`Pagamento de ${nome} confirmado! Despesa lançada automaticamente.`);
    } else {
      // Remove o lançamento automático ao desmarcar como pago
      const lancId = `sal-${userId}-${filtroMes}`;
      await supabase.from('financeiro_lancamentos').delete().eq('id', lancId);
      toast(`Pagamento de ${nome} marcado como não pago`);
    }

    await carregarFinanceiro();
  };

  const openSalarioDialog = (userId: string) => {
    const s = getSalarioVendedor(userId);
    setSalarioEditUserId(userId);
    setSalarioFixoInput(s.fixo > 0 ? String(s.fixo) : '');
    setComissaoInput(s.comissao > 0 ? String(s.comissao) : '');
    setRendimentoInput(s.rendimento > 0 ? String(s.rendimento) : '');
    setSalarioDialogOpen(true);
  };

  const salvarSalario = async () => {
    const fixo = parseFloat(salarioFixoInput.replace(',', '.')) || 0;
    const comissao = parseFloat(comissaoInput.replace(',', '.')) || 0;
    const rendimento = parseFloat(rendimentoInput.replace(',', '.')) || 0;
    await supabase.from('financeiro_salarios').upsert(
      { user_id: salarioEditUserId, fixo, comissao, rendimento, mes_comissao: filtroMes },
      { onConflict: 'user_id,mes_comissao' }
    );
    setSalarioDialogOpen(false);
    toast.success('Remuneração atualizada!');
    await carregarFinanceiro();
  };

  // Dia de pagamento: 28 do mês do filtro
  const diaPagamento = (() => {
    const [y, m] = filtroMes.split('-');
    return new Date(`${y}-${m}-28T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
  })();

  // Avança para o próximo mês
  const proximoMes = (() => {
    const [y, m] = filtroMes.split('-').map(Number);
    const proximo = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
    return proximo;
  })();

  const publicarFinanceiro = async () => {
    setPublicandoMes(true);
    try {
      const totalRec = lancamentos.filter(l => l.data.startsWith(filtroMes) && l.tipo === 'receita').reduce((s, l) => s + l.valor, 0);
      const totalDesp = lancamentos.filter(l => l.data.startsWith(filtroMes) && l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0);
      const [mesNum, anoNum] = filtroMes.split('-').map(Number).reverse();

      const { error } = await supabase.from('financeiro_meses_publicados').upsert({
        mes_chave: filtroMes,
        mes: anoNum === undefined ? mesNum : parseInt(filtroMes.split('-')[1]),
        ano: parseInt(filtroMes.split('-')[0]),
        total_receitas: totalRec,
        total_despesas: totalDesp,
        saldo: totalRec - totalDesp,
      }, { onConflict: 'mes_chave' });

      if (error) { toast.error('Erro ao publicar financeiro'); return; }

      toast.success(`Financeiro de ${MESES[parseInt(filtroMes.split('-')[1]) - 1]} publicado!`);
      setConfirmPublicarOpen(false);
      // Avança automaticamente para o próximo mês
      setFiltroMes(proximoMes);
      // Notifica o pai para atualizar o histórico e voltar para a lista
      onPublicar?.();
    } catch (err) {
      console.error(err);
      toast.error('Erro ao publicar financeiro');
    } finally {
      setPublicandoMes(false);
    }
  };

  const openNew = () => {
    setForm({ tipo: 'receita', categoria: '', descricao: '', valor: '', data: new Date().toISOString().slice(0, 10) });
    setFormOpen(true);
  };

  // Desconta (ou devolve) um valor da comissão do Juan no mês do lançamento
  const ajustarComissaoJuan = async (mesDaData: string, delta: number) => {
    const atual = salarios.find(s => s.userId === JUAN_USER_ID && s.mesComissao === mesDaData);
    const comissaoAtual = atual?.comissao ?? 0;
    const novaComissao = Math.max(0, comissaoAtual + delta);
    const fixo = atual?.fixo ?? 0;
    const rendimento = atual?.rendimento ?? 0;
    await supabase.from('financeiro_salarios').upsert(
      { user_id: JUAN_USER_ID, fixo, comissao: novaComissao, rendimento, mes_comissao: mesDaData },
      { onConflict: 'user_id,mes_comissao' }
    );
  };

  const salvar = async () => {
    if (!form.descricao.trim() || !form.valor || !form.categoria) {
      toast.error('Preencha todos os campos obrigatórios');
      return;
    }
    const valor = parseFloat(form.valor.replace(',', '.'));
    const mesLanc = form.data.slice(0, 7);
    const { error } = await supabase.from('financeiro_lancamentos').insert({
      id: Date.now().toString(),
      tipo: form.tipo,
      categoria: form.categoria,
      descricao: form.descricao.trim(),
      valor,
      data: form.data,
    });
    if (error) { toast.error('Erro ao salvar lançamento'); return; }
    setFormOpen(false);

    if (form.tipo === 'despesa') {
      await ajustarComissaoJuan(mesLanc, -valor);
      toast.success(`Despesa lançada! Comissão do Juan ajustada automaticamente.`);
    } else {
      toast.success('Receita lançada com sucesso!');
    }
    await carregarFinanceiro();
  };

  const excluir = async (id: string) => {
    const lanc = lancamentos.find(l => l.id === id);
    await supabase.from('financeiro_lancamentos').delete().eq('id', id);
    setDeleteId(null);

    if (lanc && lanc.tipo === 'despesa') {
      const mesLanc = lanc.data.slice(0, 7);
      await ajustarComissaoJuan(mesLanc, +lanc.valor);
      toast.success('Despesa excluída. Comissão do Juan restaurada.');
    } else {
      toast.success('Lançamento excluído');
    }
    await carregarFinanceiro();
  };

  const categorias = form.tipo === 'receita' ? CATEGORIAS_RECEITA : CATEGORIAS_DESPESA;

  if (loadingFin) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando dados financeiros...</p>
        </div>
      </div>
    );
  }

  const saldoMes = totalReceitas - totalDespesas;

  return (
    <div className="space-y-6">
      {/* KPIs — Receitas, Despesas e Saldo do Mês */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-green-500/10">
                <TrendingUp className="w-4 h-4 text-green-600" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Receitas do Mês</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalReceitas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-red-500/10">
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Despesas do Mês</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDespesas)}</p>
          </CardContent>
        </Card>
        <Card className={`border-2 ${saldoMes >= 0 ? 'border-green-500/40' : 'border-red-500/40'}`}>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 rounded-lg ${saldoMes >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <Wallet className={`w-4 h-4 ${saldoMes >= 0 ? 'text-green-600' : 'text-red-500'}`} />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Saldo do Mês</p>
            </div>
            <p className={`text-2xl font-bold ${saldoMes >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {saldoMes >= 0 ? '+' : ''}{formatCurrency(saldoMes)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {saldoMes >= 0 ? 'Saldo positivo' : 'Saldo negativo'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Remuneração dos Vendedores */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Users className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Remuneração dos Vendedores</h3>
          <span className="text-xs text-muted-foreground ml-1">— Pagamento todo dia 28 · {diaPagamento}</span>
        </div>
        {vendedores.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center text-muted-foreground text-sm">
              Nenhum vendedor cadastrado
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendedores.map(v => {
              const sal = getSalarioVendedor(v.id);
              const total = sal.fixo + sal.comissao;
              const pago = isPago(v.id);
              return (
                <Card key={v.id} className={`relative border-2 transition-colors ${pago ? 'border-green-500/60' : 'border-border'}`}>
                  <CardContent className="p-5">
                    {/* Header do card */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 overflow-hidden ${pago ? 'bg-green-500' : 'bg-primary'}`}>
                          {v.avatar ? (
                            <img src={v.avatar} alt={v.name} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-white font-bold text-sm">{v.name.charAt(0)}</span>
                          )}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground text-sm leading-tight">{v.name}</p>
                          <p className="text-xs text-muted-foreground">@{v.username}</p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-muted-foreground"
                        onClick={() => openSalarioDialog(v.id)}
                        title="Editar remuneração"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Button>
                    </div>

                    {/* Valores */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between bg-muted/40 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <DollarSign className="w-3.5 h-3.5 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground">Salário Fixo</span>
                        </div>
                        <span className="text-sm font-semibold text-foreground">
                          {sal.fixo > 0 ? formatCurrency(sal.fixo) : <span className="text-muted-foreground text-xs">não definido</span>}
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-muted/40 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                          <span className="text-xs text-muted-foreground">Comissão</span>
                        </div>
                        <span className="text-sm font-semibold text-green-700">
                          {sal.comissao > 0 ? formatCurrency(sal.comissao) : <span className="text-muted-foreground text-xs font-normal">não lançada</span>}
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-muted/40 rounded-lg px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Wallet className="w-3.5 h-3.5 text-primary" />
                          <span className="text-xs text-muted-foreground">Rendeu para mim</span>
                        </div>
                        <span className="text-sm font-semibold text-primary">
                          {sal.rendimento > 0 ? formatCurrency(sal.rendimento) : <span className="text-muted-foreground text-xs font-normal">não informado</span>}
                        </span>
                      </div>
                    </div>

                    {/* Total a pagar */}
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-xs text-muted-foreground">Total a pagar — dia 28</span>
                      </div>
                      <span className={`text-base font-bold ${total > 0 ? 'text-foreground' : 'text-muted-foreground'}`}>
                        {total > 0 ? formatCurrency(total) : '—'}
                      </span>
                    </div>

                    {/* Lucro líquido do vendedor (rendimento − custo) */}
                    {(() => {
                      const lucro = sal.rendimento - total;
                      const temLucroInfo = sal.rendimento > 0 || total > 0;
                      if (!temLucroInfo) return null;
                      return (
                        <div className={`mt-2 rounded-lg px-3 py-2.5 flex items-center justify-between ${
                          lucro > 0
                            ? 'bg-green-500/10 border border-green-500/30'
                            : lucro < 0
                              ? 'bg-red-500/10 border border-red-500/30'
                              : 'bg-muted/40 border border-border'
                        }`}>
                          <div className="flex items-center gap-1.5">
                            {lucro >= 0 ? (
                              <TrendingUp className="w-3.5 h-3.5 text-green-600" />
                            ) : (
                              <TrendingDown className="w-3.5 h-3.5 text-red-500" />
                            )}
                            <span className="text-xs text-muted-foreground">Lucro líquido</span>
                          </div>
                          <span className={`text-sm font-bold ${
                            lucro > 0 ? 'text-green-700' : lucro < 0 ? 'text-red-600' : 'text-muted-foreground'
                          }`}>
                            {lucro > 0 ? '+' : ''}{formatCurrency(lucro)}
                          </span>
                        </div>
                      );
                    })()}

                    {/* Status de pagamento */}
                    <div className="mt-3 pt-3 border-t border-border">
                      <p className="text-xs text-muted-foreground mb-2 font-medium">Status do pagamento</p>
                      <div className="flex gap-2">
                        <button
                          onClick={() => togglePagamento(v.id, true)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                            pago
                              ? 'border-green-500 bg-green-500/15 text-green-700'
                              : 'border-border bg-background text-muted-foreground hover:border-green-400 hover:bg-green-500/5 hover:text-green-700'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Pago
                        </button>
                        <button
                          onClick={() => togglePagamento(v.id, false)}
                          className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg border text-xs font-semibold transition-all ${
                            !pago
                              ? 'border-red-500 bg-red-500/10 text-red-600'
                              : 'border-border bg-background text-muted-foreground hover:border-red-400 hover:bg-red-500/5 hover:text-red-600'
                          }`}
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Não pago
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Filtro + Botões */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-muted-foreground" />
          <input
            type="month"
            value={filtroMes}
            onChange={e => setFiltroMes(e.target.value)}
            className="bg-background border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => setConfirmPublicarOpen(true)}
            className="text-primary border-primary/40 hover:bg-primary/5"
          >
            <CheckCircle2 className="w-4 h-4 mr-1.5" />
            Publicar {MESES[parseInt(filtroMes.split('-')[1]) - 1]}
          </Button>
          <Button size="sm" onClick={openNew}>
            <Plus className="w-4 h-4 mr-1.5" /> Novo Lançamento
          </Button>
        </div>
      </div>

      {/* Lista de lançamentos */}
      {lancamentosFiltrados.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <PiggyBank className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-muted-foreground font-medium">Nenhum lançamento no período</p>
            <p className="text-sm text-muted-foreground/70 mt-1">Clique em "Novo Lançamento" para começar</p>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Tipo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Descrição</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden sm:table-cell">Categoria</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Data</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">Valor</th>
                    <th className="px-4 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lancamentosFiltrados
                    .sort((a, b) => b.data.localeCompare(a.data))
                    .map(l => (
                      <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                        <td className="px-4 py-3">
                          {l.tipo === 'receita' ? (
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-700 font-medium">
                              <CheckCircle2 className="w-3 h-3" /> Receita
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-red-500/10 text-red-600 font-medium">
                              <XCircle className="w-3 h-3" /> Despesa
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 font-medium text-foreground">{l.descricao}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{l.categoria}</td>
                        <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                          {new Date(l.data + 'T12:00:00').toLocaleDateString('pt-BR')}
                        </td>
                        <td className={`px-4 py-3 text-right font-bold ${l.tipo === 'receita' ? 'text-green-700' : 'text-red-500'}`}>
                          {l.tipo === 'despesa' ? '- ' : '+ '}{formatCurrency(l.valor)}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive"
                            onClick={() => setDeleteId(l.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Dialog editar salário do vendedor */}
      <Dialog open={salarioDialogOpen} onOpenChange={setSalarioDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-primary" />
              Remuneração — {vendedores.find(v => v.id === salarioEditUserId)?.name}
            </DialogTitle>
          </DialogHeader>
          <p className="text-xs text-muted-foreground -mt-1">
            Referente a: {filtroMes.split('-').reverse().join('/')} · Pagamento no dia 28
          </p>
          <div className="space-y-4 mt-2">
            <div className="space-y-1">
              <Label className="text-xs">Salário Fixo (R$)</Label>
              <Input
                type="number"
                placeholder="Ex: 2000"
                min="0"
                step="0.01"
                value={salarioFixoInput}
                onChange={e => setSalarioFixoInput(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Comissão do Mês (R$)</Label>
              <Input
                type="number"
                placeholder="Ex: 500"
                min="0"
                step="0.01"
                value={comissaoInput}
                onChange={e => setComissaoInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Valor total de comissão a receber neste mês</p>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Quanto rendeu para mim (R$)</Label>
              <Input
                type="number"
                placeholder="Ex: 8000"
                min="0"
                step="0.01"
                value={rendimentoInput}
                onChange={e => setRendimentoInput(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Quanto este vendedor gerou de receita neste mês</p>
            </div>
            {(() => {
              const fixoVal = parseFloat(salarioFixoInput.replace(',', '.')) || 0;
              const comissaoVal = parseFloat(comissaoInput.replace(',', '.')) || 0;
              const rendimentoVal = parseFloat(rendimentoInput.replace(',', '.')) || 0;
              const totalPagar = fixoVal + comissaoVal;
              const lucro = rendimentoVal - totalPagar;
              if (totalPagar <= 0 && rendimentoVal <= 0) return null;
              return (
                <div className="space-y-2">
                  {totalPagar > 0 && (
                    <div className="flex items-center justify-between bg-muted/50 rounded-lg px-4 py-3">
                      <span className="text-sm text-muted-foreground">Total a pagar no dia 28</span>
                      <span className="text-base font-bold text-foreground">
                        {formatCurrency(totalPagar)}
                      </span>
                    </div>
                  )}
                  {(rendimentoVal > 0 || totalPagar > 0) && (
                    <div className={`flex items-center justify-between rounded-lg px-4 py-3 ${
                      rendimentoVal > 0
                        ? lucro >= 0
                          ? 'bg-green-500/10 border border-green-500/30'
                          : 'bg-red-500/10 border border-red-500/30'
                        : 'bg-muted/50'
                    }`}>
                      <span className="text-sm text-muted-foreground">Lucro líquido (rendimento − custo)</span>
                      <span className={`text-base font-bold ${
                        rendimentoVal <= 0
                          ? 'text-muted-foreground'
                          : lucro > 0
                            ? 'text-green-700'
                            : lucro < 0
                              ? 'text-red-600'
                              : 'text-foreground'
                      }`}>
                        {rendimentoVal > 0
                          ? `${lucro > 0 ? '+' : ''}${formatCurrency(lucro)}`
                          : '—'}
                      </span>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSalarioDialogOpen(false)}>Cancelar</Button>
            <Button onClick={salvarSalario}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog novo lançamento */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Novo Lançamento</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Tipo</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, tipo: 'receita', categoria: '' }))}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    form.tipo === 'receita'
                      ? 'border-green-500 bg-green-500/10 text-green-700'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" /> Receita
                </button>
                <button
                  type="button"
                  onClick={() => setForm(f => ({ ...f, tipo: 'despesa', categoria: '' }))}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg border text-sm font-medium transition-colors ${
                    form.tipo === 'despesa'
                      ? 'border-red-500 bg-red-500/10 text-red-600'
                      : 'border-border bg-background text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <XCircle className="w-4 h-4" /> Despesa
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Categoria</Label>
              <Select value={form.categoria} onValueChange={v => setForm(f => ({ ...f, categoria: v }))}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  {categorias.map(c => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Descrição</Label>
              <Input
                placeholder="Descreva o lançamento..."
                value={form.descricao}
                onChange={e => setForm(f => ({ ...f, descricao: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Valor (R$)</Label>
              <Input
                type="number"
                placeholder="0,00"
                min="0"
                step="0.01"
                value={form.valor}
                onChange={e => setForm(f => ({ ...f, valor: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Data</Label>
              <Input
                type="date"
                value={form.data}
                onChange={e => setForm(f => ({ ...f, data: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={salvar}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog confirmar exclusão */}
      <Dialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-destructive" /> Excluir Lançamento
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Tem certeza que deseja excluir este lançamento? Esta ação não pode ser desfeita.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteId(null)}>Cancelar</Button>
            <Button variant="destructive" onClick={() => deleteId && excluir(deleteId)}>Excluir</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog confirmar publicação do mês */}
      <Dialog open={confirmPublicarOpen} onOpenChange={setConfirmPublicarOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-primary" /> Publicar Financeiro
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Você está prestes a publicar o fechamento financeiro de{' '}
              <strong className="text-foreground">{MESES[parseInt(filtroMes.split('-')[1]) - 1]} de {filtroMes.split('-')[0]}</strong>.
            </p>
            <div className="bg-muted/50 rounded-lg p-4 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Receitas</span>
                <span className="font-semibold text-green-700">
                  {formatCurrency(lancamentos.filter(l => l.data.startsWith(filtroMes) && l.tipo === 'receita').reduce((s, l) => s + l.valor, 0))}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Despesas</span>
                <span className="font-semibold text-red-500">
                  {formatCurrency(lancamentos.filter(l => l.data.startsWith(filtroMes) && l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0))}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-muted-foreground font-medium">Saldo</span>
                <span className={`font-bold ${(totalReceitas - totalDespesas) >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  {formatCurrency(totalReceitas - totalDespesas)}
                </span>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              Após publicar, o financeiro avança automaticamente para{' '}
              <strong>{MESES[parseInt(proximoMes.split('-')[1]) - 1]} de {proximoMes.split('-')[0]}</strong>.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmPublicarOpen(false)}>Cancelar</Button>
            <Button onClick={publicarFinanceiro} disabled={publicandoMes}>
              {publicandoMes ? (
                <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin mr-2" />
              ) : (
                <CheckCircle2 className="w-4 h-4 mr-2" />
              )}
              Publicar e Avançar para {MESES[parseInt(proximoMes.split('-')[1]) - 1]}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Visualizador de financeiro de um mês específico (somente leitura) ────────
function FinanceiroMesViewer({ mesPublicado, onBack }: { mesPublicado: MesPublicado; onBack: () => void }) {
  const { data } = useApp();
  const mesChave = mesPublicado.mesChave;
  const [lancamentos, setLancamentos] = useState<LancamentoFinanceiro[]>([]);
  const [salarios, setSalarios] = useState<SalarioVendedor[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregar() {
      setLoading(true);
      const [{ data: lancs }, { data: sals }] = await Promise.all([
        supabase.from('financeiro_lancamentos').select('*').gte('data', `${mesChave}-01`).lt('data', (() => { const [a, m] = mesChave.split('-'); return Number(m) === 12 ? `${Number(a)+1}-01-01` : `${a}-${String(Number(m)+1).padStart(2,'0')}-01`; })()).order('data', { ascending: false }),
        supabase.from('financeiro_salarios').select('*').eq('mes_comissao', mesChave),
      ]);
      setLancamentos((lancs || []).map(r => ({
        id: r.id, tipo: r.tipo as 'receita' | 'despesa',
        categoria: r.categoria, descricao: r.descricao,
        valor: Number(r.valor), data: r.data,
      })));
      setSalarios((sals || []).map(r => ({
        userId: r.user_id, fixo: Number(r.fixo),
        comissao: Number(r.comissao),
        rendimento: Number(r.rendimento ?? 0),
        mesComissao: r.mes_comissao,
      })));
      setLoading(false);
    }
    carregar();
  }, [mesChave]);

  const totalReceitas = lancamentos.filter(l => l.tipo === 'receita').reduce((s, l) => s + l.valor, 0);
  const totalDespesas = lancamentos.filter(l => l.tipo === 'despesa').reduce((s, l) => s + l.valor, 0);
  const saldo = totalReceitas - totalDespesas;

  const getNomeUsuario = (userId: string) => data.users.find(u => u.id === userId)?.name ?? `Usuário ${userId}`;

  const remuneracaoEquipe = salarios
    .filter(s => s.fixo > 0 || s.comissao > 0 || s.rendimento > 0)
    .map(s => ({ userId: s.userId, nome: getNomeUsuario(s.userId), fixo: s.fixo, comissao: s.comissao, rendimento: s.rendimento }))
    .sort((a, b) => (b.fixo + b.comissao) - (a.fixo + a.comissao));

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5 text-muted-foreground">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Button>
        <div>
          <h2 className="text-lg font-bold text-foreground">
            Financeiro — {MESES[mesPublicado.mes - 1]} de {mesPublicado.ano}
          </h2>
          <p className="text-xs text-muted-foreground">
            Publicado em {new Date(mesPublicado.publicadoEm).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' })}
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-green-500/10">
                <TrendingUp className="w-4 h-4 text-green-600" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Receitas</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalReceitas)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="p-2 rounded-lg bg-red-500/10">
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Despesas</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalDespesas)}</p>
          </CardContent>
        </Card>
        <Card className={`border-2 ${saldo >= 0 ? 'border-green-500/40' : 'border-red-500/40'}`}>
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className={`p-2 rounded-lg ${saldo >= 0 ? 'bg-green-500/10' : 'bg-red-500/10'}`}>
                <Wallet className={`w-4 h-4 ${saldo >= 0 ? 'text-green-600' : 'text-red-500'}`} />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Saldo</p>
            </div>
            <p className={`text-2xl font-bold ${saldo >= 0 ? 'text-green-600' : 'text-red-500'}`}>
              {saldo >= 0 ? '+' : ''}{formatCurrency(saldo)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Remuneração da equipe */}
      {remuneracaoEquipe.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Remuneração da Equipe
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border">
              {remuneracaoEquipe.map(s => {
                const user = data.users.find(u => u.id === s.userId);
                const total = s.fixo + s.comissao;
                const lucro = s.rendimento - total;
                return (
                  <div key={s.userId} className="flex items-center gap-3 px-5 py-3.5">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 overflow-hidden bg-primary">
                      {user?.avatar
                        ? <img src={user.avatar} alt={s.nome} className="w-full h-full object-cover" />
                        : <span className="text-white font-bold text-xs">{s.nome.charAt(0)}</span>
                      }
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-foreground">{s.nome}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                        {s.fixo > 0 && <span className="text-xs text-muted-foreground">Fixo: {formatCurrency(s.fixo)}</span>}
                        {s.comissao > 0 && <span className="text-xs text-green-700">Comissão: {formatCurrency(s.comissao)}</span>}
                        {s.rendimento > 0 && <span className="text-xs text-primary">Rendeu: {formatCurrency(s.rendimento)}</span>}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-foreground">{formatCurrency(total)}</p>
                      {s.rendimento > 0 && (
                        <p className={`text-xs font-semibold ${lucro >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          Lucro: {lucro > 0 ? '+' : ''}{formatCurrency(lucro)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Lista de lançamentos */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" /> Lançamentos do Mês
          </CardTitle>
        </CardHeader>
        {lancamentos.length === 0 ? (
          <CardContent className="p-8 text-center text-muted-foreground text-sm">
            Nenhum lançamento neste mês
          </CardContent>
        ) : (
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Tipo</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground">Descrição</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden sm:table-cell">Categoria</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground hidden md:table-cell">Data</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {lancamentos.map(l => (
                    <tr key={l.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3">
                        {l.tipo === 'receita' ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-green-500/10 text-green-700 font-medium">
                            <CheckCircle2 className="w-3 h-3" /> Receita
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-red-500/10 text-red-600 font-medium">
                            <XCircle className="w-3 h-3" /> Despesa
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">{l.descricao}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden sm:table-cell">{l.categoria}</td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">
                        {new Date(l.data + 'T12:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className={`px-4 py-3 text-right font-bold ${l.tipo === 'receita' ? 'text-green-700' : 'text-red-500'}`}>
                        {l.tipo === 'despesa' ? '- ' : '+ '}{formatCurrency(l.valor)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        )}
      </Card>
    </div>
  );
}

// ─── Tela de senha do financeiro ───────────────────────────────────────────────
function FinanceiroSenha({
  onSuccess,
  senha: senhaEsperada = FINANCEIRO_SENHA,
  titulo = 'Área Financeira',
  subtitulo = 'Digite a senha para acessar o financeiro',
  onBack,
}: {
  onSuccess: () => void;
  senha?: string;
  titulo?: string;
  subtitulo?: string;
  onBack?: () => void;
}) {
  const [senha, setSenha] = useState('');
  const [mostrar, setMostrar] = useState(false);
  const [erro, setErro] = useState(false);

  const verificar = () => {
    if (senha === senhaEsperada) {
      onSuccess();
    } else {
      setErro(true);
      setSenha('');
      setTimeout(() => setErro(false), 2000);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center py-16 px-4">
      <div className="w-full max-w-sm space-y-6">
        {onBack && (
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5 text-muted-foreground self-start -ml-1">
            <ArrowLeft className="w-4 h-4" /> Voltar às categorias
          </Button>
        )}
        <div className="text-center">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-xl font-bold text-foreground">{titulo}</h2>
          <p className="text-sm text-muted-foreground mt-1">{subtitulo}</p>
        </div>
        <div className="space-y-3">
          <div className="relative">
            <Input
              type={mostrar ? 'text' : 'password'}
              placeholder="Digite a senha..."
              value={senha}
              onChange={e => { setSenha(e.target.value); setErro(false); }}
              onKeyDown={e => e.key === 'Enter' && verificar()}
              className={erro ? 'border-destructive ring-1 ring-destructive' : ''}
            />
            <button
              type="button"
              onClick={() => setMostrar(m => !m)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
            >
              {mostrar ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {erro && (
            <p className="text-xs text-destructive flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5" /> Senha incorreta. Tente novamente.
            </p>
          )}
          <Button className="w-full" onClick={verificar}>
            <Lock className="w-4 h-4 mr-2" /> Acessar
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Aba Desempenho: perfil de cada vendedor ──────────────────────────────────
function DesempenhoTab() {
  const { data } = useApp();
  const vendedores = data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor');

  const [perfilUserId, setPerfilUserId] = useState<string | null>(null);
  const [filtroMes, setFiltroMes] = useState(`${YEAR}-${String(MONTH).padStart(2, '0')}`);
  const [empresasProspecacao, setEmpresasProspecacao] = useState<EmpresaProspecacao[]>([]);
  const [progressoes, setProgressoes] = useState<{ id: string; nome_empresa: string; lead_id: string | null; criado_em: string }[]>([]);
  const [loadingPerfil, setLoadingPerfil] = useState(false);

  const usuario = perfilUserId ? data.users.find(u => u.id === perfilUserId) : null;

  useEffect(() => {
    if (!perfilUserId) return;
    setLoadingPerfil(true);
    (async () => {
      try {
        const [prosRes, progRes] = await Promise.all([
          supabase
            .from('prospeccao_empresas')
            .select('*')
            .eq('usuario_id', perfilUserId)
            .order('criado_em', { ascending: false }),
          supabase
            .from('prospeccao_progressoes')
            .select('id, nome_empresa, lead_id, criado_em')
            .eq('usuario_id', perfilUserId)
            .order('criado_em', { ascending: false }),
        ]);
        if (prosRes.data) {
          setEmpresasProspecacao((prosRes.data as Record<string, unknown>[]).map(r => ({
            id: r.id as string,
            usuarioId: r.usuario_id as string,
            nomeEmpresa: r.nome_empresa as string,
            cnpj: (r.cnpj as string) || '',
            site: (r.site as string) || '',
            telefone: (r.telefone as string) || '',
            ligou: Boolean(r.ligou),
            naoAtendeu: Boolean(r.nao_atendeu),
            tentativas: Number(r.tentativas) || 0,
            status: (r.status as ProspecacaoStatus) || 'solta',
            criadoEm: r.criado_em ? String(r.criado_em).split('T')[0] : '',
          })));
        }
        if (progRes.data) {
          setProgressoes(progRes.data as { id: string; nome_empresa: string; lead_id: string | null; criado_em: string }[]);
        }
      } catch (err) {
        console.error('Erro ao carregar perfil de desempenho:', err);
        toast.error('Erro ao carregar desempenho do vendedor');
      } finally {
        setLoadingPerfil(false);
      }
    })();
  }, [perfilUserId]);

  // ── Métricas do mês selecionado ──
  // filtroMes vem no formato "YYYY-MM" → split devolve [ano, mes]
  const [anoNum, mesNum] = filtroMes.split('-').map(Number);
  const vendasMes = perfilUserId
    ? data.vendas.filter(v => v.vendedorId === perfilUserId && vendaDoMes(v.dataEmissao, mesNum, anoNum))
    : [];

  // Leads do vendedor que ele já qualificou (qualificado=true ou status=qualificado)
  const leadsQualificados = perfilUserId
    ? data.leads.filter(l =>
        l.responsavelId === perfilUserId && (l.qualificado || l.status === 'qualificado')
      )
    : [];

  // Agrupa vendas do mês por empresa (valor R$ + kg)
  const empresasVendidas = (() => {
    const mapa = new Map<string, { nome: string; totalReais: number; totalKg: number; vendas: number }>();
    vendasMes.forEach(v => {
      const nome = v.clienteNome?.trim() || '—';
      const atual = mapa.get(nome) || { nome, totalReais: 0, totalKg: 0, vendas: 0 };
      atual.totalReais += v.valorTotal;
      atual.totalKg += v.totalKg;
      atual.vendas += 1;
      mapa.set(nome, atual);
    });
    return Array.from(mapa.values()).sort((a, b) => b.totalReais - a.totalReais);
  })();

  const totalReaisMes = vendasMes.reduce((s, v) => s + v.valorTotal, 0);
  const totalKgMes = vendasMes.reduce((s, v) => s + v.totalKg, 0);

  // Filtra progressões pelo mês selecionado
  const progressoesMes = progressoes.filter(p => {
    const { mes, ano } = mesAnoDeData(p.criado_em);
    return mes === mesNum && ano === anoNum;
  });

  const labelStatusProspecacao = (s: ProspecacaoStatus): string => {
    const mapa: Record<ProspecacaoStatus, string> = {
      solta: 'Solta',
      sem_cadastro: 'Sem cadastro',
      inativa: 'Inativa',
      ativa: 'Ativa',
    };
    return mapa[s] || 'Solta';
  };

  // ── Lista de vendedores (cards) ──
  if (!perfilUserId) {
    return (
      <div className="space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Trophy className="w-4 h-4 text-primary" /> Desempenho dos Vendedores
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Selecione um vendedor para ver o perfil completo com suas métricas
          </p>
        </div>

        {vendedores.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
              <p className="text-muted-foreground font-medium">Nenhum vendedor cadastrado</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {vendedores.map(v => {
              const vendasV = data.vendas.filter(ve => ve.vendedorId === v.id && vendaDoMes(ve.dataEmissao, MONTH, YEAR));
              const reais = vendasV.reduce((s, ve) => s + ve.valorTotal, 0);
              const kg = vendasV.reduce((s, ve) => s + ve.totalKg, 0);
              const numEmpresas = new Set(vendasV.map(ve => ve.clienteNome?.trim() || '—')).size;
              return (
                <Card
                  key={v.id}
                  className="hover:shadow-md hover:border-primary/40 transition-all cursor-pointer group"
                  onClick={() => setPerfilUserId(v.id)}
                >
                  <CardContent className="p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                        {v.avatar ? (
                          <img src={v.avatar} alt={v.name} className="w-full h-full object-cover" />
                        ) : (
                          <span className="text-primary-foreground font-bold">{v.name.charAt(0)}</span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-foreground truncate">{v.name}</p>
                        <p className="text-xs text-muted-foreground">@{v.username}</p>
                      </div>
                      <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                        <p className="text-sm font-bold text-foreground">{formatCurrency(reais)}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Vendido ({MESES[MONTH - 1]})</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                        <p className="text-sm font-bold text-foreground">{formatKg(kg)}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Volume</p>
                      </div>
                      <div className="bg-muted/50 rounded-lg p-2.5 text-center">
                        <p className="text-sm font-bold text-foreground">{numEmpresas}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">Empresas</p>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-border text-center">
                      <span className="text-xs text-primary font-medium flex items-center justify-center gap-1">
                        Ver perfil completo <ChevronRight className="w-3 h-3" />
                      </span>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // ── Perfil detalhado do vendedor ──
  if (loadingPerfil) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted-foreground">Carregando perfil...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header do perfil */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={() => setPerfilUserId(null)} className="gap-1.5 text-muted-foreground">
          <ArrowLeft className="w-4 h-4" /> Voltar
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
            {usuario?.avatar ? (
              <img src={usuario.avatar} alt={usuario.name} className="w-full h-full object-cover" />
            ) : (
              <span className="text-primary-foreground font-bold text-xl">{usuario?.name.charAt(0)}</span>
            )}
          </div>
          <div>
            <h2 className="text-xl font-bold text-foreground">{usuario?.name}</h2>
            <p className="text-xs text-muted-foreground">@{usuario?.username}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <CalendarDays className="w-4 h-4 text-muted-foreground" />
          <input
            type="month"
            value={filtroMes}
            onChange={e => setFiltroMes(e.target.value)}
            className="bg-background border border-border rounded-lg px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
          />
        </div>
      </div>

      {/* KPIs do mês */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Target className="w-3.5 h-3.5 text-primary" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Prospecção</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{empresasProspecacao.length}</p>
            <p className="text-xs text-muted-foreground mt-1">empresas no quadro</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-blue-500/10">
                <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Progrediu</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{progressoesMes.length}</p>
            <p className="text-xs text-muted-foreground mt-1">p/ leads em {MESES[mesNum - 1]}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-green-500/10">
                <ShieldCheck className="w-3.5 h-3.5 text-green-600" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Qualificados</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{leadsQualificados.length}</p>
            <p className="text-xs text-muted-foreground mt-1">leads qualificados</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-emerald-500/10">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Vendas</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{empresasVendidas.length}</p>
            <p className="text-xs text-muted-foreground mt-1">empresas em {MESES[mesNum - 1]}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-2">
              <div className="p-1.5 rounded-lg bg-chart-2/10">
                <DollarSign className="w-3.5 h-3.5 text-chart-2" />
              </div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">Faturado</p>
            </div>
            <p className="text-2xl font-bold text-foreground">{formatCurrency(totalReaisMes)}</p>
            <p className="text-xs text-muted-foreground mt-1">{formatKg(totalKgMes)} no mês</p>
          </CardContent>
        </Card>
      </div>

      {/* 1. Empresas em prospecção */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Target className="w-4 h-4 text-primary" /> Empresas em Prospecção
            <span className="ml-auto text-xs font-bold text-foreground normal-case">
              {empresasProspecacao.length} empresa{empresasProspecacao.length !== 1 ? 's' : ''}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {empresasProspecacao.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma empresa registrada em prospecção.</p>
          ) : (
            <div className="divide-y divide-border max-h-80 overflow-y-auto">
              {empresasProspecacao.map(e => (
                <div key={e.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                    <Building2 className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{e.nomeEmpresa}</p>
                    <p className="text-xs text-muted-foreground">
                      {e.criadoEm ? new Date(e.criadoEm + 'T00:00:00').toLocaleDateString('pt-BR') : '—'}
                      {e.telefone ? ` · ${e.telefone}` : ''}
                    </p>
                  </div>
                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                    (e.status || 'solta') === 'ativa' ? 'bg-emerald-500/15 text-emerald-700'
                    : (e.status || 'solta') === 'inativa' ? 'bg-amber-500/15 text-amber-600'
                    : (e.status || 'solta') === 'sem_cadastro' ? 'bg-blue-500/15 text-blue-600'
                    : 'bg-muted text-muted-foreground'
                  }`}>
                    {labelStatusProspecacao(e.status || 'solta')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 2. Empresas progredidas de prospecção para leads */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ArrowRight className="w-4 h-4 text-blue-600" /> Progrediu de Prospecção para Leads
            <span className="ml-auto text-xs font-bold text-foreground normal-case">
              {progressoesMes.length} em {MESES[mesNum - 1]}/{anoNum}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {progressoesMes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma empresa progredida de prospecção para leads neste mês.
            </p>
          ) : (
            <div className="divide-y divide-border max-h-80 overflow-y-auto">
              {progressoesMes.map(p => {
                const lead = p.lead_id ? data.leads.find(l => l.id === p.lead_id) : null;
                return (
                  <div key={p.id} className="flex items-center gap-3 px-5 py-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center shrink-0">
                      <ArrowRight className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground truncate">{p.nome_empresa}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(p.criado_em).toLocaleDateString('pt-BR')}
                        {lead ? ` · ${labelStatusLeadPerfil(lead.status)}` : ' · lead removido'}
                      </p>
                    </div>
                    {lead && (
                      <span className="text-xs text-muted-foreground shrink-0">{lead.cidade || '—'}</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Empresas qualificadas (leads) */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-green-600" /> Empresas Qualificadas (Leads)
            <span className="ml-auto text-xs font-bold text-foreground normal-case">
              {leadsQualificados.length} empresa{leadsQualificados.length !== 1 ? 's' : ''}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {leadsQualificados.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma empresa qualificada por este vendedor.
            </p>
          ) : (
            <div className="divide-y divide-border max-h-80 overflow-y-auto">
              {leadsQualificados.map(l => (
                <div key={l.id} className="flex items-center gap-3 px-5 py-3">
                  <div className="w-8 h-8 rounded-lg bg-green-500/10 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4 text-green-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{l.empresa}</p>
                    <p className="text-xs text-muted-foreground">
                      {l.comprador || 'Sem comprador'}
                      {l.cidade ? ` · ${l.cidade}/${l.estado || ''}` : ''}
                      {l.volumeEstimado ? ` · ${formatKg(l.volumeEstimado)}/mês est.` : ''}
                    </p>
                  </div>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 bg-green-500/15 text-green-700">
                    {labelStatusLeadPerfil(l.status)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 4. Empresas vendidas no mês + quanto cada uma comprou */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Empresas Vendidas em {MESES[mesNum - 1]}/{anoNum}
            <span className="ml-auto text-xs font-bold text-foreground normal-case">
              Total: {formatCurrency(totalReaisMes)} · {formatKg(totalKgMes)}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {empresasVendidas.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">
              Nenhuma venda registrada para este vendedor no mês selecionado.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Empresa</th>
                    <th className="text-center px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vendas</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Quantidade (kg)</th>
                    <th className="text-right px-5 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor (R$)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {empresasVendidas.map((ev, idx) => (
                    <tr key={ev.nome + idx} className="hover:bg-muted/20 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center shrink-0">
                            <Building2 className="w-3.5 h-3.5 text-emerald-600" />
                          </div>
                          <span className="font-medium text-foreground">{ev.nome}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center text-muted-foreground">{ev.vendas}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{formatKg(ev.totalKg)}</td>
                      <td className="px-5 py-3 text-right font-bold text-foreground">{formatCurrency(ev.totalReais)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/30">
                    <td className="px-5 py-3 font-semibold text-foreground">Total</td>
                    <td className="px-4 py-3 text-center font-semibold text-foreground">
                      {vendasMes.length}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-foreground">{formatKg(totalKgMes)}</td>
                    <td className="px-5 py-3 text-right font-bold text-primary">{formatCurrency(totalReaisMes)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function labelStatusLeadPerfil(s: LeadStatus): string {
  const mapa: Record<LeadStatus, string> = {
    novo_lead: 'Novo Lead',
    identificacao: 'Identificação',
    qualificado: 'Qualificado',
    negociacao: 'Negociação',
    negociacao_perdida: 'Negociação Perdida',
  };
  return mapa[s] || s;
}

// ─── Página principal ─────────────────────────────────────────────────────────
export default function Gestao() {
  const { currentUser, data, getTotalVendidoReais, getTotalVendidoKg, gerarRelatorio, forcarResetMes } = useApp();
  const [relatorioAberto, setRelatorioAberto] = useState<Relatorio | null>(null);
  const [financeiroDesbloqueado, setFinanceiroDesbloqueado] = useState(false);
  const [relatoriosGeraisDesbloqueado, setRelatoriosGeraisDesbloqueado] = useState(false);
  const [relatoriosPessoaisDesbloqueado, setRelatoriosPessoaisDesbloqueado] = useState(false);
  const [relatoriosView, setRelatoriosView] = useState<'menu' | 'gerais' | 'pessoais'>('menu');
  const [mesesPublicados, setMesesPublicados] = useState<MesPublicado[]>([]);
  const [mesFinanceiroAberto, setMesFinanceiroAberto] = useState<MesPublicado | null>(null);
  const [financeiroAbaModo, setFinanceiroAbaModo] = useState<'historico' | 'atual'>('historico');
  const [mesFinanceiroSel, setMesFinanceiroSel] = useState(`${YEAR}-${String(MONTH).padStart(2, '0')}`);
  const [finRefresh, setFinRefresh] = useState(0);
  const [abaAtiva, setAbaAtiva] = useState('dashboard');

  // ── Novas empresas de prospecção registradas no mês atual ──────────────────
  interface EmpresaMesAtual {
    id: string;
    nomeEmpresa: string;
    usuarioId: string;
    criadoEm: string;
    status: string;
  }
  const [empresasMesAtual, setEmpresasMesAtual] = useState<EmpresaMesAtual[]>([]);
  const [loadingEmpresasMes, setLoadingEmpresasMes] = useState(false);

  useEffect(() => {
    if (abaAtiva !== 'dashboard') return;
    setLoadingEmpresasMes(true);
    (async () => {
      try {
        const inicioMes = `${YEAR}-${String(MONTH).padStart(2, '0')}-01`;
        const fimMes = MONTH === 12
          ? `${YEAR + 1}-01-01`
          : `${YEAR}-${String(MONTH + 1).padStart(2, '0')}-01`;
        const { data: rows } = await supabase
          .from('prospeccao_empresas')
          .select('id, nome_empresa, usuario_id, criado_em, status')
          .gte('criado_em', inicioMes)
          .lt('criado_em', fimMes)
          .order('criado_em', { ascending: false });
        setEmpresasMesAtual((rows || []).map(r => ({
          id: r.id as string,
          nomeEmpresa: (r.nome_empresa as string) || '—',
          usuarioId: (r.usuario_id as string) || '',
          criadoEm: r.criado_em ? String(r.criado_em).split('T')[0] : '',
          status: (r.status as string) || '',
        })));
      } catch (err) {
        console.error('Erro ao carregar novas empresas do mês:', err);
      } finally {
        setLoadingEmpresasMes(false);
      }
    })();
  }, [abaAtiva]);

  const nomeUsuarioPorId = (id: string): string => {
    if (!id) return '—';
    return data.users.find(u => u.id === id)?.name || '—';
  };

  // Agrupa novas empresas por vendedor (quem registrou)
  const empresasPorVendedor = (() => {
    const mapa: Record<string, number> = {};
    empresasMesAtual.forEach(e => {
      const nome = nomeUsuarioPorId(e.usuarioId);
      mapa[nome] = (mapa[nome] || 0) + 1;
    });
    return Object.entries(mapa)
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total);
  })();

  const maxEmpresasPorVendedor = Math.max(1, ...empresasPorVendedor.map(v => v.total));

  // ── Gastos Vendedores ─────────────────────────────────────────────────────
  interface GastoVendedor {
    id: string;
    user_id: string;
    user_name: string;
    data: string;
    tipo_gasto: string;
    valor: number;
    observacao: string | null;
    comprovante_url: string | null;
    comprovante_nome: string | null;
    criado_em: string;
  }
  const [gastos, setGastos] = useState<GastoVendedor[]>([]);
  const [loadingGastos, setLoadingGastos] = useState(false);
  const [filtroGastoVendedor, setFiltroGastoVendedor] = useState('todos');
  const [filtroGastoMes, setFiltroGastoMes] = useState(`${YEAR}-${String(MONTH).padStart(2, '0')}`);
  const [deleteGastoId, setDeleteGastoId] = useState<string | null>(null);
  const [deletingGasto, setDeletingGasto] = useState(false);

  const deletarGasto = async (id: string) => {
    setDeletingGasto(true);
    try {
      const { error } = await supabase
        .from('gastos_vendedor')
        .delete()
        .eq('id', id);
      if (error) throw error;
      toast.success('Gasto excluído com sucesso');
      setDeleteGastoId(null);
      await carregarGastos();
    } catch (err) {
      toast.error('Erro ao excluir gasto');
    } finally {
      setDeletingGasto(false);
    }
  };

  const carregarGastos = async () => {
    setLoadingGastos(true);
    try {
      const { data: rows, error } = await supabase
        .from('gastos_vendedor')
        .select('*')
        .order('data', { ascending: false });
      if (error) throw error;
      setGastos((rows || []).map(r => ({
        id: r.id,
        user_id: r.user_id,
        user_name: r.user_name,
        data: r.data,
        tipo_gasto: r.tipo_gasto,
        valor: Number(r.valor),
        observacao: r.observacao,
        comprovante_url: r.comprovante_url,
        comprovante_nome: r.comprovante_nome,
        criado_em: r.criado_em,
      })));
    } catch (err) {
      toast.error('Erro ao carregar gastos');
    } finally {
      setLoadingGastos(false);
    }
  };

  useEffect(() => {
    if (abaAtiva === 'gastos') carregarGastos();
  }, [abaAtiva]);

  const gastosFiltrados = gastos.filter(g => {
    const mesGasto = g.data.substring(0, 7);
    const mesOk = filtroGastoMes === 'todos' || mesGasto === filtroGastoMes;
    const vendOk = filtroGastoVendedor === 'todos' || g.user_id === filtroGastoVendedor;
    return mesOk && vendOk;
  });

  const totalGastosFiltrados = gastosFiltrados.reduce((acc, g) => acc + g.valor, 0);

  // Carrega meses publicados ao abrir o financeiro
  const carregarMesesPublicados = async () => {
    const { data: rows } = await supabase
      .from('financeiro_meses_publicados')
      .select('*')
      .order('mes_chave', { ascending: false });
    setMesesPublicados((rows || []).map(r => ({
      id: r.id,
      mesChave: r.mes_chave,
      mes: r.mes,
      ano: r.ano,
      totalReceitas: Number(r.total_receitas),
      totalDespesas: Number(r.total_despesas),
      saldo: Number(r.saldo),
      publicadoEm: r.publicado_em,
    })));
  };

  useEffect(() => {
    if (financeiroDesbloqueado) carregarMesesPublicados();
  }, [financeiroDesbloqueado]);

  // Comprovantes (modal)
  const [comprovanteModalUrl, setComprovanteModalUrl] = useState<string | null>(null);
  const [comprovanteModalNome, setComprovanteModalNome] = useState<string | null>(null);

  if (currentUser?.role !== 'gestor') {
    return (
      <div className="p-6 flex items-center justify-center min-h-96">
        <div className="text-center">
          <ShieldCheck className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
          <p className="text-muted-foreground">Acesso restrito a gestores.</p>
        </div>
      </div>
    );
  }

  const vendedores = data.users.filter(u => u.role === 'vendedor');

  const vendedorStats = vendedores.map(v => {
    const reais = getTotalVendidoReais(v.id, MONTH, YEAR);
    const kg = getTotalVendidoKg(v.id, MONTH, YEAR);
    const meta = data.metas.find(m => m.userId === v.id && m.month === MONTH && m.year === YEAR);
    const leads = data.leads.filter(l => l.responsavelId === v.id).length;
    const clientes = data.clientes.filter(c => c.responsavelId === v.id).length;
    const visitas = data.leads.filter(l => l.responsavelId === v.id && l.status === 'negociacao').length;
    const cotacoes = data.leads.filter(l => l.responsavelId === v.id && l.status === 'negociacao').length;
    const pct = meta ? Math.min(100, Math.round((reais / meta.metaReais) * 100)) : 0;
    return { user: v, reais, kg, meta, leads, clientes, visitas, cotacoes, pct };
  });

  const faturamentoData = vendedorStats.map(v => ({
    name: v.user.name.split(' ')[0],
    faturamento: v.reais,
    meta: v.meta?.metaReais || 0,
  }));

  // Agrupa vendas do mês por nome de empresa (independente de clienteId)
  const clienteVendas = (() => {
    const mapa: Record<string, number> = {};
    data.vendas
      .filter(v => vendaDoMes(v.dataEmissao, MONTH, YEAR))
      .forEach(v => {
        const nome = v.clienteNome?.trim() || '—';
        mapa[nome] = (mapa[nome] || 0) + v.valorTotal;
      });
    return Object.entries(mapa)
      .map(([nome, total]) => ({ nome, total }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);
  })();

  const totalReais = data.vendas
    .filter(v => vendaDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.valorTotal, 0);
  const totalKg = data.vendas
    .filter(v => vendaDoMes(v.dataEmissao, MONTH, YEAR))
    .reduce((s, v) => s + v.totalKg, 0);
  const metaEsc = data.metaEscritorio.find(m => m.month === MONTH && m.year === YEAR);


  const relatorios = [...(data.relatorios || [])].sort((a, b) => {
    if (a.ano !== b.ano) return b.ano - a.ano;
    return b.mes - a.mes;
  });

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Gestão</h1>
        <p className="text-muted-foreground text-sm mt-0.5">Visão completa do escritório</p>
      </div>

      <Tabs value={abaAtiva} onValueChange={v => {
        if (abaAtiva === 'financeiro' && v !== 'financeiro') {
          setFinanceiroDesbloqueado(false);
          setFinanceiroAbaModo('historico');
          setMesFinanceiroAberto(null);
        }
        if (abaAtiva === 'relatorios' && v !== 'relatorios') {
          setRelatoriosGeraisDesbloqueado(false);
          setRelatoriosPessoaisDesbloqueado(false);
          setRelatoriosView('menu');
        }
        setAbaAtiva(v);
      }}>
        <TabsList className="mb-4 flex-wrap h-auto gap-1 overflow-visible">
          <TabsTrigger value="dashboard"><BarChart3 className="w-4 h-4 mr-1.5" />Dashboard</TabsTrigger>
          <TabsTrigger value="gastos"><CircleDollarSign className="w-4 h-4 mr-1.5" />Gastos</TabsTrigger>
          <TabsTrigger value="desempenho"><Trophy className="w-4 h-4 mr-1.5" />Desempenho</TabsTrigger>

          {/* Divisor visual */}
          <div className="w-px h-6 bg-border mx-1 self-center" />

          {/* Aba Relatórios — ofuscada, nome aparece no hover */}
          <TabsTrigger
            value="relatorios"
            title="Relatórios"
            className="group relative gap-1 opacity-40 hover:opacity-100 transition-opacity duration-200 px-2.5"
          >
            <FileText className="w-4 h-4" />
            <Lock className="w-3 h-3" />
            <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-popover border border-border text-foreground text-xs rounded px-2 py-1 whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 z-50">
              Relatórios
            </span>
          </TabsTrigger>

          {/* Aba Financeiro — ofuscada, nome aparece no hover */}
          <TabsTrigger
            value="financeiro"
            title="Financeiro"
            className="group relative gap-1 opacity-40 hover:opacity-100 transition-opacity duration-200 px-2.5"
          >
            <DollarSign className="w-4 h-4" />
            <Lock className="w-3 h-3" />
            <span className="absolute -bottom-7 left-1/2 -translate-x-1/2 bg-popover border border-border text-foreground text-xs rounded px-2 py-1 whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity duration-150 z-50">
              Financeiro
            </span>
          </TabsTrigger>
        </TabsList>

        {/* DASHBOARD */}
        <TabsContent value="dashboard" className="space-y-6">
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
                <p className="text-xl font-bold text-foreground mt-1">{data.leads.filter(l => l.status !== 'negociacao_perdida').length}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-xs text-muted-foreground">Total Clientes</p>
                <p className="text-xl font-bold text-foreground mt-1">{data.clientes.filter(c => c.status === 'ativo').length}</p>
              </CardContent>
            </Card>
          </div>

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
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary" />
                  Novas Empresas — {MESES[MONTH - 1]}
                  <span className="ml-auto text-xs font-bold text-primary normal-case">
                    {empresasMesAtual.length} {empresasMesAtual.length === 1 ? 'empresa' : 'empresas'}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Barras por vendedor */}
                {loadingEmpresasMes ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  </div>
                ) : empresasPorVendedor.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">
                    Nenhuma empresa registrada em {MESES[MONTH - 1]} ainda.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {empresasPorVendedor.map(v => (
                      <div key={v.nome} className="flex items-center gap-3">
                        <span className="text-xs text-muted-foreground w-24 shrink-0 truncate">{v.nome}</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-primary rounded-full transition-all flex items-center justify-end pr-2"
                            style={{ width: `${Math.max(8, (v.total / maxEmpresasPorVendedor) * 100)}%` }}
                          >
                            <span className="text-white text-xs font-bold">{v.total}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Lista de empresas registradas com quem registrou */}
                {!loadingEmpresasMes && empresasMesAtual.length > 0 && (
                  <div className="border-t border-border pt-3">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">
                      Empresas registradas
                    </p>
                    <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                      {empresasMesAtual.map(e => (
                        <div key={e.id} className="flex items-center gap-2 text-sm">
                          <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="font-medium text-foreground truncate flex-1 min-w-0">{e.nomeEmpresa}</span>
                          <span className="text-xs text-muted-foreground shrink-0">{e.criadoEm && new Date(e.criadoEm + 'T12:00:00').toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })}</span>
                          <span className="text-xs font-medium text-primary shrink-0">{nomeUsuarioPorId(e.usuarioId)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Trophy className="w-4 h-4 text-primary" /> Top 5 Clientes — {MESES[MONTH - 1]}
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

        {/* RELATÓRIOS */}
        <TabsContent value="relatorios">
          {relatorioAberto ? (
            <RelatorioViewer rel={relatorioAberto} onBack={() => setRelatorioAberto(null)} />
          ) : relatoriosView === 'gerais' ? (
            relatoriosGeraisDesbloqueado ? (
              <div className="space-y-4">
                <Button variant="ghost" size="sm" onClick={() => setRelatoriosView('menu')} className="gap-1.5 text-muted-foreground">
                  <ArrowLeft className="w-4 h-4" /> Voltar às categorias
                </Button>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-primary" />
                    <p className="text-sm font-semibold text-foreground">Relatórios Gerais do Escritório</p>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {relatorios.length} {relatorios.length === 1 ? 'relatório disponível' : 'relatórios disponíveis'}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 flex-wrap">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const mesPrev = MONTH === 1 ? 12 : MONTH - 1;
                      const anoPrev = MONTH === 1 ? YEAR - 1 : YEAR;
                      forcarResetMes(mesPrev, anoPrev);
                    }}
                  >
                    <RefreshCw className="w-4 h-4 mr-1.5" />
                    Limpar Mês Anterior
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => gerarRelatorio(MONTH, YEAR)}
                    disabled={(data.relatorios || []).some(r => r.mes === MONTH && r.ano === YEAR)}
                  >
                    <FileText className="w-4 h-4 mr-1.5" />
                    Gerar Relatório do Mês Atual
                  </Button>
                </div>

                {relatorios.length === 0 ? (
                  <Card>
                    <CardContent className="p-12 text-center">
                      <FileText className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                      <p className="text-muted-foreground font-medium">Nenhum relatório disponível</p>
                      <p className="text-sm text-muted-foreground/70 mt-1">
                        Os relatórios são gerados automaticamente no final de cada mês.
                      </p>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {relatorios.map(rel => (
                      <Card
                        key={rel.id}
                        className="cursor-pointer hover:shadow-md transition-shadow"
                        onClick={() => setRelatorioAberto(rel)}
                      >
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="p-2.5 rounded-lg bg-primary/10">
                                <FileText className="w-5 h-5 text-primary" />
                              </div>
                              <div>
                                <p className="font-semibold text-foreground">
                                  Relatório — {MESES[rel.mes - 1]} de {rel.ano}
                                </p>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  Gerado em {new Date(rel.geradoEm).toLocaleDateString('pt-BR')}
                                  {' · '}
                                  {formatCurrency(rel.faturamentoTotal)} · {formatKg(rel.kgTotal)}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <div className="text-right hidden sm:block">
                                <p className="text-sm font-bold text-foreground">{formatCurrency(rel.faturamentoTotal)}</p>
                                <p className="text-xs text-muted-foreground">{formatKg(rel.kgTotal)}</p>
                              </div>
                              <ChevronRight className="w-4 h-4 text-muted-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <FinanceiroSenha
                titulo="Relatórios Gerais do Escritório"
                subtitulo="Digite a senha para acessar os relatórios gerais"
                senha={SENHA_RELATORIOS_GERAIS}
                onSuccess={() => setRelatoriosGeraisDesbloqueado(true)}
                onBack={() => setRelatoriosView('menu')}
              />
            )
          ) : relatoriosView === 'pessoais' ? (
            relatoriosPessoaisDesbloqueado ? (
              <div className="space-y-4">
                <Button variant="ghost" size="sm" onClick={() => setRelatoriosView('menu')} className="gap-1.5 text-muted-foreground">
                  <ArrowLeft className="w-4 h-4" /> Voltar às categorias
                </Button>
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-primary" />
                  <p className="text-sm font-semibold text-foreground">Relatórios Pessoais dos Vendedores</p>
                </div>
                <RelatoriosIndividuais />
              </div>
            ) : (
              <FinanceiroSenha
                titulo="Relatórios Pessoais"
                subtitulo="Digite a senha para acessar os relatórios individuais dos vendedores"
                senha={SENHA_RELATORIOS_PESSOAIS}
                onSuccess={() => setRelatoriosPessoaisDesbloqueado(true)}
                onBack={() => setRelatoriosView('menu')}
              />
            )
          ) : (
            // Menu de categorias
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-foreground">Relatórios</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Escolha uma categoria para visualizar. Cada categoria é protegida por senha.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Card
                  className="cursor-pointer hover:shadow-md transition-shadow group"
                  onClick={() => setRelatoriosView('gerais')}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="p-3 rounded-xl bg-primary/10">
                        <BarChart3 className="w-6 h-6 text-primary" />
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground bg-muted/50 rounded-full px-2 py-1">
                        <Lock className="w-3 h-3" /> Protegido
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-foreground mt-4">Relatórios Gerais do Escritório</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Faturamento e volume total, desempenho por vendedor, clientes, visitas e remuneração.
                    </p>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-primary mt-4 group-hover:gap-2.5 transition-all">
                      Acessar <ChevronRight className="w-4 h-4" />
                    </div>
                  </CardContent>
                </Card>

                <Card
                  className="cursor-pointer hover:shadow-md transition-shadow group"
                  onClick={() => setRelatoriosView('pessoais')}
                >
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between gap-3">
                      <div className="p-3 rounded-xl bg-chart-2/10">
                        <Users className="w-6 h-6 text-chart-2" />
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground bg-muted/50 rounded-full px-2 py-1">
                        <Lock className="w-3 h-3" /> Protegido
                      </span>
                    </div>
                    <h3 className="text-base font-semibold text-foreground mt-4">Relatórios Pessoais</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      Relatórios individuais de cada vendedor, com seus clientes, vendas e remuneração.
                    </p>
                    <div className="flex items-center gap-1.5 text-sm font-medium text-chart-2 mt-4 group-hover:gap-2.5 transition-all">
                      Acessar <ChevronRight className="w-4 h-4" />
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          )}
        </TabsContent>

        {/* FINANCEIRO */}
        <TabsContent value="financeiro">
          {!financeiroDesbloqueado ? (
            <FinanceiroSenha onSuccess={() => setFinanceiroDesbloqueado(true)} />
          ) : financeiroAbaModo === 'atual' ? (
            <div className="space-y-5">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setFinanceiroAbaModo('historico')}
                className="gap-1.5 text-muted-foreground"
              >
                <ArrowLeft className="w-4 h-4" /> Voltar ao Histórico
              </Button>
              <ComissaoMesTab
                mesChave={mesFinanceiroSel}
                onAtualizado={() => setFinRefresh(n => n + 1)}
              />
              <FinanceiroTab
                onPublicar={() => { setFinanceiroAbaModo('historico'); carregarMesesPublicados(); }}
                mesChaveControlado={mesFinanceiroSel}
                setMesChaveControlado={setMesFinanceiroSel}
                refreshSignal={finRefresh}
              />
            </div>
          ) : mesFinanceiroAberto ? (
            <FinanceiroMesViewer
              mesPublicado={mesFinanceiroAberto}
              onBack={() => setMesFinanceiroAberto(null)}
            />
          ) : (
            <div className="space-y-4">
              {/* Botão para acessar o mês atual */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-sm text-muted-foreground">
                  {mesesPublicados.length} {mesesPublicados.length === 1 ? 'mês publicado' : 'meses publicados'}
                </p>
                <Button
                  size="sm"
                  onClick={() => setFinanceiroAbaModo('atual')}
                >
                  <DollarSign className="w-4 h-4 mr-1.5" />
                  Financeiro {MESES[MONTH - 1]} (Atual)
                </Button>
              </div>

              {/* Lista de meses publicados */}
              {mesesPublicados.length === 0 ? (
                <Card>
                  <CardContent className="p-12 text-center">
                    <PiggyBank className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
                    <p className="text-muted-foreground font-medium">Nenhum mês publicado ainda</p>
                    <p className="text-sm text-muted-foreground/70 mt-1">
                      Use o botão "Financeiro {MESES[MONTH - 1]} (Atual)" para lançar e publicar o fechamento do mês.
                    </p>
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {mesesPublicados.map(mp => (
                    <Card
                      key={mp.id}
                      className="cursor-pointer hover:shadow-md transition-shadow"
                      onClick={() => setMesFinanceiroAberto(mp)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="p-2.5 rounded-lg bg-primary/10">
                              <DollarSign className="w-5 h-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-semibold text-foreground">
                                Financeiro — {MESES[mp.mes - 1]} de {mp.ano}
                              </p>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                Publicado em {new Date(mp.publicadoEm).toLocaleDateString('pt-BR')}
                                {' · '}
                                Receitas: {formatCurrency(mp.totalReceitas)} · Despesas: {formatCurrency(mp.totalDespesas)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right hidden sm:block">
                              <p className={`text-sm font-bold ${mp.saldo >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                                {mp.saldo >= 0 ? '+' : ''}{formatCurrency(mp.saldo)}
                              </p>
                              <p className="text-xs text-muted-foreground">saldo</p>
                            </div>
                            <ChevronRight className="w-4 h-4 text-muted-foreground" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* GASTOS VENDEDORES */}
        <TabsContent value="gastos" className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
            <div className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold">Gastos da Equipe</h2>
            </div>
            <Button size="sm" variant="outline" onClick={carregarGastos} disabled={loadingGastos}>
              <RefreshCw className={`w-4 h-4 mr-1.5 ${loadingGastos ? 'animate-spin' : ''}`} />
              Atualizar
            </Button>
          </div>

          {/* Filtros */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
              <Select value={filtroGastoMes} onValueChange={setFiltroGastoMes}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os meses</SelectItem>
                  {Array.from({ length: 12 }, (_, i) => {
                    const d = new Date(YEAR, i, 1);
                    const key = `${YEAR}-${String(i + 1).padStart(2, '0')}`;
                    return (
                      <SelectItem key={key} value={key}>
                        {d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
            </div>
            <Select value={filtroGastoVendedor} onValueChange={setFiltroGastoVendedor}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os vendedores</SelectItem>
                {data.users.filter(u => u.role === 'vendedor').map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Card resumo */}
          <Card>
            <CardContent className="pt-4 pb-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total de gastos no período</p>
                  <p className="text-2xl font-bold text-foreground">
                    {totalGastosFiltrados.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">{gastosFiltrados.length} registro(s)</p>
                </div>
                <CircleDollarSign className="w-10 h-10 text-muted-foreground/30" />
              </div>
            </CardContent>
          </Card>

          {/* Tabela de gastos */}
          {loadingGastos ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-5 h-5 animate-spin text-muted-foreground" />
            </div>
          ) : gastosFiltrados.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <CircleDollarSign className="w-10 h-10 text-muted-foreground/30 mb-3" />
              <p className="text-muted-foreground text-sm">Nenhum gasto registrado neste período.</p>
            </div>
          ) : (
            <div className="bg-card rounded-xl border border-border overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Vendedor</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Data</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Tipo</th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Valor</th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide hidden md:table-cell">Observação</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide">Comprovante</th>
                    <th className="px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wide text-center">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {gastosFiltrados.map(g => (
                    <tr key={g.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-medium text-foreground">{g.user_name}</td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {new Date(g.data + 'T00:00:00').toLocaleDateString('pt-BR')}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-primary/10 text-primary">
                          {g.tipo_gasto}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-foreground">
                        {g.valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground hidden md:table-cell max-w-xs">
                        <span className="truncate block">{g.observacao || '—'}</span>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {g.comprovante_url ? (
                          <button
                            onClick={() => { setComprovanteModalUrl(g.comprovante_url); setComprovanteModalNome(g.comprovante_nome); }}
                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Ver
                          </button>
                        ) : (
                          <span className="text-xs text-muted-foreground">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button
                          onClick={() => setDeleteGastoId(g.id)}
                          className="inline-flex items-center justify-center w-7 h-7 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                          title="Excluir gasto"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </TabsContent>

        {/* DESEMPENHO */}
        <TabsContent value="desempenho" className="space-y-4">
          <DesempenhoTab />
        </TabsContent>
      </Tabs>

      {/* Modal Comprovante */}
      <Dialog open={!!comprovanteModalUrl} onOpenChange={open => { if (!open) { setComprovanteModalUrl(null); setComprovanteModalNome(null); } }}>
        <DialogContent className="max-w-2xl w-full">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5 text-primary" />
              {comprovanteModalNome || 'Comprovante'}
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2 flex flex-col items-center gap-4">
            {comprovanteModalUrl && (() => {
              const isPdf = comprovanteModalUrl.toLowerCase().includes('.pdf') || comprovanteModalUrl.toLowerCase().includes('application/pdf');
              return isPdf ? (
                <iframe
                  src={comprovanteModalUrl}
                  className="w-full rounded border"
                  style={{ height: '70vh' }}
                  title="Comprovante PDF"
                />
              ) : (
                <img
                  src={comprovanteModalUrl}
                  alt="Comprovante"
                  className="max-w-full max-h-[70vh] rounded object-contain border"
                />
              );
            })()}
            <a
              href={comprovanteModalUrl ?? '#'}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
            >
              <ExternalLink className="w-4 h-4" />
              Abrir em nova aba
            </a>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog Excluir Gasto */}
      <Dialog open={!!deleteGastoId} onOpenChange={open => { if (!open) setDeleteGastoId(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Excluir Gasto
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground py-2">
            Tem certeza que deseja excluir este gasto? Essa ação não pode ser desfeita.
          </p>
          <div className="flex gap-3 justify-end mt-2">
            <Button variant="outline" onClick={() => setDeleteGastoId(null)} disabled={deletingGasto}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={() => deleteGastoId && deletarGasto(deleteGastoId)}
              disabled={deletingGasto}
            >
              {deletingGasto ? <RefreshCw className="w-4 h-4 animate-spin mr-2" /> : <Trash2 className="w-4 h-4 mr-2" />}
              Excluir
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}
