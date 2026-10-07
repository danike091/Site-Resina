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

  const sqlFile = join(__dirname, '../supabase/migrations/034_leads_status_incluir_perdida.sql');
  const sql = readFileSync(sqlFile, 'utf8');

  try {
    await client.query(sql);
    console.log('✅ Constraint leads_status_check atualizada — negociacao_perdida agora permitida!');
  } catch (err) {
    console.error('❌ Erro na migration:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();