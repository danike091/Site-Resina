// Azul Pack — solicitação de material pelo vendedor, acompanhada pelo gestor
import { useState, useEffect, useCallback } from 'react';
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Package, Plus, Check, X, Clock, User, Filter, Calendar, Box, Coins,
} from 'lucide-react';
import { cn } from '@/lib/utils';

type MaterialTipo = 'baixa' | 'alta';
type StatusSol = 'pendente' | 'disponivel' | 'indisponivel';

interface Solicitacao {
  id: string;
  vendedor_id: string;
  nome_cliente: string;
  material: MaterialTipo;
  preco: number | null;
  quantidade: string | null;
  data_entrega: string | null;
  status: StatusSol;
  resposta_em: string | null;
  criado_em: string;
}

const fmtMoeda = (v: number | null): string =>
  v == null ? '—' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const fmtData = (iso: string | null): string => {
  if (!iso) return '—';
  try {
    const d = iso.includes('T') ? new Date(iso) : new Date(iso + 'T00:00:00');
    return d.toLocaleDateString('pt-BR');
  } catch {
    return iso;
  }
};

const labelMaterial = (m: MaterialTipo) => (m === 'baixa' ? 'Baixa' : 'Alta');

const StatusBadge = ({ status }: { status: StatusSol }) => {
  if (status === 'disponivel')
    return <Badge className="bg-emerald-500 text-white hover:bg-emerald-500 gap-1"><Check className="w-3 h-3" /> Tem</Badge>;
  if (status === 'indisponivel')
    return <Badge className="bg-destructive text-white hover:bg-destructive gap-1"><X className="w-3 h-3" /> Não tem</Badge>;
  return <Badge variant="outline" className="gap-1"><Clock className="w-3 h-3" /> Pendente</Badge>;
};

