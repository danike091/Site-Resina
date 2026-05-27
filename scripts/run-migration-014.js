import pg from 'pg';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const { Client } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  const sql = readFileSync(join(__dirname, '../supabase/migrations/014_venda_fechada.sql'), 'utf8');
  console.log('Executando migração 014 — coluna venda_fechada...');
  await client.query(sql);
  await client.end();
  console.log('Migração 014 concluída!');
}

main().catch(err => { console.error('Erro:', err.message); process.exit(1); });
