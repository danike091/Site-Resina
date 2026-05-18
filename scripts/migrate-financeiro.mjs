import { readFileSync } from 'fs';
import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
console.log('Conectado ao banco');
const sql = readFileSync('/workspace/supabase/migrations/007_financeiro.sql', 'utf8');
try {
  await client.query(sql);
  console.log('Tabelas financeiras criadas com sucesso!');
} catch(err) {
  console.error('Erro:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
