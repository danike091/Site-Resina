import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

// Garante que estes usuários existam no banco.
// IMPORTANTE: ON CONFLICT (id) DO NOTHING — NUNCA sobrescreve um usuário
// existente (isso evita substituir um vendedor por outro usando o mesmo id).
const users = [
  { id: '4', name: 'Joaquim Ulson',   username: 'joaquim.ulson',  role: 'vendedor' },
  { id: '7', name: 'Pedro Augusto',   username: 'pedro.augusto', role: 'vendedor' },
];

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco de dados');

  try {
    for (const u of users) {
      const res = await client.query(
        `INSERT INTO users (id, name, username, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [u.id, u.name, u.username, u.role]
      );
      if (res.rowCount > 0) {
        console.log(`✅ Usuário criado: ${u.username} (${u.name}, id ${u.id})`);
      } else {
        console.log(`• Usuário id ${u.id} já existe — mantido como está (não sobrescrito).`);
      }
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
