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
  const sqlFile = join(__dirname, '../supabase/migrations/053_relatorios_gastos_vendedores.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 053 aplicada: coluna gastos_vendedores adicionada à tabela relatorios!');
  } catch (err) {
    console.error('❌ Erro na migration 053:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
