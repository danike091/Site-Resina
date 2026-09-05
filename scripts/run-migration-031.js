import pg from 'pg';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  const file = '../supabase/migrations/031_financeiro_planilhas.sql';
  const sql = readFileSync(join(__dirname, file), 'utf8');
  await client.query(sql);
  console.log(`✓ ${file} aplicado`);
  await client.end();
  console.log('Migração 031 (planilhas de comissão) aplicada com sucesso!');
}

run().catch(err => { console.error('Erro:', err.message); process.exit(1); });