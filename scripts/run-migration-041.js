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

  const antes = await client.query('SELECT COUNT(*)::int AS n FROM clientes');
  console.log(`Clientes antes: ${antes.rows[0].n}`);

  const sqlFile = join(__dirname, '../supabase/migrations/041_promover_leads_para_clientes.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 041 (promover leads para clientes) executada!');
  } catch (err) {
    console.error('❌ Erro na migration 041:', err.message);
    process.exit(1);
  }

  const depois = await client.query('SELECT COUNT(*)::int AS n FROM clientes');
  console.log(`Clientes depois: ${depois.rows[0].n}`);
  console.log(`➡️  ${depois.rows[0].n - antes.rows[0].n} leads promovidos para clientes.`);

  await client.end();
}

run();