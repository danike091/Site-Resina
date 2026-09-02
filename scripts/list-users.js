import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  const { rows } = await client.query('SELECT id, name, username, role, avatar FROM users ORDER BY id');
  console.log('Usuários no banco agora:');
  console.table(rows);
  await client.end();
}
run().catch((e) => { console.error('Erro:', e.message); process.exit(1); });
