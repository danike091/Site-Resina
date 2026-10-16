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

  const antesClientes = await client.query('SELECT COUNT(*)::int AS n FROM clientes');
  const antesLeads = await client.query("SELECT COUNT(*)::int AS n FROM leads WHERE status = 'em_contato'");
  console.log(`Antes — clientes: ${antesClientes.rows[0].n} | leads em contato: ${antesLeads.rows[0].n}`);

  const sqlFile = join(__dirname, '../supabase/migrations/043_rebaixar_clientes_incompletos.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 043 (rebaixar clientes incompletos) executada!');
  } catch (err) {
    console.error('❌ Erro na migration 043:', err.message);
    process.exit(1);
  }

  const depoisClientes = await client.query('SELECT COUNT(*)::int AS n FROM clientes');
  const depoisLeads = await client.query("SELECT COUNT(*)::int AS n FROM leads WHERE status = 'em_contato'");
  console.log(`Depois — clientes: ${depoisClientes.rows[0].n} | leads em contato: ${depoisLeads.rows[0].n}`);
  console.log(`➡️  ${antesClientes.rows[0].n - depoisClientes.rows[0].n} clientes rebaixados para Leads (em contato).`);

  await client.end();
}

run();