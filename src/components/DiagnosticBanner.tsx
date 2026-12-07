import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { supabaseUrlConfigured, supabaseKeyConfigured } from '@/lib/supabase';
import { AlertTriangle, RefreshCw, X, CheckCircle2, Loader2, XCircle } from 'lucide-react';

// Lista de tabelas consultadas no carregamento, para mostrar status OK/erro de cada uma.
const TABELAS = [
  'leads', 'clientes', 'vendas', 'visitas', 'metas',
  'meta_escritorio', 'relatorios', 'configuracoes', 'ferias', 'negociacoes_hist',
];

// Painel de diagnóstico: sempre visível enquanto diagnosticamos o problema de
// "nada carrega". Mostra status da conexão, contagens por tabela e presença das
// variáveis de ambiente no navegador. Remove quando estabilizar.

export function DiagnosticBanner() {
  const { data, loading, loadError, tableErrors, reload } = useApp();
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(true);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-3 right-3 z-[9999] rounded-full bg-primary text-primary-foreground px-3 py-2 text-xs font-medium shadow-lg"
      >
        Diagnóstico
      </button>
    );
  }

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

  const urlOk = supabaseUrlConfigured;
  const keyOk = supabaseKeyConfigured;
  const erroRede = temErro && /falha de rede|Load failed|Failed to fetch|NetworkError/i.test(loadError || '');

  const cor = temErro ? 'bg-red-600' : loading ? 'bg-amber-500' : totalGeral === 0 ? 'bg-orange-500' : 'bg-emerald-600';

  return (
    <div className="fixed bottom-3 right-3 z-[9999] w-[360px] max-w-[calc(100vw-1.5rem)] rounded-xl shadow-2xl shadow-black/40 overflow-hidden border border-border">
      <div className={`${cor} text-white px-3 py-2 flex items-center gap-2`}>
        {temErro ? <XCircle className="w-4 h-4 shrink-0" /> : loading ? <Loader2 className="w-4 h-4 shrink-0 animate-spin" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
        <span className="text-xs font-semibold flex-1">
          {temErro ? (erroRede ? 'Sem conexão com o banco' : 'Erro ao carregar dados') : loading ? 'Carregando dados…' : totalGeral === 0 ? 'Banco retornou vazio' : 'Dados carregados'}
        </span>
        <button onClick={() => setExpanded(e => !e)} className="text-white/90 hover:text-white text-[11px] underline">
          {expanded ? 'ocultar' : 'detalhes'}
        </button>
        <button onClick={() => setOpen(false)} className="text-white/90 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>

      {expanded && (
        <div className="bg-card text-card-foreground p-3 text-[11px] space-y-2.5 max-h-[320px] overflow-auto">
          {/* Erro */}
          {temErro && (
            <div>
              <p className="font-semibold text-red-600 mb-1">Mensagem de erro do banco:</p>
              <p className="text-muted-foreground break-words bg-muted/40 rounded p-1.5">{loadError}</p>
            </div>
          )}

          {/* Variáveis de ambiente no navegador */}
          <div>
            <p className="font-semibold mb-1">Variáveis de ambiente (navegador):</p>
            <div className="space-y-0.5 text-muted-foreground">
              <span className="flex justify-between">
                <span>VITE_SUPABASE_URL</span>
                <span className={urlOk ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                  {urlOk ? '✓ presente' : '✗ ausente/vazia'}
                </span>
              </span>
              <span className="flex justify-between">
                <span>VITE_SUPABASE_ANON_KEY</span>
                <span className={keyOk ? 'text-emerald-600 font-medium' : 'text-red-600 font-medium'}>
                  {keyOk ? '✓ presente' : '✗ ausente/vazia'}
                </span>
              </span>
            </div>
            {!urlOk && !keyOk && (
              <p className="mt-1.5 text-red-600 leading-snug">
                As chaves do banco não chegaram ao navegador. Por isso todas as
                tabelas falham com “Load failed”. Clique no ícone de chave na
                barra de URL do Preview e confirme os valores de
                VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.
              </p>
            )}
            {urlOk && keyOk && temErro && (
              <p className="mt-1.5 text-amber-600 leading-snug">
                {erroRede
                  ? 'As chaves estão presentes, mas a sua conexão não consegue alcançar o banco. Pode ser o Wi-Fi/VPN do iPad bloqueando o endereço, ou o banco reiniciando. Toque em “Recarregar dados” — se persistir, teste em outra internet (ex.: dados móveis).'
                  : 'As chaves estão presentes, mas a conexão ainda falha. Tente recarregar; se persistir, pode ser bloqueio de rede ou o banco pausado.'}
              </p>
            )}
          </div>

          {/* Contagens */}
          <div>
            <p className="font-semibold mb-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" /> Status por tabela:
            </p>
            <div className="space-y-1 text-muted-foreground">
              {TABELAS.map(t => {
                const erro = tableErrors[t];
                const cnt = (counts as Record<string, number>)[t] ?? 0;
                return erro ? (
                  <div key={t} className="rounded bg-red-500/10 p-1.5">
                    <span className="flex justify-between font-medium text-red-600">
                      <span>✗ {t}</span>
                    </span>
                    <span className="block text-[10px] text-red-500/90 break-words mt-0.5">{erro}</span>
                  </div>
                ) : (
                  <span key={t} className="flex justify-between">
                    <span>✓ {t}</span>
                    <span className="font-medium text-foreground tabular-nums">{cnt} registro(s)</span>
                  </span>
                );
              })}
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
