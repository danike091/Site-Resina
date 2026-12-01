import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import pg from 'pg';

const { Client } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco de dados');
  const sqlFile = join(__dirname, '../supabase/migrations/052_relatorios_anexos.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 052 aplicada: colunas de anexo + bucket relatorios-anexos!');
  } catch (err) {
    console.error('❌ Erro na migration 052:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
