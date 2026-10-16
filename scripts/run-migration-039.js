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

  // 1) Roda a migration que adiciona as novas colunas
  const sqlFile = join(__dirname, '../supabase/migrations/039_clientes_novos_campos.sql');
  const sql = readFileSync(sqlFile, 'utf8');
  try {
    await client.query(sql);
    console.log('✅ Migration 039 (novos campos de clientes) executada com sucesso!');
  } catch (err) {
    console.error('❌ Erro na migration 039:', err.message);
    process.exit(1);
  }

  // 2) Limpa a tabela de clientes — cada vendedor registra os seus do zero
  try {
    const before = await client.query('SELECT COUNT(*) FROM clientes');
    console.log(`Clientes antes: ${before.rows[0].count}`);
    await client.query('DELETE FROM clientes');
    const after = await client.query('SELECT COUNT(*) FROM clientes');
    console.log(`Clientes depois: ${after.rows[0].count}`);
    console.log('✅ Tabela de clientes limpa. Cada vendedor agora registra os seus.');
  } catch (err) {
    console.error('❌ Erro ao limpar tabela de clientes:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();