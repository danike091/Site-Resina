import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

const newUsers = [
  { id: '4', name: 'Pedro Augusto',    username: 'pedro.augusto',    role: 'vendedor' },
  { id: '5', name: 'Gabriel Visneski', username: 'gabriel.visneski',  role: 'vendedor' },
  { id: '6', name: 'Dani Lobo',        username: 'dani.lobo',         role: 'vendedor' },
];

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco de dados');

  try {
    for (const u of newUsers) {
      await client.query(
        `INSERT INTO users (id, name, username, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO UPDATE
           SET name = EXCLUDED.name,
               username = EXCLUDED.username,
               role = EXCLUDED.role`,
        [u.id, u.name, u.username, u.role]
      );
      console.log(`✅ Usuário criado: ${u.username} (${u.name})`);
    }

    const { rows } = await client.query('SELECT id, name, username, role FROM users ORDER BY id');
    console.log('\n📋 Usuários atuais no banco:');
    console.table(rows);
  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