export function AzulPackDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { currentUser, data } = useApp();
  const isGestor = currentUser?.role === 'gestor';

  const [lista, setLista] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtroVendedor, setFiltroVendedor] = useState<string>('todos');

  // Form do vendedor
  const emptyForm = { nomeCliente: '', material: 'baixa' as MaterialTipo, preco: '', quantidade: '', dataEntrega: '' };
  const [form, setForm] = useState(emptyForm);
  const [enviando, setEnviando] = useState(false);

  const nomeVendedor = (id: string) => data.users.find(u => u.id === id)?.name || 'Vendedor';

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rows, error } = await supabase
        .from('azul_pack_solicitacoes')
        .select('*')
        .order('criado_em', { ascending: false });
      if (error) throw error;
      setLista((rows || []) as Solicitacao[]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar';
      toast.error('Erro ao carregar solicitações: ' + msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) carregar();
  }, [open, carregar]);

  // Vendedor: só pode ter UMA solicitação pendente por vez
  const temPendente = !!currentUser && lista.some(s => s.vendedor_id === currentUser.id && s.status === 'pendente');

  const minhas = currentUser ? lista.filter(s => s.vendedor_id === currentUser.id) : [];
  const visiveis = isGestor
    ? (filtroVendedor === 'todos' ? lista : lista.filter(s => s.vendedor_id === filtroVendedor))
    : minhas;

  const vendedoresComSolicitacao = Array.from(new Set(lista.map(s => s.vendedor_id)))
    .map(id => ({ id, nome: nomeVendedor(id) }))
    .sort((a, b) => a.nome.localeCompare(b.nome));

  const submeter = async () => {
    if (!currentUser) return;
    if (!form.nomeCliente.trim()) { toast.error('Informe o nome do cliente.'); return; }
    if (!form.quantidade.trim()) { toast.error('Informe a quantidade.'); return; }
    if (!form.dataEntrega) { toast.error('Informe a data de entrega.'); return; }

    const precoNum = form.preco.trim() ? parseFloat(form.preco.replace(',', '.')) : null;
    if (form.preco.trim() && (precoNum === null || isNaN(precoNum))) {
      toast.error('Preço inválido. Use o formato 0,00.');
      return;
    }

    // Bloqueia se já existe pendente (um material por vez)
    if (temPendente) {
      toast.error('Você já tem uma solicitação pendente.', {
        description: 'Aguarde o gestor responder para solicitar outro material.',
      });
      return;
    }

    setEnviando(true);
    try {
      const { data: row, error } = await supabase
        .from('azul_pack_solicitacoes')
        .insert({
          vendedor_id: currentUser.id,
          nome_cliente: form.nomeCliente.trim(),
          material: form.material,
          preco: precoNum,
          quantidade: form.quantidade.trim(),
          data_entrega: form.dataEntrega || null,
          status: 'pendente',
        })
        .select()
        .single();
      if (error) throw error;
      setLista(prev => [row as Solicitacao, ...prev]);
      setForm(emptyForm);
      toast.success('Solicitação enviada para o gestor!', {
        description: 'Você será notificado assim que ele confirmar se tem ou não.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar';
      toast.error('Erro ao enviar solicitação: ' + msg);
    } finally {
      setEnviando(false);
    }
  };

  const responder = async (s: Solicitacao, status: 'disponivel' | 'indisponivel') => {
    try {
      const { error } = await supabase
        .from('azul_pack_solicitacoes')
        .update({ status, resposta_em: new Date().toISOString() })
        .eq('id', s.id);
      if (error) throw error;
      setLista(prev => prev.map(x => x.id === s.id ? { ...x, status, resposta_em: new Date().toISOString() } : x));
      toast.success(status === 'disponivel' ? 'Marcado como disponível (tem).' : 'Marcado como indisponível (não tem).');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao atualizar';
      toast.error('Erro ao atualizar: ' + msg);
    }
  };

  const renderSolicitacao = (s: Solicitacao) => {
    const isMine = !!currentUser && s.vendedor_id === currentUser.id;
    return (
      <Card key={s.id} className={cn(
        "border",
        s.status === 'pendente' ? "border-amber-300 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20"
        : s.status === 'disponivel' ? "border-emerald-300 dark:border-emerald-700"
        : "border-destructive/30"
      )}>
        <CardContent className="p-3 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <div className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                s.status === 'pendente' ? "bg-amber-500/15"
                : s.status === 'disponivel' ? "bg-emerald-500/15"
                : "bg-destructive/10"
              )}>
                <Package className={cn(
                  "w-3.5 h-3.5",
                  s.status === 'pendente' ? "text-amber-600 dark:text-amber-400"
                  : s.status === 'disponivel' ? "text-emerald-600 dark:text-emerald-400"
                  : "text-destructive"
                )} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground leading-tight break-words">{s.nome_cliente}</p>
                {isGestor && (
                  <p className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                    <User className="w-2.5 h-2.5" /> {nomeVendedor(s.vendedor_id)}
                  </p>
                )}
              </div>
            </div>
            <StatusBadge status={s.status} />
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
            <div className="flex items-center gap-1.5">
              <Box className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Material:</span>
              <span className="font-medium text-foreground">{labelMaterial(s.material)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Coins className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Preço:</span>
              <span className="font-medium text-foreground">{fmtMoeda(s.preco)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Package className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Qtd:</span>
              <span className="font-medium text-foreground">{s.quantidade || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-muted-foreground shrink-0" />
              <span className="text-muted-foreground">Entrega:</span>
              <span className="font-medium text-foreground">{fmtData(s.data_entrega)}</span>
            </div>
          </div>

          <p className="text-[10px] text-muted-foreground">
            Solicitado em {fmtData(s.criado_em)}
            {s.resposta_em && ` · respondido em ${fmtData(s.resposta_em)}`}
          </p>

          {/* Gestor responde se ainda estiver pendente */}
          {isGestor && s.status === 'pendente' && (
            <div className="flex items-center gap-2 pt-2 border-t border-border">
              <Button size="sm" className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white" onClick={() => responder(s, 'disponivel')}>
                <Check className="w-4 h-4 mr-1" /> Tem
              </Button>
              <Button size="sm" variant="destructive" className="flex-1" onClick={() => responder(s, 'indisponivel')}>
                <X className="w-4 h-4 mr-1" /> Não tem
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/15 flex items-center justify-center">
              <Package className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            </div>
            Azul Pack
            <span className="text-xs font-normal text-muted-foreground">— solicitação de material</span>
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* ── Vendedor: formulário de solicitação ── */}
          {!isGestor && (
            <div className="rounded-xl border border-blue-200 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-3 space-y-3">
              <div className="flex items-center gap-2">
                <Plus className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <h3 className="text-sm font-semibold text-foreground">Solicitar material</h3>
              </div>

              {temPendente && (
                <div className="text-[11px] rounded-lg bg-amber-100 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 px-2.5 py-2 border border-amber-300 dark:border-amber-800">
                  Você já tem uma solicitação pendente. Aguarde o gestor responder para solicitar outro material.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 sm:col-span-2">
                  <Label htmlFor="az-nome" className="text-xs">Nome do cliente *</Label>
                  <Input
                    id="az-nome"
                    value={form.nomeCliente}
                    onChange={e => setForm(f => ({ ...f, nomeCliente: e.target.value }))}
                    placeholder="Ex: Indústria ABC"
                    disabled={temPendente}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">Material *</Label>
                  <RadioGroup
                    value={form.material}
                    onValueChange={(v) => setForm(f => ({ ...f, material: v as MaterialTipo }))}
                    className="flex gap-4"
                    disabled={temPendente}
                  >
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value="baixa" id="az-baixa" />
                      <Label htmlFor="az-baixa" className="text-xs cursor-pointer">Baixa</Label>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RadioGroupItem value="alta" id="az-alta" />
                      <Label htmlFor="az-alta" className="text-xs cursor-pointer">Alta</Label>
                    </div>
                  </RadioGroup>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="az-preco" className="text-xs">Preço (R$)</Label>
                  <Input
                    id="az-preco"
                    value={form.preco}
                    onChange={e => setForm(f => ({ ...f, preco: e.target.value }))}
                    placeholder="0,00"
                    inputMode="decimal"
                    disabled={temPendente}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="az-qtd" className="text-xs">Quantidade *</Label>
                  <Input
                    id="az-qtd"
                    value={form.quantidade}
                    onChange={e => setForm(f => ({ ...f, quantidade: e.target.value }))}
                    placeholder="Ex: 100 kg"
                    disabled={temPendente}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="az-data" className="text-xs">Data de entrega *</Label>
                  <Input
                    id="az-data"
                    type="date"
                    value={form.dataEntrega}
                    onChange={e => setForm(f => ({ ...f, dataEntrega: e.target.value }))}
                    disabled={temPendente}
                  />
                </div>
              </div>

              <Button onClick={submeter} disabled={enviando || temPendente} className="w-full">
                {enviando ? 'Enviando...' : 'Enviar solicitação para o gestor'}
              </Button>
            </div>
          )}

          {/* ── Gestor: filtro por vendedor ── */}
          {isGestor && (
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
              <Label className="text-xs text-muted-foreground shrink-0">Filtrar por vendedor:</Label>
              <Select value={filtroVendedor} onValueChange={setFiltroVendedor}>
                <SelectTrigger className="h-8 text-xs w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todos">Todos os vendedores</SelectItem>
                  {vendedoresComSolicitacao.map(v => (
                    <SelectItem key={v.id} value={v.id}>{v.nome}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* ── Lista de solicitações ── */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-foreground">
                {isGestor ? 'Solicitações recebidas' : 'Minhas solicitações'}
              </h3>
              <span className="text-xs text-muted-foreground">{visiveis.length}</span>
            </div>

            {loading ? (
              <div className="space-y-2">
                {[1, 2, 3].map(i => <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />)}
              </div>
            ) : visiveis.length === 0 ? (
              <div className="rounded-xl border-2 border-dashed border-border p-8 text-center">
                <Package className="w-7 h-7 text-muted-foreground/50 mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">
                  {isGestor ? 'Nenhuma solicitação recebida ainda.' : 'Você ainda não solicitou nenhum material.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {visiveis.map(renderSolicitacao)}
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
