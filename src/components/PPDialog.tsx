// PP — quadro onde os vendedores registram clientes que usam PP
import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  Layers, Plus, Trash2, Building2, Coins, Boxes, Trophy, TrendingUp, User, Filter, Save,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface GradeItem {
  grade: string;
  quantidade: string;
  preco: string | number | null;
}

interface Registro {
  id: string;
  vendedor_id: string;
  nome_empresa: string;
  vende_pe: boolean;
  grades: GradeItem[];
  criado_em: string;
}

const fmtMoeda = (v: number | string | null): string => {
  if (v == null || v === '') return '—';
  const n = typeof v === 'number' ? v : parseFloat(String(v).replace(',', '.'));
  if (isNaN(n)) return '—';
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
};

const fmtData = (iso: string | null): string => {
  if (!iso) return '—';
  try {
    const d = iso.includes('T') ? new Date(iso) : new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('pt-BR');
  } catch {
    return iso;
  }
};

type VendePE = 'sim' | 'nao' | 'desconhecido';

interface FormState {
  nomeEmpresa: string;
  vendePE: VendePE;
  grades: GradeItem[];
}

const emptyForm: FormState = {
  nomeEmpresa: '',
  vendePE: 'nao',
  grades: [{ grade: '', quantidade: '', preco: '' }],
};

const vendePEOptions: { value: VendePE; label: string }[] = [
  { value: 'sim', label: 'Sim, já vende' },
  { value: 'nao', label: 'Não vende' },
  { value: 'desconhecido', label: 'Não sei / não informado' },
];

