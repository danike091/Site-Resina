import { useState, useEffect, useCallback, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose,
} from '@/components/ui/dialog';
import {
  Sparkles, Plus, Trash2, ChevronLeft, ChevronRight, RefreshCw,
  Bot, User, Clock, MapPin, Calendar, Building2, AlertTriangle,
  CircleDollarSign, ShieldCheck, Activity, Zap, Loader2, Cpu,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import {
  gerarTarefas, statusIAs, iaPadrao, normalizarStatus,
  TarefaIA, TipoTarefa, PrioridadeTarefa, StatusTarefa, TipoIA,
} from '@/lib/tarefas-ia';

// ── Mapeamento banco ⇄ app ─────────────────────────────────────────────────

type DbTarefa = Record<string, unknown>;

function dbToTarefa(row: DbTarefa): TarefaIA {
  return {
    id: row.id as string,
    chave: (row.chave as string) ?? null,
    titulo: (row.titulo as string) ?? '',
    descricao: (row.descricao as string) ?? '',
    tipo: (row.tipo as TipoTarefa) ?? 'outro',
    prioridade: (row.prioridade as PrioridadeTarefa) ?? 'media',
    status: normalizarStatus(row.status as string),
    origem: (row.origem as 'ia' | 'manual') ?? 'ia',
    clienteId: (row.cliente_id as string) ?? null,
    visitaId: (row.visita_id as string) ?? null,
    empresa: (row.empresa as string) ?? null,
    responsavelId: (row.responsavel_id as string) ?? null,
    dataReferencia: (row.data_referencia as string) ?? null,
    horario: (row.horario as string) ?? null,
    cidade: (row.cidade as string) ?? null,
    tempoViagemMin: row.tempo_viagem_min != null ? Number(row.tempo_viagem_min) : null,
    horarioSaida: (row.horario_saida as string) ?? null,
    criadoEm: row.criado_em as string,
    atualizadoEm: row.atualizado_em as string,
  };
}

// ── Constantes de visualização ──────────────────────────────────────────────

const COLUNAS: { id: StatusTarefa; titulo: string; cor: string }[] = [
  { id: 'a_fazer', titulo: 'A Fazer', cor: 'bg-sky-500' },
  { id: 'em_andamento', titulo: 'Em Andamento', cor: 'bg-amber-500' },
  { id: 'concluido', titulo: 'Concluído', cor: 'bg-emerald-500' },
];

const TIPO_INFO: Record<TipoTarefa, { label: string; icon: typeof Bot; cls: string }> = {
  cotacao: { label: 'Cotação', icon: CircleDollarSign, cls: 'bg-blue-500/10 text-blue-600 dark:text-blue-400' },
  visita: { label: 'Visita', icon: MapPin, cls: 'bg-violet-500/10 text-violet-600 dark:text-violet-400' },
  credito: { label: 'Crédito', icon: ShieldCheck, cls: 'bg-teal-500/10 text-teal-600 dark:text-teal-400' },
  reativacao: { label: 'Reativação', icon: Activity, cls: 'bg-orange-500/10 text-orange-600 dark:text-orange-400' },
  pipeline: { label: 'Pipeline', icon: Zap, cls: 'bg-fuchsia-500/10 text-fuchsia-600 dark:text-fuchsia-400' },
  manual: { label: 'Manual', icon: User, cls: 'bg-slate-500/10 text-slate-600 dark:text-slate-300' },
  outro: { label: 'Outro', icon: AlertTriangle, cls: 'bg-muted text-muted-foreground' },
};

const PRIORIDADE_INFO: Record<PrioridadeTarefa, { label: string; dot: string; badge: string }> = {
  alta: { label: 'Alta', dot: 'bg-red-500', badge: 'bg-red-500/10 text-red-600 dark:text-red-400' },
  media: { label: 'Média', dot: 'bg-amber-500', badge: 'bg-amber-500/10 text-amber-600 dark:text-amber-400' },
  baixa: { label: 'Baixa', dot: 'bg-sky-500', badge: 'bg-sky-500/10 text-sky-600 dark:text-sky-400' },
};

function formatDatePT(dateStr?: string | null): string {
  if (!dateStr) return '';
  const iso = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

// ── Componente ──────────────────────────────────────────────────────────────

export default function TarefasIA() {
  const { data, currentUser } = useApp();
  const isGestor = currentUser?.role === 'gestor';

  const [tarefas, setTarefas] = useState<TarefaIA[]>([]);
  const [loading, setLoading] = useState(true);
  const [analisando, setAnalisando] = useState(false);
  const [filtro, setFiltro] = useState<'minhas' | 'todas'>('minhas');
  const [modalAberto, setModalAberto] = useState(false);
  const [modalSeq, setModalSeq] = useState(0);
  const abrirModal = useCallback(() => {
    setModalSeq(s => s + 1);
    setModalAberto(true);
  }, []);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<StatusTarefa | null>(null);
  const [confirmDel, setConfirmDel] = useState<TarefaIA | null>(null);

  // ── IA selecionada (preferência salva por usuário) ───────────────────────
  const ias = statusIAs();
  const STORAGE_IA = `blueresin_tarefas_ia:${currentUser?.id ?? 'anon'}`;
  const [iaSel, setIaSel] = useState<TipoIA>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_IA) as TipoIA | null;
      if (saved === 'openai' || saved === 'claude') {
        // Só valida se ainda estiver disponível; senão cai pro padrão.
        if (ias.find(i => i.id === saved)?.disponivel) return saved;
      }
    } catch { /* ignore */ }
    return iaPadrao() ?? 'openai';
  });

  const iaAtualOk = Boolean(ias.find(i => i.id === iaSel)?.disponivel);
  const algumaIaOk = ias.some(i => i.disponivel);
  const nomeIaSel = ias.find(i => i.id === iaSel)?.nome ?? 'IA';

  const trocarIA = (id: TipoIA) => {
    setIaSel(id);
    try { localStorage.setItem(STORAGE_IA, id); } catch { /* ignore */ }
  };

  const userName = useCallback(
    (id?: string | null) => (id ? (data.users.find(u => u.id === id)?.name ?? null) : null),
    [data.users],
  );

  // ── Carrega tarefas ──────────────────────────────────────────────────────
  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      const { data: rows, error } = await supabase
        .from('tarefas_ia')
        .select('*')
        .order('criado_em', { ascending: false });
      if (error) {
        toast.error('Erro ao carregar tarefas: ' + error.message);
      } else {
        setTarefas((rows || []).map(r => dbToTarefa(r as DbTarefa)));
      }
    } catch (err) {
      console.error('carregar tarefas:', err);
      toast.error('Erro ao carregar o quadro de tarefas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Filtro por responsável ───────────────────────────────────────────────
  const tarefasFiltradas = useMemo(() => {
    if (isGestor || filtro === 'todas') return tarefas;
    return tarefas.filter(t =>
      !t.responsavelId || t.responsavelId === currentUser?.id,
    );
  }, [tarefas, filtro, isGestor, currentUser]);

  // ── Analisar CRM com IA ──────────────────────────────────────────────────
  const handleAnalisar = async () => {
    if (!iaAtualOk) {
      toast.error(`A IA selecionada (${nomeIaSel}) não está configurada.`);
      return;
    }
    setAnalisando(true);
    try {
      const novas = await gerarTarefas(iaSel, data);
      if (novas.length === 0) {
        toast('A IA não encontrou tarefas pendentes no CRM. Tudo em dia!', { icon: '✅' });
        return;
      }

      // Mapa das tarefas de IA existentes por chave (para preservar status)
      const existentesIA = new Map(
        tarefas.filter(t => t.origem === 'ia' && t.chave).map(t => [t.chave!, t]),
      );

      // Apaga as tarefas de IA que não retornaram mais (só as que ainda estão "a_fazer")
      const chavesNovas = new Set(novas.map(n => n.chave).filter(Boolean));
      const aRemover = tarefas
        .filter(t =>
          t.origem === 'ia' && t.chave && !chavesNovas.has(t.chave) && t.status === 'a_fazer',
        )
        .map(t => t.id!);

      if (aRemover.length > 0) {
        await supabase.from('tarefas_ia').delete().in('id', aRemover);
      }

      // Monta as linhas preservando status em_andamento/concluido quando já existir,
      // e DEDUPLICA por chave (uma chave só pode aparecer uma vez por lote, senão
      // o ON CONFLICT falha com "cannot affect row a second time").
      const seen = new Set<string>();
      const linhas = novas
        .map(n => {
          const existente = n.chave ? existentesIA.get(n.chave) : undefined;
          const status: StatusTarefa =
            existente && existente.status !== 'a_fazer' ? existente.status : 'a_fazer';
          return {
            chave: n.chave ?? null,
            titulo: n.titulo,
            descricao: n.descricao,
            tipo: n.tipo,
            prioridade: n.prioridade,
            status,
            origem: 'ia' as const,
            cliente_id: n.clienteId ?? null,
            visita_id: n.visitaId ?? null,
            empresa: n.empresa ?? null,
            responsavel_id: n.responsavelId ?? null,
            data_referencia: n.dataReferencia ?? null,
            horario: n.horario ?? null,
            cidade: n.cidade ?? null,
            tempo_viagem_min: n.tempoViagemMin ?? null,
            horario_saida: n.horarioSaida ?? null,
          };
        })
        .filter(l => {
          if (!l.chave) return true;          // NULL é distinto — pode inserir vários
          if (seen.has(l.chave)) return false; // descarta duplicata do mesmo lote
          seen.add(l.chave);
          return true;
        });

      // upsert por chave (índice único completo em tarefas_ia.chave).
      let { error } = await supabase
        .from('tarefas_ia')
        .upsert(linhas, { onConflict: 'chave' });

      // Fallback robusto: se o upsert por chave falhar por qualquer motivo,
      // insere/atualiza registro a registro (1 viagem por linha, mas lote é pequeno).
      if (error) {
        console.warn('upsert por chave falhou, tentando por linha:', error.message);
        for (const l of linhas) {
          const ex = l.chave ? existentesIA.get(l.chave) : undefined;
          if (ex?.id) {
            const { error: eu } = await supabase
              .from('tarefas_ia').update(l).eq('id', ex.id);
            if (eu) console.warn('erro atualizando tarefa', ex.id, eu.message);
          } else {
            const { error: ei } = await supabase.from('tarefas_ia').insert(l);
            if (ei) console.warn('erro inserindo tarefa', ei.message);
          }
        }
        error = null;
      }

      await carregar();
      toast.success(`${novas.length} tarefa(s) gerada(s) por ${nomeIaSel} a partir do CRM!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'NO_KEY') {
        toast.error(`Configure a chave da ${nomeIaSel} para usá-la.`);
      } else if (msg.startsWith('IA_ERROR_') || msg.startsWith('CLAUDE_ERROR_')) {
        toast.error(`${nomeIaSel} retornou um erro. Tente novamente em instantes.`);
      } else {
        console.error('analisar CRM:', err);
        toast.error(`Erro ao analisar o CRM com ${nomeIaSel}: ${msg}`);
      }
    } finally {
      setAnalisando(false);
    }
  };

  // ── Mudar status (drag ou botão) ─────────────────────────────────────────
  const mudarStatus = useCallback(async (id: string, novo: StatusTarefa) => {
    setTarefas(ts => ts.map(t => (t.id === id ? { ...t, status: novo } : t)));
    const { error } = await supabase
      .from('tarefas_ia').update({ status: novo }).eq('id', id);
    if (error) {
      toast.error('Erro ao mover a tarefa');
      carregar();
    }
  }, [carregar]);

  const handleDrop = (col: StatusTarefa) => {
    if (dragId) mudarStatus(dragId, col);
    setDragId(null);
    setDragOverCol(null);
  };

  // ── Excluir ──────────────────────────────────────────────────────────────
  const handleExcluir = async (t: TarefaIA) => {
    if (!t.id) return;
    setTarefas(ts => ts.filter(x => x.id !== t.id));
    const { error } = await supabase.from('tarefas_ia').delete().eq('id', t.id);
    if (error) {
      toast.error('Erro ao excluir a tarefa');
      carregar();
    } else {
      toast.success('Tarefa excluída.');
    }
    setConfirmDel(null);
  };

  // ── Adicionar tarefa manual ─────────────────────────────────────────────
  const handleSalvarManual = async (form: ManualForm) => {
    const titulo = form.titulo.trim();
    if (!titulo) {
      toast.error('Informe o título da tarefa');
      return;
    }
    const linha = {
      chave: `manual:${Date.now()}`,
      titulo,
      descricao: form.descricao.trim(),
      tipo: form.tipo,
      prioridade: form.prioridade,
      status: 'a_fazer' as StatusTarefa,
      origem: 'manual' as const,
      empresa: form.empresa.trim() || null,
      responsavel_id: form.responsavelId || currentUser?.id || null,
      data_referencia: form.dataReferencia || null,
      horario: form.horario || null,
      cidade: form.cidade.trim() || null,
    };
    const { data: row, error } = await supabase
      .from('tarefas_ia').insert(linha).select().single();
    if (error) {
      toast.error('Erro ao criar tarefa: ' + error.message);
      return;
    }
    setTarefas(ts => [dbToTarefa(row as DbTarefa), ...ts]);
    toast.success('Tarefa adicionada ao quadro!');
    setModalAberto(false);
  };

  // ── Render ───────────────────────────────────────────────────────────────
  const porStatus = (st: StatusTarefa) => tarefasFiltradas.filter(t => t.status === st);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 md:px-6 pt-5 pb-4 border-b border-border bg-card/40 shrink-0">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-primary/10 text-primary shrink-0">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground leading-tight flex items-center gap-2">
                Quadro de Tarefas
                <span className="text-[11px] font-semibold uppercase tracking-wide bg-primary/10 text-primary px-2 py-0.5 rounded-full">
                  IA
                </span>
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5 max-w-xl">
                A IA lê o CRM inteiro e monta suas tarefas: cotações em aberto, lembretes de visita
                com cálculo de saída de Alphaville, clientes sem análise de crédito e contatos parados.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Seletor de IA: OpenAI / Claude */}
            <div
              className="flex items-center gap-1.5 rounded-lg border border-border bg-muted/50 p-1"
              title="Escolha qual IA usa para analisar o CRM"
            >
              <Cpu className="w-3.5 h-3.5 text-muted-foreground ml-1" />
              {ias.map(ia => {
                const ativo = iaSel === ia.id;
                return (
                  <button
                    key={ia.id}
                    onClick={() => {
                      if (!ia.disponivel) {
                        toast.error(`${ia.nome} ainda não está configurada. Use o botão de chaves abaixo.`);
                        return;
                      }
                      trocarIA(ia.id);
                    }}
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-all',
                      ativo
                        ? 'bg-primary text-primary-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'w-1.5 h-1.5 rounded-full',
                        ia.disponivel ? 'bg-emerald-500' : 'bg-muted-foreground/40',
                      )}
                      title={ia.disponivel ? 'Configurada' : 'Não configurada'}
                    />
                    {ia.id === 'claude' ? 'Claude' : 'OpenAI'}
                  </button>
                );
              })}
            </div>

            {!isGestor && (
              <div className="flex items-center bg-muted rounded-lg p-0.5">
                <button
                  onClick={() => setFiltro('minhas')}
                  className={cn(
                    'px-3 py-1 text-xs font-medium rounded-md transition-colors',
                    filtro === 'minhas' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Minhas
                </button>
                <button
                  onClick={() => setFiltro('todas')}
                  className={cn(
                    'px-3 py-1 text-xs font-medium rounded-md transition-colors',
                    filtro === 'todas' ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  Todas
                </button>
              </div>
            )}

            <Button variant="outline" size="sm" onClick={carregar} disabled={loading} className="gap-1.5">
              <RefreshCw className={cn('w-4 h-4', loading && 'animate-spin')} />
            </Button>

            <Button variant="outline" size="sm" onClick={abrirModal} className="gap-1.5">
              <Plus className="w-4 h-4" /> Adicionar tarefa
            </Button>

            <Button
              size="sm"
              onClick={handleAnalisar}
              disabled={analisando || !iaAtualOk}
              className="gap-1.5"
            >
              {analisando ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Analisando com {iaSel === 'claude' ? 'Claude' : 'OpenAI'}...</>
              ) : (
                <><Bot className="w-4 h-4" /> Analisar com {iaSel === 'claude' ? 'Claude' : 'OpenAI'}</>
              )}
            </Button>
          </div>
        </div>

        {!algumaIaOk && (
          <div className="mt-3 flex items-start gap-2 text-sm bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p>
                Nenhuma IA está configurada ainda. Para ativar a análise automática do CRM, configure as chaves
                <code className="font-mono text-xs bg-amber-500/20 px-1 rounded mx-1">VITE_OPENAI_API_KEY</code>
                e/ou
                <code className="font-mono text-xs bg-amber-500/20 px-1 rounded mx-1">VITE_ANTHROPIC_API_KEY</code>.
                Você ainda pode adicionar tarefas manualmente.
              </p>
              <env_button keys="VITE_OPENAI_API_KEY,VITE_ANTHROPIC_API_KEY">Configurar chaves das IAs</env_button>
            </div>
          </div>
        )}

        {algumaIaOk && !iaAtualOk && (
          <div className="mt-3 flex items-start gap-2 text-sm bg-amber-500/10 border border-amber-500/30 text-amber-700 dark:text-amber-300 rounded-lg px-3 py-2">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p>
                A IA selecionada <strong>{nomeIaSel}</strong> não está configurada. Escolha outra IA no seletor acima
                ou configure a chave correspondente. Você ainda pode adicionar tarefas manualmente.
              </p>
              <env_button keys="VITE_OPENAI_API_KEY,VITE_ANTHROPIC_API_KEY">Configurar chaves das IAs</env_button>
            </div>
          </div>
        )}
      </div>

      {/* Kanban */}
      <div className="flex-1 overflow-auto p-4 md:p-6">
        {loading && tarefas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-3">
            <Loader2 className="w-8 h-8 text-primary animate-spin" />
            <p className="text-sm text-muted-foreground">Carregando seu quadro de tarefas...</p>
          </div>
        ) : tarefasFiltradas.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center gap-4 px-6 max-w-md mx-auto">
            <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
              <Sparkles className="w-8 h-8 text-muted-foreground" />
            </div>
            <div>
              <p className="text-lg font-semibold text-foreground">Nenhuma tarefa no quadro ainda</p>
              <p className="text-sm text-muted-foreground mt-1">
                Clique em <strong>Analisar com {iaSel === 'claude' ? 'Claude' : 'OpenAI'}</strong> para a IA ler todo
                o CRM e montar suas tarefas automaticamente, ou adicione uma tarefa manualmente.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <Button onClick={handleAnalisar} disabled={analisando || !iaAtualOk} className="gap-1.5">
                <Bot className="w-4 h-4" /> Analisar com {iaSel === 'claude' ? 'Claude' : 'OpenAI'}
              </Button>
              <Button variant="outline" onClick={abrirModal} className="gap-1.5">
                <Plus className="w-4 h-4" /> Adicionar tarefa
              </Button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 min-h-full">
            {COLUNAS.map(col => {
              const itens = porStatus(col.id);
              return (
                <div
                  key={col.id}
                  onDragOver={e => { e.preventDefault(); setDragOverCol(col.id); }}
                  onDragLeave={() => setDragOverCol(c => (c === col.id ? null : c))}
                  onDrop={() => handleDrop(col.id)}
                  className={cn(
                    'flex flex-col rounded-2xl border bg-card/50 transition-colors min-h-[200px]',
                    dragOverCol === col.id ? 'border-primary/60 bg-primary/5 ring-2 ring-primary/20' : 'border-border',
                  )}
                >
                  {/* Cabeçalho da coluna */}
                  <div className="flex items-center justify-between px-4 py-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <span className={cn('w-2.5 h-2.5 rounded-full', col.cor)} />
                      <h2 className="text-sm font-semibold text-foreground">{col.titulo}</h2>
                    </div>
                    <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                      {itens.length}
                    </span>
                  </div>

                  {/* Cartões */}
                  <div className="flex-1 p-3 space-y-3 overflow-auto">
                    {itens.length === 0 ? (
                      <div className="flex items-center justify-center h-20 text-xs text-muted-foreground/70">
                        Solte uma tarefa aqui
                      </div>
                    ) : (
                      itens.map(t => (
                        <CardTarefa
                          key={t.id}
                          tarefa={t}
                          userName={userName}
                          onDragStart={() => setDragId(t.id!)}
                          onDragEnd={() => { setDragId(null); setDragOverCol(null); }}
                          onMover={(dir) => {
                            const idx = COLUNAS.findIndex(c => c.id === t.status);
                            const next = COLUNAS[idx + dir];
                            if (next) mudarStatus(t.id!, next.id);
                          }}
                          podeVoltar={t.status !== 'a_fazer'}
                          podeAvancar={t.status !== 'concluido'}
                          onExcluir={() => setConfirmDel(t)}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Adicionar tarefa manual */}
      <ModalAdicionar
        key={modalSeq}
        aberto={modalAberto}
        onClose={() => setModalAberto(false)}
        onSalvar={handleSalvarManual}
        equipe={data.users}
        defaultResponsavelId={currentUser?.id ?? ''}
      />

      {/* Confirmação de exclusão */}
      <Dialog open={!!confirmDel} onOpenChange={o => { if (!o) setConfirmDel(null); }}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" /> Excluir tarefa
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Excluir <strong className="text-foreground">{confirmDel?.titulo}</strong>? Esta ação não pode ser desfeita.
          </p>
          <DialogFooter className="gap-2">
            <DialogClose asChild>
              <Button variant="outline">Cancelar</Button>
            </DialogClose>
            <Button variant="destructive" onClick={() => confirmDel && handleExcluir(confirmDel)} className="gap-1.5">
              <Trash2 className="w-4 h-4" /> Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Card de tarefa ──────────────────────────────────────────────────────────

interface CardProps {
  tarefa: TarefaIA;
  userName: (id?: string | null) => string | null;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMover: (dir: -1 | 1) => void;
  podeVoltar: boolean;
  podeAvancar: boolean;
  onExcluir: () => void;
}

function CardTarefa({
  tarefa, userName, onDragStart, onDragEnd, onMover, podeVoltar, podeAvancar, onExcluir,
}: CardProps) {
  const tipo = TIPO_INFO[tarefa.tipo] ?? TIPO_INFO.outro;
  const prio = PRIORIDADE_INFO[tarefa.prioridade] ?? PRIORIDADE_INFO.media;
  const TipoIcon = tipo.icon;
  const responsavel = userName(tarefa.responsavelId);
  const concluido = tarefa.status === 'concluido';

  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        'group rounded-xl border bg-card p-3.5 shadow-sm cursor-grab active:cursor-grabbing transition-all',
        'hover:shadow-md hover:border-primary/40',
        concluido && 'opacity-60',
      )}
    >
      {/* Linha 1: tipo + prioridade */}
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className={cn('inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md', tipo.cls)}>
          <TipoIcon className="w-3 h-3" /> {tipo.label}
        </span>
        <div className="flex items-center gap-1.5">
          {tarefa.origem === 'ia' ? (
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground" title="Gerada pela IA">
              <Bot className="w-3 h-3" /> IA
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground" title="Tarefa manual">
              <User className="w-3 h-3" /> Manual
            </span>
          )}
          <span className={cn('inline-flex items-center gap-1 text-[10px] font-medium px-1.5 py-0.5 rounded', prio.badge)}>
            <span className={cn('w-1.5 h-1.5 rounded-full', prio.dot)} /> {prio.label}
          </span>
        </div>
      </div>

      {/* Título */}
      <h3 className={cn('text-sm font-semibold text-foreground leading-snug', concluido && 'line-through')}>
        {tarefa.titulo}
      </h3>

      {/* Descrição */}
      {tarefa.descricao && (
        <p className="text-xs text-muted-foreground mt-1 leading-relaxed line-clamp-4 whitespace-pre-wrap">
          {tarefa.descricao}
        </p>
      )}

      {/* Bloco de visita (data/horário/saída de Alphaville) */}
      {tarefa.tipo === 'visita' && (tarefa.dataReferencia || tarefa.horario) && (
        <div className="mt-2.5 rounded-lg bg-violet-500/10 border border-violet-500/20 p-2.5 space-y-1.5">
          {(tarefa.dataReferencia || tarefa.horario) && (
            <div className="flex items-center gap-2 text-xs text-foreground">
              <Calendar className="w-3.5 h-3.5 text-violet-500 shrink-0" />
              <span className="font-medium">
                {tarefa.dataReferencia ? formatDatePT(tarefa.dataReferencia) : '—'}
                {tarefa.horario ? ` às ${tarefa.horario}` : ''}
              </span>
            </div>
          )}
          {tarefa.cidade && (
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin className="w-3.5 h-3.5 shrink-0" /> {tarefa.cidade}
            </div>
          )}
          {tarefa.horarioSaida && (
            <div className="flex items-center gap-2 text-xs text-violet-700 dark:text-violet-300 font-medium">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              Sair de Alphaville às {tarefa.horarioSaida}
              {tarefa.tempoViagemMin ? ` (~${Math.round(tarefa.tempoViagemMin)} min de viagem)` : ''}
            </div>
          )}
        </div>
      )}

      {/* Linha de data (não-visita) */}
      {tarefa.tipo !== 'visita' && tarefa.dataReferencia && (
        <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="w-3 h-3" /> {formatDatePT(tarefa.dataReferencia)}
          {tarefa.horario ? ` às ${tarefa.horario}` : ''}
        </div>
      )}

      {/* Rodapé: empresa / responsável + ações */}
      <div className="flex items-center justify-between gap-2 mt-3 pt-2.5 border-t border-border/60">
        <div className="flex flex-col gap-0.5 min-w-0">
          {tarefa.empresa && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground truncate">
              <Building2 className="w-3 h-3 shrink-0" /> <span className="truncate">{tarefa.empresa}</span>
            </span>
          )}
          {responsavel && (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground/80">
              <User className="w-3 h-3 shrink-0" /> {responsavel}
            </span>
          )}
        </div>

        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost" size="sm"
            disabled={!podeVoltar}
            onClick={() => onMover(-1)}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            title="Mover para a coluna anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost" size="sm"
            disabled={!podeAvancar}
            onClick={() => onMover(1)}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            title="Mover para a próxima coluna"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost" size="sm"
            onClick={onExcluir}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            title="Excluir tarefa"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ── Modal: Adicionar tarefa ─────────────────────────────────────────────────

interface ManualForm {
  titulo: string;
  descricao: string;
  tipo: TipoTarefa;
  prioridade: PrioridadeTarefa;
  empresa: string;
  responsavelId: string;
  dataReferencia: string;
  horario: string;
  cidade: string;
}

const formVazio: ManualForm = {
  titulo: '', descricao: '', tipo: 'manual', prioridade: 'media',
  empresa: '', responsavelId: '', dataReferencia: '', horario: '', cidade: '',
};

function ModalAdicionar({
  aberto, onClose, onSalvar, equipe, defaultResponsavelId,
}: {
  aberto: boolean;
  onClose: () => void;
  onSalvar: (f: ManualForm) => void;
  equipe: { id: string; name: string; role: string }[];
  defaultResponsavelId: string;
}) {
  // O modal é remontado (key no pai) a cada abertura, então o estado do form
  // já começa com o responsável padrão preenchido — sem precisar de efeito.
  const [form, setForm] = useState<ManualForm>(() => ({
    ...formVazio,
    responsavelId: defaultResponsavelId,
  }));

  const set = <K extends keyof ManualForm>(k: K, v: ManualForm[K]) =>
    setForm(f => ({ ...f, [k]: v }));

  return (
    <Dialog open={aberto} onOpenChange={o => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary" /> Adicionar tarefa
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1 max-h-[70vh] overflow-y-auto pr-1">
          {/* Título */}
          <div className="space-y-1.5">
            <Label htmlFor="t-titulo">Título <span className="text-destructive">*</span></Label>
            <Input
              id="t-titulo"
              placeholder="Ex: Resolver cotação em aberto da CBS"
              value={form.titulo}
              onChange={e => set('titulo', e.target.value)}
              autoFocus
            />
          </div>

          {/* Descrição */}
          <div className="space-y-1.5">
            <Label htmlFor="t-desc">Descrição</Label>
            <Textarea
              id="t-desc"
              rows={3}
              placeholder="Detalhes da tarefa..."
              value={form.descricao}
              onChange={e => set('descricao', e.target.value)}
            />
          </div>

          {/* Tipo + Prioridade */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-tipo">Tipo</Label>
              <select
                id="t-tipo"
                value={form.tipo}
                onChange={e => set('tipo', e.target.value as TipoTarefa)}
                className="w-full h-9 text-sm border border-border rounded-md px-3 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="cotacao">Cotação</option>
                <option value="visita">Visita</option>
                <option value="credito">Crédito</option>
                <option value="reativacao">Reativação</option>
                <option value="pipeline">Pipeline</option>
                <option value="manual">Manual</option>
                <option value="outro">Outro</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-prio">Prioridade</Label>
              <select
                id="t-prio"
                value={form.prioridade}
                onChange={e => set('prioridade', e.target.value as PrioridadeTarefa)}
                className="w-full h-9 text-sm border border-border rounded-md px-3 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="alta">Alta</option>
                <option value="media">Média</option>
                <option value="baixa">Baixa</option>
              </select>
            </div>
          </div>

          {/* Empresa + Responsável */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-emp">Empresa</Label>
              <Input
                id="t-emp"
                placeholder="Opcional"
                value={form.empresa}
                onChange={e => set('empresa', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-resp">Responsável</Label>
              <select
                id="t-resp"
                value={form.responsavelId}
                onChange={e => set('responsavelId', e.target.value)}
                className="w-full h-9 text-sm border border-border rounded-md px-3 bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                <option value="">—</option>
                {equipe.map(u => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Data + Horário + Cidade (para visitas) */}
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="t-data">Data</Label>
              <Input
                id="t-data" type="date"
                value={form.dataReferencia}
                onChange={e => set('dataReferencia', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-hora">Horário</Label>
              <Input
                id="t-hora" type="time"
                value={form.horario}
                onChange={e => set('horario', e.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="t-cid">Cidade</Label>
              <Input
                id="t-cid"
                placeholder="Opcional"
                value={form.cidade}
                onChange={e => set('cidade', e.target.value)}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button variant="outline">Cancelar</Button>
          </DialogClose>
          <Button onClick={() => onSalvar(form)} className="gap-1.5">
            <Plus className="w-4 h-4" /> Adicionar ao quadro
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}