import { readFileSync } from 'fs';
import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
console.log('Conectado ao banco');
const sql = readFileSync('/workspace/supabase/migrations/008_financeiro_meses.sql', 'utf8');
try {
  await client.query(sql);
  console.log('Tabela financeiro_meses_publicados criada com sucesso!');
} catch(err) {
  console.error('Erro:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
