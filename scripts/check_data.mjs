import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.VITE_SUPABASE_ANON_KEY
);

const tables = ['leads', 'clientes', 'vendas', 'visitas', 'users'];
for (const t of tables) {
  const result = await supabase.from(t).select('*');
  if (result.error) {
    console.log(t + ': ERRO - ' + result.error.message + ' (code: ' + result.error.code + ')');
  } else {
    console.log(t + ': ' + (result.data ? result.data.length : 0) + ' registros');
  }
}
