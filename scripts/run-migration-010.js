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
  const sql = readFileSync(join(__dirname, '../supabase/migrations/010_precos_semana_tipo.sql'), 'utf8');
  await client.query(sql);
  console.log('Migration 010_precos_semana_tipo aplicada com sucesso!');
  await client.end();
}

run().catch(err => { console.error(err); process.exit(1); });
