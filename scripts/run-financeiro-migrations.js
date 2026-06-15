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

  const files = [
    '../supabase/migrations/007_financeiro.sql',
    '../supabase/migrations/008_financeiro_meses.sql',
  ];

  for (const file of files) {
    const sql = readFileSync(join(__dirname, file), 'utf8');
    await client.query(sql);
    console.log(`✓ ${file} aplicado`);
  }

  await client.end();
  console.log('Migrações financeiras aplicadas com sucesso!');
}

run().catch(err => { console.error('Erro:', err.message); process.exit(1); });
