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
  const sql = readFileSync(join(__dirname, '../supabase/migrations/006_scripit.sql'), 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Tabela scripit criada com sucesso!');
  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}
run();
