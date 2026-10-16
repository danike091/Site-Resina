import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  const cols = await client.query(
    "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'users' ORDER BY ordinal_position"
  );
  console.log('Colunas da tabela users:');
  console.table(cols.rows);

  const { rows } = await client.query(
    "SELECT * FROM users WHERE username ILIKE '%miguel.conde%' OR name ILIKE '%miguel conde%' OR name ILIKE '%miguel%'"
  );
  console.log('Resultado da busca por miguel.conde:');
  console.table(rows);
  await client.end();
}
run().catch((e) => { console.error('Erro:', e.message); process.exit(1); });