export function PPDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { currentUser, data } = useApp();

  const [lista, setLista] = useState<Registro[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroVendedor, setFiltroVendedor] = useState<string>('todos');

  const [form, setForm] = useState<FormState>(emptyForm);
  const [enviando, setEnviando] = useState(false);

  const nomeVendedor = (id: string) => data.users.find(u => u.id === id)?.name || 'Vendedor';

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rows, error } = await supabase
        .from('pp_registros')
        .select('*')
        .order('criado_em', { ascending: false });
      if (error) throw error;
      setLista((rows || []) as Registro[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar';
      toast.error('Erro ao carregar registros: ' + msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) carregar();
  }, [open, carregar]);

  // ── Ranking de grades mais registradas ──
  const ranking = useMemo(() => {
    const map = new Map<string, { grade: string; count: number; empresas: Set<string> }>();
    for (const r of lista) {
      for (const g of (r.grades || [])) {
        const key = (g.grade || '').trim();
        if (!key) continue;
        const prev = map.get(key) || { grade: key, count: 0, empresas: new Set<string>() };
        prev.count += 1;
        prev.empresas.add(r.nome_empresa);
        map.set(key, prev);
      }
    }
    return Array.from(map.values())
      .map(v => ({ grade: v.grade, count: v.count, empresas: v.empresas.size }))
      .sort((a, b) => b.count - a.count || b.empresas - a.empresas);
  }, [lista]);

  const vendedoresComRegistro = Array.from(new Set(lista.map(r => r.vendedor_id)))
    .map(id => ({ id, nome: nomeVendedor(id) }))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  const visiveis = filtroVendedor === 'todos'
    ? lista
    : lista.filter(r => r.vendedor_id === filtroVendedor);

  // ── Manipulação do form de grades ──
  const addGrade = () =>
    setForm(f => ({ ...f, grades: [...f.grades, { grade: '', quantidade: '', preco: '' }] }));

  const removeGrade = (i: number) =>
    setForm(f => ({ ...f, grades: f.grades.filter((_, idx) => idx !== i) }));

  const setGradeField = (i: number, campo: keyof GradeItem, valor: string) =>
    setForm(f => ({
      ...f,
      grades: f.grades.map((g, idx) => (idx === i ? { ...g, [campo]: valor } : g)),
    }));

  const submeter = async () => {
    if (!currentUser) return;
    if (!form.nomeEmpresa.trim()) { toast.error('Informe o nome da empresa.'); return; }

    const gradesLimpa = form.grades
      .map(g => ({ ...g, grade: g.grade.trim(), quantidade: g.quantidade.trim() }))
      .filter(g => g.grade || g.quantidade);

    if (gradesLimpa.length === 0) {
      toast.error('Adicione ao menos uma grade com nome.');
      return;
    }
    for (const g of gradesLimpa) {
      if (!g.grade) { toast.error('Preencha o nome de todas as grades.'); return; }
    }

    const vendePeBool = form.vendePE === 'sim';
    const payloadGrades = gradesLimpa.map(g => ({
      grade: g.grade,
      quantidade: g.quantidade,
      preco: g.preco && String(g.preco).trim() ? parseFloat(String(g.preco).replace(',', '.')) : null,
    }));

    setEnviando(true);
    try {
      const { data: row, error } = await supabase
        .from('pp_registros')
        .insert({
          vendedor_id: currentUser.id,
          nome_empresa: form.nomeEmpresa.trim(),
          vende_pe: vendePeBool,
          grades: payloadGrades,
        })
        .select()
        .single();
      if (error) throw error;
      setLista(prev => [row as Registro, ...prev]);
      setForm(emptyForm);
      toast.success('Registro salvo!', {
        description: `${form.nomeEmpresa.trim()} foi adicionado ao quadro de PP.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar';
      toast.error('Erro ao salvar registro: ' + msg);
    } finally {
      setEnviando(false);
    }
  };

  const renderRegistro = (r: Registro) => {
    const vendedor = nomeVendedor(r.vendedor_id);
    return (
      <Card key={r.id} className="border">
        <CardContent className="p-3 space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 bg-amber-500/15">
                <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground leading-tight break-words">{r.nome_empresa}</p>
                <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                  <User className="w-2.5 h-2.5" /> {vendedor}
                </p>
              </div>
            </div>
            <Badge
              variant="outline"
              className={cn(
                "gap-1 shrink-0",
                r.vende_pe
                  ? "border-emerald-300 text-emerald-700 dark:text-emerald-400 bg-emerald-500/10"
                  : "border-border text-muted-foreground"
              )}
            >
              <Boxes className="w-3 h-3" />
              {r.vende_pe ? 'Já vende PE' : 'Não vende PE'}
            </Badge>
          </div>

          <div className="space-y-1.5">
            {r.grades && r.grades.length > 0 ? (
              r.grades.map((g, i) => (
                <div key={i} className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 px-2 py-1.5 text-xs">
                  <div className="min-w-0">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Layers className="w-3 h-3" /> Grade
                    </span>
                    <span className="font-semibold text-foreground block truncate">{g.grade}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Boxes className="w-3 h-3" /> Qtd
                    </span>
                    <span className="font-semibold text-foreground block truncate">{g.quantidade || '—'}</span>
                  </div>
                  <div className="min-w-0">
                    <span className="text-muted-foreground flex items-center gap-1">
                      <Coins className="w-3 h-3" /> Preço
                    </span>
                    <span className="font-semibold text-foreground block truncate">{fmtMoeda(g.preco)}</span>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-muted-foreground italic">Sem grades informadas.</p>
            )}
          </div>

          <p className="text-[10px] text-muted-foreground">Registrado em {fmtData(r.criado_em)}</p>
        </CardContent>
      </Card>
    );
  };

  const maxCount = ranking[0]?.count || 1;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500/15 flex items-center justify-center">
              <Layers className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            </div>
            PP
            <span className="text-xs font-normal text-muted-foreground">— quadro de clientes que usam PP</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* ── Formulário de registro ── */}
          <div className="rounded-xl border border-amber-200 dark:border-amber-900 bg-amber-50/40 dark:bg-amber-950/20 p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Plus className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold text-foreground">Registrar cliente que usa PP</h3>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="pp-empresa" className="text-xs">Nome da empresa *</Label>
              <Input
                id="pp-empresa"
                value={form.nomeEmpresa}
                onChange={e => setForm(f => ({ ...f, nomeEmpresa: e.target.value }))}
                placeholder="Ex: Indústria ABC Ltda"
              />
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Já vende PE nessa empresa?</Label>
              <Select
                value={form.vendePE}
                onValueChange={(v) => setForm(f => ({ ...f, vendePE: v as VendePE }))}
              >
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {vendePEOptions.map(o => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs">Grades de PP usadas *</Label>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={addGrade}>
                  <Plus className="w-3 h-3 mr-1" /> Adicionar grade
                </Button>
              </div>

              <div className="space-y-2">
                {form.grades.map((g, i) => (
                  <div key={i} className="rounded-lg border border-border bg-card p-2 space-y-2">
                    <div className="grid grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Grade</Label>
                        <Input
                          value={g.grade}
                          onChange={e => setGradeField(i, 'grade', e.target.value)}
                          placeholder="Ex: S500"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Quantidade</Label>
                        <Input
                          value={g.quantidade}
                          onChange={e => setGradeField(i, 'quantidade', e.target.value)}
                          placeholder="Ex: 200 kg/mês"
                          className="h-8 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] text-muted-foreground">Preço ref. (R$)</Label>
                        <Input
                          value={String(g.preco ?? '')}
                          onChange={e => setGradeField(i, 'preco', e.target.value)}
                          placeholder="0,00"
                          inputMode="decimal"
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                    {form.grades.length > 1 && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-destructive hover:text-destructive w-full"
                        onClick={() => removeGrade(i)}
                      >
                        <Trash2 className="w-3 h-3 mr-1" /> Remover grade
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Save className="w-3 h-3" /> Você pode adicionar várias grades antes de salvar.
              </p>
            </div>

            <Button onClick={submeter} disabled={enviando} className="w-full bg-amber-500 hover:bg-amber-600 text-white">
              {enviando ? 'Salvando...' : 'Salvar registro'}
            </Button>
          </div>

          {/* ── Ranking de grades mais registradas ── */}
          <div className="rounded-xl border border-border bg-card p-3 space-y-2.5">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <h3 className="text-sm font-semibold text-foreground">Ranking de grades mais registradas</h3>
            </div>

            {ranking.length === 0 ? (
              <p className="text-[11px] text-muted-foreground italic">
                Nenhuma grade registrada ainda. Os registros aparecem aqui automaticamente.
              </p>
            ) : (
              <div className="space-y-1.5">
                {ranking.map((r, i) => (
                  <div key={r.grade} className="flex items-center gap-2 text-xs">
                    <span className={cn(
                      "w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0",
                      i === 0 ? "bg-amber-500 text-white" :
                      i === 1 ? "bg-slate-400 text-white" :
                      i === 2 ? "bg-amber-700 text-white" :
                      "bg-muted text-muted-foreground"
                    )}>
                      {i + 1}
                    </span>
                    <span className="font-semibold text-foreground min-w-0 truncate flex-1">{r.grade}</span>
                    <div className="flex-1 max-w-[120px] h-2 rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full bg-amber-500 rounded-full"
                        style={{ width: `${(r.count / maxCount) * 100}%` }}
                      />
                    </div>
                    <span className="text-muted-foreground shrink-0 w-20 text-right flex items-center justify-end gap-1">
                      <TrendingUp className="w-3 h-3" />
                      {r.count}× · {r.empresas} empresa{r.empresas === 1 ? '' : 's'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── Filtro por vendedor ── */}
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
            <Label className="text-xs text-muted-foreground shrink-0">Filtrar por vendedor:</Label>
            <Select value={filtroVendedor} onValueChange={setFiltroVendedor}>
              <SelectTrigger className="h-8 text-xs w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos os vendedores</SelectItem>
                {vendedoresComRegistro.map(v => (
                  <SelectItem key={v.id} value={v.id}>{v.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* ── Lista de registros ── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">Registros ({visiveis.length})</h3>
              <span className="text-xs text-muted-foreground">Visível para todos os vendedores</span>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
              </div>
            ) : visiveis.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border p-8 text-center">
                <Layers className="w-7 h-7 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">
                  Nenhum registro ainda. Seja o primeiro a registrar um cliente que usa PP.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visiveis.map(renderRegistro)}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Fechar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}