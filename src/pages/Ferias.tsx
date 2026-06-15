import { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Ferias } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Umbrella, CalendarDays, Plus, Trash2, Info, Users, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DateRange } from 'react-day-picker';

const DIAS_LIVRES_TOTAL = 25;
const MAX_PERIODOS = 3;

function diffDias(inicio: Date, fim: Date): number {
  return Math.round((fim.getTime() - inicio.getTime()) / (1000 * 60 * 60 * 24)) + 1;
}
function toISO(d: Date): string { return d.toISOString().split("T")[0]; }
function fromISO(s: string): Date { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
function formatData(s: string): string {
  if (!s) return "";
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

const CORES = [
  { bg: "bg-blue-500/15 border-blue-400/40", dot: "bg-blue-500", text: "text-blue-700 dark:text-blue-300", label: "Período 1" },
  { bg: "bg-emerald-500/15 border-emerald-400/40", dot: "bg-emerald-500", text: "text-emerald-700 dark:text-emerald-300", label: "Período 2" },
  { bg: "bg-amber-500/15 border-amber-400/40", dot: "bg-amber-500", text: "text-amber-700 dark:text-amber-300", label: "Período 3" },
];
export default function FeriasPage() {
  const { currentUser, data, saveFerias } = useApp();
  const isAdmin = currentUser?.role === "gestor";
  const [aba, setAba] = useState<"minha" | "equipe">("minha");
  const [userIdVis, setUserIdVis] = useState(currentUser?.id ?? "");
  const userId = isAdmin && aba === "equipe" ? userIdVis : (currentUser?.id ?? "");
  const userAtual = data.users.find(u => u.id === userId);
  const feriasLivresSalvas = data.ferias.filter(f => f.userId === userId && f.tipo === "livre");
  const [periodos, setPeriodos] = useState<(DateRange | undefined)[]>(() =>
    feriasLivresSalvas.length > 0
      ? feriasLivresSalvas.map(f => ({ from: fromISO(f.dataInicio), to: fromISO(f.dataFim) }))
      : [undefined]
  );
  const [pickerIdx, setPickerIdx] = useState<number | null>(null);
  const [calMonth, setCalMonth] = useState<Date>(new Date());
  const anoAtual = new Date().getFullYear();
  const feriasFixasInicio = new Date(anoAtual, 11, 21);
  const feriasFixasFim = new Date(anoAtual + 1, 0, 10);
  const diasUsados = useMemo(() =>
    periodos.reduce((acc, p) => (p?.from && p?.to ? acc + diffDias(p.from, p.to) : acc), 0),
    [periodos]
  );
  const diasRestantes = DIAS_LIVRES_TOTAL - diasUsados;
  const numeroPeriodosDefinidos = periodos.filter(p => p?.from && p?.to).length;
  const periodoUnico = numeroPeriodosDefinidos === 1;

  // modifiers para calendário
  const modifiers: Record<string, Date[]> = { ferias_fixas: [], p0: [], p1: [], p2: [], p0s: [], p0e: [], p1s: [], p1e: [], p2s: [], p2e: [] };
  { const c = new Date(feriasFixasInicio); while (c <= feriasFixasFim) { modifiers.ferias_fixas.push(new Date(c)); c.setDate(c.getDate() + 1); } }
  periodos.forEach((p, i) => {
    if (!p?.from || !p?.to) return;
    (modifiers as any)["p" + i + "s"] = [new Date(p.from)];
    (modifiers as any)["p" + i + "e"] = [new Date(p.to)];
    const c = new Date(p.from); c.setDate(c.getDate() + 1);
    while (c < p.to) { (modifiers as any)["p" + i].push(new Date(c)); c.setDate(c.getDate() + 1); }
  });
  const modifiersClassNames: Record<string, string> = {
    ferias_fixas: "bg-primary/20 text-primary font-semibold rounded-md",
    p0: "bg-blue-500/20 rounded-none", p1: "bg-emerald-500/20 rounded-none", p2: "bg-amber-500/20 rounded-none",
    p0s: "bg-blue-500 !text-white font-bold rounded-l-full", p0e: "bg-blue-500 !text-white font-bold rounded-r-full",
    p1s: "bg-emerald-500 !text-white font-bold rounded-l-full", p1e: "bg-emerald-500 !text-white font-bold rounded-r-full",
    p2s: "bg-amber-500 !text-white font-bold rounded-l-full", p2e: "bg-amber-500 !text-white font-bold rounded-r-full",
  };
  const handleDayClick = (day: Date) => {
    if (pickerIdx === null) return;
    setPeriodos(prev => {
      const next = [...prev];
      const cur = next[pickerIdx];
      if (!cur?.from || (cur.from && cur.to)) { next[pickerIdx] = { from: day, to: undefined }; }
      else if (day < cur.from) { next[pickerIdx] = { from: day, to: cur.from }; setPickerIdx(null); }
      else { next[pickerIdx] = { from: cur.from, to: day }; setPickerIdx(null); }
      return next;
    });
  };
  const handleSave = async () => {
    const validos = periodos.filter((p): p is { from: Date; to: Date } => !!(p?.from && p?.to));
    await saveFerias(userId, validos.map(p => ({ inicio: toISO(p.from), fim: toISO(p.to) })));
  };
  const addPeriodo = () => { if (periodos.length < MAX_PERIODOS) setPeriodos(prev => [...prev, undefined]); };
  const removePeriodo = (i: number) => {
    setPeriodos(prev => { const n = prev.filter((_, idx) => idx !== i); return n.length === 0 ? [undefined] : n; });
    if (pickerIdx === i) setPickerIdx(null);
  };
  const vendedores = data.users.filter(u => u.role === "vendedor");

  return (
    <div className="flex flex-col h-full overflow-auto">
      <div className="px-6 py-4 border-b border-border bg-card shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Umbrella className="w-5 h-5 text-primary" />
            <div>
              <h1 className="text-xl font-bold text-foreground">Férias</h1>
              <p className="text-xs text-muted-foreground">Gerencie seus períodos de férias</p>
            </div>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-1 bg-muted rounded-lg p-1">
              <button onClick={() => setAba("minha")} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", aba === "minha" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                Minhas Férias
              </button>
              <button onClick={() => setAba("equipe")} className={cn("px-3 py-1.5 rounded-md text-xs font-medium transition-colors", aba === "equipe" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                <Users className="w-3.5 h-3.5 inline mr-1" />Equipe
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-6">
        {isAdmin && aba === "equipe" ? (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vendedores.map(v => {
                const fv = data.ferias.filter(f => f.userId === v.id && f.tipo === "livre");
                return (
                  <Card key={v.id} className="cursor-pointer hover:border-primary/40 transition-colors" onClick={() => { setUserIdVis(v.id); setAba("minha"); setPeriodos(fv.length > 0 ? fv.map(f => ({ from: fromISO(f.dataInicio), to: fromISO(f.dataFim) })) : [undefined]); setPickerIdx(null); }}>
                    <CardContent className="p-5">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center shrink-0 overflow-hidden">
                          {v.avatar ? <img src={v.avatar} alt={v.name} className="w-full h-full object-cover" /> : <span className="text-white font-bold text-sm">{v.name.charAt(0)}</span>}
                        </div>
                        <div><p className="font-semibold text-foreground text-sm">{v.name}</p><p className="text-xs text-muted-foreground">@{v.username}</p></div>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between bg-primary/10 rounded-lg px-3 py-2">
                          <span className="text-xs text-primary font-medium">Férias Fixas (20 dias)</span>
                          <span className="text-xs text-muted-foreground">21/dez – 10/jan</span>
                        </div>
                        {fv.length === 0 ? (
                          <div className="flex items-center gap-2 bg-muted/40 rounded-lg px-3 py-2">
                            <Info className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span className="text-xs text-muted-foreground">Nenhum período livre agendado</span>
                          </div>
                        ) : fv.map((f, i) => {
                          const dias = diffDias(fromISO(f.dataInicio), fromISO(f.dataFim));
                          return (<div key={f.id} className={cn("flex items-center justify-between rounded-lg px-3 py-2 border", CORES[i % 3].bg, CORES[i % 3].text)}><span className="text-xs font-medium">{CORES[i % 3].label}</span><span className="text-xs">{formatData(f.dataInicio)} – {formatData(f.dataFim)} ({dias}d)</span></div>);
                        })}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-4">
              {isAdmin && userAtual && userAtual.id !== currentUser?.id && (
                <Alert className="border-primary/30 bg-primary/5"><Info className="w-4 h-4 text-primary" /><AlertDescription className="text-xs">Editando férias de <strong>{userAtual.name}</strong>.</AlertDescription></Alert>
              )}
              <Card><CardContent className="p-5">
                <div className="flex items-center gap-2 mb-4"><CalendarDays className="w-4 h-4 text-primary" /><h2 className="text-sm font-semibold text-foreground">Resumo de Dias</h2></div>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" /><span className="text-sm text-foreground">Férias Fixas</span></div>
                    <div className="text-right"><p className="text-sm font-bold text-foreground">20 dias</p><p className="text-xs text-muted-foreground">21 dez – 10 jan</p></div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2"><div className={cn("w-2.5 h-2.5 rounded-full shrink-0", diasRestantes < 0 ? "bg-destructive" : "bg-blue-500")} /><span className="text-sm text-foreground">Férias Livres</span></div>
                    <div className="text-right"><p className={cn("text-sm font-bold", diasRestantes < 0 ? "text-destructive" : "text-foreground")}>{diasUsados} / {DIAS_LIVRES_TOTAL} dias</p><p className={cn("text-xs", diasRestantes < 0 ? "text-destructive" : "text-muted-foreground")}>{diasRestantes < 0 ? (Math.abs(diasRestantes) + " dias excedidos") : (diasRestantes + " restantes")}</p></div>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden"><div className={cn("h-full rounded-full transition-all", diasRestantes < 0 ? "bg-destructive" : "bg-blue-500")} style={{ width: Math.min(100, (diasUsados / DIAS_LIVRES_TOTAL) * 100) + "%" }} /></div>
                </div>
              </CardContent></Card>
              {periodoUnico && (<Alert className="border-amber-400/40 bg-amber-500/10"><AlertDescription className="text-xs text-amber-700 dark:text-amber-300"><strong>Atenção:</strong> Com apenas 1 período de férias, você receberá somente comissão — o salário fixo não é pago nessa modalidade.</AlertDescription></Alert>)}
              {diasRestantes < 0 && (<Alert variant="destructive"><AlertDescription className="text-xs">Você excedeu o limite de 25 dias. Remova dias antes de salvar.</AlertDescription></Alert>)}
              <Card className="border-primary/20"><CardHeader className="pb-2 pt-4 px-4"><CardTitle className="text-sm font-semibold flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0" />Férias Fixas — 20 dias</CardTitle></CardHeader>
              <CardContent className="px-4 pb-4"><div className="flex items-center justify-between bg-primary/10 rounded-lg px-3 py-2.5"><span className="text-xs text-primary font-medium">21 de dezembro – 10 de janeiro</span><span className="text-xs text-muted-foreground bg-background rounded px-1.5 py-0.5">Automático</span></div></CardContent></Card>
              <Card><CardHeader className="pb-2 pt-4 px-4">
                <div className="flex items-center justify-between"><CardTitle className="text-sm font-semibold flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />Férias Livres — {DIAS_LIVRES_TOTAL} dias</CardTitle><span className="text-xs text-muted-foreground">até {MAX_PERIODOS}x</span></div>
              </CardHeader>
              <CardContent className="px-4 pb-4 space-y-3">
                {periodos.map((p, i) => {
                  const cor = CORES[i];
                  const dias = p?.from && p?.to ? diffDias(p.from, p.to) : 0;
                  const isActive = pickerIdx === i;
                  return (
                    <div key={i} className={cn("rounded-xl border transition-all", isActive ? cor.bg + " ring-2 ring-primary/30" : "border-border bg-muted/20")}>
                      <div className="flex items-center gap-2 px-3 py-2.5">
                        <div className={cn("w-2.5 h-2.5 rounded-full shrink-0", cor.dot)} />
                        <span className="text-xs font-semibold text-foreground flex-1">{cor.label}</span>
                        {dias > 0 && <span className="text-xs text-muted-foreground mr-1">{dias} dias</span>}
                        {periodos.length > 1 && (<button onClick={() => removePeriodo(i)} className="text-muted-foreground hover:text-destructive transition-colors ml-1"><Trash2 className="w-3.5 h-3.5" /></button>)}
                      </div>
                      {p?.from && p?.to ? (
                        <div className="flex items-center gap-2 px-3 pb-3 cursor-pointer" onClick={() => setPickerIdx(isActive ? null : i)}>
                          <CalendarDays className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="text-xs text-foreground">{formatData(toISO(p.from))} – {formatData(toISO(p.to))}</span>
                          <span className="text-xs text-muted-foreground ml-auto">{isActive ? "fechar" : "editar"}</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 px-3 pb-3 cursor-pointer" onClick={() => setPickerIdx(isActive ? null : i)}>
                          <Plus className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                          <span className="text-xs text-muted-foreground">{isActive ? "Clique no início do período no calendário" : "Clique para definir período"}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
                {periodos.length < MAX_PERIODOS && (<button onClick={addPeriodo} className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg border border-dashed border-border text-xs text-muted-foreground hover:border-primary/40 hover:text-primary transition-colors"><Plus className="w-3.5 h-3.5" /> Adicionar período</button>)}
              </CardContent></Card>
              <Button className="w-full" onClick={handleSave} disabled={diasRestantes < 0}><CheckCircle2 className="w-4 h-4 mr-2" /> Salvar Férias</Button>
            </div>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Calendário</h2>
                {pickerIdx !== null && (
                  <span className="text-xs text-primary animate-pulse">
                    Selecionando {CORES[pickerIdx].label} — clique no 1º dia
                  </span>
                )}
              </div>
              <Card><CardContent className="p-3">
                <Calendar
                  mode="single"
                  month={calMonth}
                  onMonthChange={setCalMonth}
                  onDayClick={handleDayClick}
                  modifiers={modifiers}
                  modifiersClassNames={modifiersClassNames}
                  className="w-full"
                  showOutsideDays={false}
                />
              </CardContent></Card>
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground mb-2">Legenda</p>
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-sm bg-primary/20 border border-primary/30 shrink-0" />
                  <span className="text-xs text-muted-foreground">Férias fixas (automático)</span>
                </div>
                {CORES.map((c, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className={cn("w-3 h-3 rounded-sm shrink-0", c.dot.replace("bg-", "bg-") + "/30")} style={{background: i===0?"rgb(59 130 246 / 0.3)":i===1?"rgb(16 185 129 / 0.3)":"rgb(245 158 11 / 0.3)"}} />
                    <span className="text-xs text-muted-foreground">{c.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
