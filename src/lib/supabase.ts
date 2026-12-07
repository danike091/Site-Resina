import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL_FALLBACK, SUPABASE_ANON_KEY_FALLBACK } from '@/lib/env.runtime';

// Prioriza as variáveis injetadas pelo Vite (import.meta.env). Se elas não
// chegarem ao navegador (servidor de preview carregado antes do .env, por
// exemplo), usa o fallback gerado em build a partir do .env. Apenas valores
// PUBLICOS (anon key) — nunca a service role.
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || SUPABASE_URL_FALLBACK;
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || SUPABASE_ANON_KEY_FALLBACK;

export const supabaseUrlConfigured = !!supabaseUrl && /^https?:\/\//.test(supabaseUrl);
export const supabaseKeyConfigured = !!supabaseAnonKey && supabaseAnonKey.length > 20;

if (typeof window !== 'undefined') {
  // eslint-disable-next-line no-console
  console.info('[supabase] url configurada?', supabaseUrlConfigured, '| chave configurada?', supabaseKeyConfigured);
}

export const supabase = createClient(
  supabaseUrlConfigured ? supabaseUrl : 'https://invalid.placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-anon-key'
);
