import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

// Cria o usuário gestor rodrigo.galiano (id 8).
// ON CONFLICT (id) DO NOTHING — não sobrescreve caso já exista.
const user = { id: '8', name: 'Rodrigo Galiano', username: 'rodrigo.galiano', role: 'gestor' };

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco de dados');
  try {
    const res = await client.query(
      `INSERT INTO users (id, name, username, role)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO NOTHING`,
      [user.id, user.name, user.username, user.role]
    );
    if (res.rowCount > 0) {
      console.log(`✅ Usuário criado: ${user.username} (${user.name}, id ${user.id}, ${user.role})`);
    } else {
      console.log(`• Usuário id ${user.id} já existe — mantido como está.`);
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
