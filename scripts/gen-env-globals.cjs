// Lê as variáveis PUBLICAS (prefixo VITE_) do .env e gera um arquivo
// src/lib/env.runtime.ts com os valores fixos como fallback. Isso garante
// que o navegador sempre tenha a URL e a chave anon do banco, mesmo que o
// servidor de dev não injete import.meta.env corretamente.
// Apenas valores PUBLICOS (anon key) — NUNCA a service role.
const fs = require('fs');
const path = require('path');

const lines = fs.readFileSync('.env', 'utf8').split('\n');
const env = {};
for (const l of lines) {
  if (!l || l.startsWith('#') || !l.includes('=')) continue;
  const i = l.indexOf('=');
  const k = l.slice(0, i).trim();
  const v = l.slice(i + 1).trim().replace(/^["']|["']$/g, '');
  env[k] = v;
}

const url = env.VITE_SUPABASE_URL || '';
const anon = env.VITE_SUPABASE_ANON_KEY || '';

const out = `// ARQUIVO GERADO AUTOMATICAMENTE por scripts/gen-env-globals.cjs
// Contém apenas valores PUBLICOS (chave anon) — seguros para o navegador.
// Atualize rodando: node scripts/gen-env-globals.cjs
export const SUPABASE_URL_FALLBACK = ${JSON.stringify(url)};
export const SUPABASE_ANON_KEY_FALLBACK = ${JSON.stringify(anon)};
`;

const target = path.join(__dirname, '..', 'src', 'lib', 'env.runtime.ts');
fs.writeFileSync(target, out);
console.log('Gerado:', target);
console.log('URL length:', url.length, '| anon length:', anon.length);
