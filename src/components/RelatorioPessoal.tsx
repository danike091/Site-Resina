import { Building2, Package, DollarSign, UserPlus, MapPin, Target, ArrowRight, FileDown, Wallet, Handshake, CheckCircle2, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { RelatorioPessoalPayload } from '@/lib/relatorio-pessoal';
import { exportarRelatorioPessoalPDF } from '@/lib/relatorio-pessoal';

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}

export function RelatorioPessoalView({ p }: { p: RelatorioPessoalPayload }) {
  return (
    <div className="space-y-4">
      {/* Cabeçalho */}
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-lg font-bold text-foreground">
            Relatório Individual — {p.mesNome} de {p.ano}
          </h3>
          <p className="text-xs text-muted-foreground">
            {p.nome} (@{p.username}) · Gerado em {new Date(p.geradoEm).toLocaleDateString('pt-BR')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => exportarRelatorioPessoalPDF(p)}
          className="gap-1.5"
        >
          <FileDown className="w-4 h-4" /> Exportar PDF
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <DollarSign className="w-3.5 h-3.5 text-emerald-600" />
              <p className="text-xs text-muted-foreground font-medium uppercase">Faturamento</p>
            </div>
            <p className="text-lg font-bold text-foreground">{formatCurrency(p.totalReais)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <Package className="w-3.5 h-3.5 text-chart-2" />
              <p className="text-xs text-muted-foreground font-medium uppercase">Volume</p>
            </div>
            <p className="text-lg font-bold text-foreground">{formatKg(p.totalKg)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <Building2 className="w-3.5 h-3.5 text-primary" />
              <p className="text-xs text-muted-foreground font-medium uppercase">Empresas vendidas</p>
            </div>
            <p className="text-lg font-bold text-foreground">{p.numEmpresasVendidas}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-1.5">
              <Wallet className="w-3.5 h-3.5 text-chart-3" />
              <p className="text-xs text-muted-foreground font-medium uppercase">A receber</p>
            </div>
            <p className="text-lg font-bold text-foreground">{formatCurrency(p.totalRecebido)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Resumo de métricas */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold">Resumo do mês</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-0">
          {[
            { icon: <DollarSign className="w-3.5 h-3.5" />, label: 'Vendas realizadas', value: String(p.numVendas) },
            { icon: <UserPlus className="w-3.5 h-3.5" />, label: 'Novos clientes abertos', value: String(p.novosClientes) },
            { icon: <MapPin className="w-3.5 h-3.5" />, label: 'Visitas feitas', value: String(p.visitasFeitas) },
            { icon: <Target className="w-3.5 h-3.5" />, label: 'Prospecção — registradas', value: String(p.prospeccaoRegistradas) },
            { icon: <ArrowRight className="w-3.5 h-3.5" />, label: 'Prospecção — importou resultado', value: String(p.prospeccaoResultados) },
            { icon: <ArrowRight className="w-3.5 h-3.5" />, label: 'Prospecção — progrediu p/ lead', value: String(p.progrediuParaLead) },
          ].map(m => (
            <div key={m.label} className="bg-muted/40 rounded-lg p-3">
              <div className="flex items-center gap-1.5 text-muted-foreground mb-1">{m.icon}<span className="text-[11px]">{m.label}</span></div>
              <p className="text-base font-bold text-foreground">{m.value}</p>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Financeiro */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Wallet className="w-4 h-4 text-primary" /> Remuneração (do Financeiro)
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0 space-y-2">
          <div className="flex justify-between text-sm bg-muted/30 rounded-lg px-3 py-2">
            <span className="text-muted-foreground">Salário fixo</span>
            <span className="font-semibold text-foreground">{formatCurrency(p.salarioFixo)}</span>
          </div>
          <div className="flex justify-between text-sm bg-muted/30 rounded-lg px-3 py-2">
            <span className="text-muted-foreground">Comissão</span>
            <span className="font-semibold text-emerald-700">{formatCurrency(p.comissao)}</span>
          </div>
          <div className="flex justify-between text-sm bg-primary/10 rounded-lg px-3 py-2">
            <span className="font-medium text-foreground">Total a receber</span>
            <span className="font-bold text-primary">{formatCurrency(p.totalRecebido)}</span>
          </div>
        </CardContent>
      </Card>

      {/* Clientes vendidos */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Building2 className="w-4 h-4 text-primary" /> Clientes vendidos no mês
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {p.clientes.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma venda registrada no período.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Empresa</th>
                    <th className="text-center px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Vendas</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Quantidade</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {p.clientes.map((c, i) => (
                    <tr key={c.nome + i} className="hover:bg-muted/20">
                      <td className="px-4 py-2.5 font-medium text-foreground">{c.nome}</td>
                      <td className="px-4 py-2.5 text-center text-muted-foreground">{c.vendas}</td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground">{formatKg(c.kg)}</td>
                      <td className="px-4 py-2.5 text-right font-bold text-foreground">{formatCurrency(c.valor)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/30">
                    <td className="px-4 py-2.5 font-semibold text-foreground" colSpan={2}>Total</td>
                    <td className="px-4 py-2.5 text-right font-semibold text-foreground">{formatKg(p.totalKg)}</td>
                    <td className="px-4 py-2.5 text-right font-bold text-primary">{formatCurrency(p.totalReais)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Negociações registradas no mês (aprovadas + perdidas) — só do vendedor */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Handshake className="w-4 h-4 text-amber-500" /> Negociações registradas no mês
            </CardTitle>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {(p.negociacoes || []).filter(n => n.status === 'aprovada').length} aprovada{(p.negociacoes || []).filter(n => n.status === 'aprovada').length === 1 ? '' : 's'}
              </span>
              <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                <XCircle className="w-3.5 h-3.5" />
                {(p.negociacoes || []).filter(n => n.status === 'perdida').length} perdida{(p.negociacoes || []).filter(n => n.status === 'perdida').length === 1 ? '' : 's'}
              </span>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {(!p.negociacoes || p.negociacoes.length === 0) ? (
            <p className="text-sm text-muted-foreground text-center py-6">Nenhuma negociação registrada no período.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/40">
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Data</th>
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Empresa</th>
                    <th className="text-left px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Material</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Qtd.</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Valor</th>
                    <th className="text-center px-4 py-2 text-xs font-semibold text-muted-foreground uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {(p.negociacoes || []).map(n => (
                    <tr key={n.id} className="hover:bg-muted/20 align-top">
                      <td className="px-4 py-2.5 text-muted-foreground whitespace-nowrap">
                        {n.data ? new Date(n.data + 'T12:00:00').toLocaleDateString('pt-BR') : '—'}
                      </td>
                      <td className="px-4 py-2.5 font-medium text-foreground">
                        <span className="truncate max-w-[160px] inline-block align-bottom">{n.empresa}</span>
                      </td>
                      <td className="px-4 py-2.5 text-muted-foreground">
                        <span className="truncate max-w-[140px] inline-block align-bottom">{n.material}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right text-muted-foreground whitespace-nowrap">{formatKg(n.quantidade)}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-foreground whitespace-nowrap">
                        {n.valor > 0 ? formatCurrency(n.valor) : '—'}
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        {n.status === 'aprovada' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" /> Aprovada
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-red-700 dark:text-red-300 bg-red-500/15 px-2 py-0.5 rounded-full">
                            <XCircle className="w-3 h-3" /> Perdida
                          </span>
                        )}
                        {n.status === 'perdida' && n.motivo && (
                          <p className="text-[11px] text-muted-foreground mt-1 max-w-[200px]">{n.motivo}</p>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
