import { useMemo } from 'react';
import { Venda } from '@/types';
import { Button } from '@/components/ui/button';
import { Building2, ChevronLeft, ChevronRight, CalendarDays, Truck } from 'lucide-react';

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];

function formatCurrency(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
}

function parseMonth(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return { year: y, month: m - 1 }; // month 0-indexed
}

interface VendasCalendarProps {
  vendas: Venda[];
  selectedMonth: string;
  onPrev: () => void;
  onNext: () => void;
  onToday: () => void;
  onOrderClick: (v: Venda) => void;
}

export function VendasCalendar({ vendas, selectedMonth, onPrev, onNext, onToday, onOrderClick }: VendasCalendarProps) {
  const { year, month } = parseMonth(selectedMonth);

  // Agrupa pedidos por dia de entrega (dataEntrega) dentro do mês selecionado
  const pedidosPorDia = useMemo(() => {
    const map = new Map<number, Venda[]>();
    vendas.forEach(v => {
      if (!v.dataEntrega) return;
      // dataEntrega vem no formato YYYY-MM-DD
      if (v.dataEntrega.slice(0, 7) !== selectedMonth) return;
      const day = Number(v.dataEntrega.slice(8, 10));
      if (!map.has(day)) map.set(day, []);
      map.get(day)!.push(v);
    });
    // Ordena cada dia por valor
    map.forEach(lista => lista.sort((a, b) => b.valorTotal - a.valorTotal));
    return map;
  }, [vendas, selectedMonth]);

  // Construção da grade do mês
  const celulas = useMemo(() => {
    const primeiroDiaSemana = new Date(year, month, 1).getDay(); // 0 = domingo
    const diasNoMes = new Date(year, month + 1, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < primeiroDiaSemana; i++) arr.push(null);
    for (let d = 1; d <= diasNoMes; d++) arr.push(d);
    // Completa para múltiplo de 7 (6 linhas fixas para layout estável)
    while (arr.length % 7 !== 0 || arr.length < 42) arr.push(null);
    return arr.slice(0, 42);
  }, [year, month]);

  const hoje = new Date();
  const isMesAtual = hoje.getFullYear() === year && hoje.getMonth() === month;
  const hojeDia = isMesAtual ? hoje.getDate() : -1;

  const totalPedidosMes = Array.from(pedidosPorDia.values()).reduce((s, l) => s + l.length, 0);
  const faturamentoMes = Array.from(pedidosPorDia.values()).flat().reduce((s, v) => s + v.valorTotal, 0);
  const diasComEntrega = pedidosPorDia.size;

  return (
    <div className="bg-card rounded-xl border border-border overflow-hidden">
      {/* Cabeçalho do calendário */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 border-b border-border bg-muted/30">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center">
            <CalendarDays className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground leading-tight">{MESES[month]} {year}</h2>
            <p className="text-xs text-muted-foreground">
              {totalPedidosMes} pedido{totalPedidosMes === 1 ? '' : 's'} · {diasComEntrega} dia{diasComEntrega === 1 ? '' : 's'} com entrega · {formatCurrency(faturamentoMes)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onToday}>
            <CalendarDays className="w-3.5 h-3.5 mr-1.5" /> Hoje
          </Button>
          <div className="flex items-center">
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-r-none" onClick={onPrev}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8 rounded-l-none border-l-0" onClick={onNext}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Cabeçalho dos dias da semana */}
      <div className="grid grid-cols-7 border-b border-border bg-muted/20">
        {DIAS_SEMANA.map((d, i) => (
          <div
            key={d}
            className={`px-2 py-2 text-[11px] font-semibold uppercase tracking-wide text-center ${
              i === 0 || i === 6 ? 'text-muted-foreground' : 'text-muted-foreground'
            }`}
          >
            {d}
          </div>
        ))}
      </div>

      {/* Grade de dias */}
      <div className="grid grid-cols-7 auto-rows-fr">
        {celulas.map((dia, idx) => {
          const isWeekend = idx % 7 === 0 || idx % 7 === 6;
          if (dia === null) {
            return <div key={idx} className={`min-h-[120px] border-b border-r border-border/60 ${isWeekend ? 'bg-muted/10' : ''}`} />;
          }
          const pedidos = pedidosPorDia.get(dia) || [];
          const isToday = dia === hojeDia;
          const maxVisiveis = 3;
          const extras = pedidos.length - maxVisiveis;

          return (
            <div
              key={idx}
              className={`min-h-[120px] border-b border-r border-border/60 p-1.5 flex flex-col gap-1 transition-colors group ${
                isWeekend ? 'bg-muted/10' : ''
              } ${isToday ? 'bg-primary/5' : ''} hover:bg-muted/20`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`flex items-center justify-center text-xs font-semibold w-6 h-6 rounded-full ${
                    isToday
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground group-hover:text-foreground'
                  }`}
                >
                  {dia}
                </span>
                {pedidos.length > 0 && (
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 py-0.5 rounded-full">
                    {pedidos.length}
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 overflow-hidden">
                {pedidos.slice(0, maxVisiveis).map((v) => (
                  <button
                    key={v.id}
                    onClick={() => onOrderClick(v)}
                    className="text-left w-full bg-primary/10 hover:bg-primary/20 border border-primary/20 rounded-md px-1.5 py-1 transition-colors"
                    title={`${v.clienteNome} · ${formatCurrency(v.valorTotal)}`}
                  >
                    <div className="flex items-center gap-1 min-w-0">
                      <Truck className="w-2.5 h-2.5 text-primary shrink-0" />
                      <span className="text-[11px] font-semibold text-primary truncate leading-tight">
                        {v.clienteNome}
                      </span>
                    </div>
                    <p className="text-[10px] font-medium text-foreground/70 leading-tight">
                      {formatCurrency(v.valorTotal)} · {(v.totalKg / 1000).toFixed(1)}t
                    </p>
                  </button>
                ))}
                {extras > 0 && (
                  <button
                    onClick={() => pedidos[0] && onOrderClick(pedidos[0])}
                    className="text-[10px] font-medium text-muted-foreground hover:text-foreground px-1.5 text-center"
                  >
                    + {extras} outro{extras === 1 ? '' : 's'}
                  </button>
                )}
                {pedidos.length === 0 && (
                  <div className="flex-1 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <Building2 className="w-3.5 h-3.5 text-muted-foreground/40" />
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
