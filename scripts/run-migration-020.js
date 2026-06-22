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

  const sqlFile = join(__dirname, '../supabase/migrations/020_storage_buckets_comprovantes_avatares.sql');
  const sql = readFileSync(sqlFile, 'utf8');

  try {
    await client.query(sql);
    console.log('✅ Buckets "comprovantes-gastos" e "avatares" criados com sucesso!');
  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
