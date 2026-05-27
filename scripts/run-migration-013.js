import pg from 'pg';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const { Client } = pg;
const __dirname = dirname(fileURLToPath(import.meta.url));

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const sql = readFileSync(join(__dirname, '../supabase/migrations/013_new_lead_status.sql'), 'utf8');
  console.log('Executando migração 013 — novos status de leads...');
  await client.query(sql);

  const { rows } = await client.query(
    `SELECT status, COUNT(*) as total FROM leads GROUP BY status ORDER BY status`
  );
  console.log('\nDistribuição final dos leads:');
  rows.forEach(r => console.log(`  ${r.status}: ${r.total}`));

  await client.end();
  console.log('\nMigração 013 concluída com sucesso!');
}

main().catch(err => { console.error('Erro:', err.message); process.exit(1); });
