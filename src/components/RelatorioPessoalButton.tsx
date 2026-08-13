import { useState, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { FileText, Loader2, CalendarDays, UserCircle, Inbox } from 'lucide-react';
import type { RelatorioPessoalPayload } from '@/lib/relatorio-pessoal';
import { RelatorioPessoalView } from '@/components/RelatorioPessoal';

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

interface EnviadoRow {
  id: string;
  mes_chave: string;
  mes: number;
  ano: number;
  payload: RelatorioPessoalPayload;
  enviado_em: string;
}

interface Props {
  /** Permite abrir o modal externamente (pelo menu de perfil, por ex.) */
  externalOpen?: boolean;
  onExternalOpenChange?: (open: boolean) => void;
  /** Quando true, não renderiza o botão pulsante (apenas responde ao externalOpen) */
  hideButton?: boolean;
}

export default function RelatorioPessoalButton({ externalOpen, onExternalOpenChange, hideButton }: Props) {
  const { currentUser } = useApp();
  const [disponiveis, setDisponiveis] = useState<EnviadoRow[]>([]);
  const [internalOpen, setInternalOpen] = useState(false);
  const [selChave, setSelChave] = useState<string>('');
  const [loading, setLoading] = useState(true);

  // Estado "open" unificado: controlado externamente quando externalOpen é fornecido
  const open = externalOpen !== undefined ? externalOpen : internalOpen;
  const setOpen = (v: boolean) => {
    if (onExternalOpenChange) onExternalOpenChange(v);
    setInternalOpen(v);
  };

  useEffect(() => {
    if (!currentUser) return;
    (async () => {
      setLoading(true);
      try {
        const { data: rows, error } = await supabase
          .from('relatorios_pessoais')
          .select('id, mes_chave, mes, ano, payload, enviado_em')
          .eq('user_id', currentUser.id)
          .order('mes_chave', { ascending: false });
        if (error) throw error;
        const lista: EnviadoRow[] = (rows || []).map(r => ({
          id: r.id as string,
          mes_chave: r.mes_chave as string,
          mes: Number(r.mes),
          ano: Number(r.ano),
          payload: r.payload as RelatorioPessoalPayload,
          enviado_em: r.enviado_em as string,
        }));
        setDisponiveis(lista);
        if (lista.length > 0 && !selChave) setSelChave(lista[0].mes_chave);
      } catch {
        toast.error('Erro ao carregar seu relatório pessoal');
      } finally {
        setLoading(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  // Botão pulsante só é exibido se houver relatórios E não estiver em modo "hideButton"
  const mostrarBotao = !hideButton && !loading && disponiveis.length > 0;

  const selecionado = disponiveis.find(d => d.mes_chave === selChave) || disponiveis[0];

  return (
    <>
      {mostrarBotao && (
        <button
          onClick={() => setOpen(true)}
          title="Ver relatório pessoal"
          className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all bg-primary/10 text-primary hover:bg-primary/20 ring-1 ring-primary/30"
        >
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
          </span>
          <UserCircle className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ver relatório pessoal</span>
        </button>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-3xl w-full max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-primary" /> Meus relatórios
            </DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground text-sm gap-2">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando seus relatórios...
            </div>
          ) : disponiveis.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
              <Inbox className="w-10 h-10 text-muted-foreground/40" />
              <p className="text-sm text-muted-foreground font-medium">Nenhum relatório recebido ainda</p>
              <p className="text-xs text-muted-foreground/70">Os relatórios enviados pelo seu gestor aparecem aqui.</p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-2">
                <CalendarDays className="w-4 h-4 text-muted-foreground" />
                <Select value={selChave} onValueChange={setSelChave}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {disponiveis.map(d => (
                      <SelectItem key={d.mes_chave} value={d.mes_chave}>
                        {MESES[d.mes - 1]}/{d.ano}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="text-xs text-muted-foreground">
                  Enviado em {selecionado ? new Date(selecionado.enviado_em).toLocaleDateString('pt-BR') : '—'}
                </span>
              </div>
              {selecionado && <RelatorioPessoalView p={selecionado.payload} />}
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
