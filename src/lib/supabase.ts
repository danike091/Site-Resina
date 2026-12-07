import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

// Diagnóstico exposto no console para identificar problemas de configuração.
// Se a URL ou a chave estiverem vazias/malformadas, todas as chamadas falham
// com "TypeError: Load failed" no navegador.
if (typeof window !== 'undefined') {
  // eslint-disable-next-line no-console
  console.info('[supabase] url presente?', !!supabaseUrl, '| chave presente?', !!supabaseAnonKey);
  if (!supabaseUrl) {
    // eslint-disable-next-line no-console
    console.error('[supabase] VITE_SUPABASE_URL está VAZIA — as variáveis de ambiente não chegaram ao navegador. Verifique o arquivo .env e o painel de variáveis de ambiente.');
  }
  if (!supabaseAnonKey) {
    // eslint-disable-next-line no-console
    console.error('[supabase] VITE_SUPABASE_ANON_KEY está VAZIA — as variáveis de ambiente não chegaram ao navegador.');
  }
}

export const supabaseUrlConfigured = !!supabaseUrl && /^https?:\/\//.test(supabaseUrl);
export const supabaseKeyConfigured = !!supabaseAnonKey && supabaseAnonKey.length > 20;

export const supabase = createClient(
  supabaseUrl && /^https?:\/\//.test(supabaseUrl) ? supabaseUrl : 'https://invalid.placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
