import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { AlertTriangle, RefreshCw, X, CheckCircle2, Loader2 } from 'lucide-react';

// Painel de diagnóstico temporário: mostra o status do carregamento dos dados
// do banco para que possamos identificar por que "nada carrega". Pode ser
// fechado pelo usuário. Remove quando o problema estiver resolvido.
export function DiagnosticBanner() {
  const { data, loading, loadError, reload } = useApp();
  const [open, setOpen] = useState(true);
  const [showDetails, setShowDetails] = useState(false);

  if (!open) return null;

  const counts = {
    leads: data.leads.length,
    clientes: data.clientes.length,
    vendas: data.vendas.length,
    visitas: data.visitas.length,
    metas: data.metas.length,
    users: data.users.length,
    relatorios: data.relatorios.length,
    ferias: data.ferias.length,
    negociacoes: data.negociacoesHist.length,
  };
  const totalGeral = Object.values(counts).reduce((a, b) => a + b, 0);
  const temErro = !!loadError;
  const tudoVazio = !loading && !temErro && totalGeral === 0;

  // Só exibe quando há algo relevante a mostrar (erro, carregando, ou tudo vazio)
  if (!temErro && !loading && !tudoVazio) return null;

  const cor = temErro ? 'bg-red-600' : loading ? 'bg-amber-500' : 'bg-amber-500';

  return (
    <div className="fixed bottom-3 right-3 z-[9999] w-[340px] max-w-[calc(100vw-1.5rem)] rounded-xl shadow-2xl shadow-black/30 overflow-hidden border border-border">
      <div className={`${cor} text-white px-3 py-2 flex items-center gap-2`}>
        {temErro ? <AlertTriangle className="w-4 h-4 shrink-0" /> : loading ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
        <span className="text-xs font-semibold flex-1">
          {temErro ? 'Erro ao carregar dados' : loading ? 'Carregando dados…' : 'Nenhum dado encontrado'}
        </span>
        <button onClick={() => setShowDetails(s => !s)} className="text-white/90 hover:text-white text-[11px] underline">
          {showDetails ? 'ocultar' : 'detalhes'}
        </button>
        <button onClick={() => setOpen(false)} className="text-white/90 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      {showDetails && (
        <div className="bg-card text-card-foreground p-3 text-[11px] space-y-2 max-h-[260px] overflow-auto">
          {temErro ? (
            <div>
              <p className="font-semibold text-red-600 mb-1">Mensagem de erro:</p>
              <p className="text-muted-foreground break-words">{loadError}</p>
            </div>
          ) : loading ? (
            <p className="text-muted-foreground">Conectando ao banco de dados…</p>
          ) : (
            <p className="text-muted-foreground">
              A conexão funcionou, mas todas as tabelas voltaram vazias. Isso pode indicar que o banco está vazio ou que o acesso de leitura está bloqueado.
            </p>
          )}

          <div>
            <p className="font-semibold mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Registros carregados:
            </p>
            <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-muted-foreground">
              {Object.entries(counts).map(([k, v]) => (
                <span key={k} className="flex justify-between">
                  <span>{k}:</span> <span className="font-medium text-foreground tabular-nums">{v}</span>
                </span>
              ))}
            </div>
          </div>

          <button
            onClick={() => reload()}
            className="w-full mt-1 flex items-center justify-center gap-1.5 rounded-md bg-primary text-primary-foreground py-1.5 text-xs font-medium hover:bg-primary/90"
          >
            <RefreshCw className="w-3 h-3" /> Recarregar dados
          </button>
        </div>
      )}
    </div>
  );
}
