import pg from 'pg';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const sqlPath = join(__dirname, '../supabase/migrations/019_financeiro_salarios_rendimento.sql');
const sql = readFileSync(sqlPath, 'utf8');

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL não definida');
  process.exit(1);
}

const client = new pg.Client({ connectionString: databaseUrl });

try {
  await client.connect();
  await client.query(sql);
  console.log('Migração 019_financeiro_salarios_rendimento aplicada com sucesso');
} catch (err) {
  console.error('Erro na migração:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
