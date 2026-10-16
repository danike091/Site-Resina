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

  const sqlFile = join(__dirname, '../supabase/migrations/040_lead_status_novo_funil.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 040 (novo funil de lead) executada com sucesso!');

    const { rows: porStatus } = await client.query(
      "SELECT status, COUNT(*)::int AS n FROM leads GROUP BY status ORDER BY status"
    );
    console.log('Distribuição de status dos leads agora:');
    console.table(porStatus);
  } catch (err) {
    console.error('❌ Erro na migration 040:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();