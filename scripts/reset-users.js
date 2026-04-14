import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco de dados');

  try {
    // Remove todos os usuários antigos e insere os 3 novos
    await client.query(`DELETE FROM users`);
    console.log('🗑️  Usuários antigos removidos');

    await client.query(`
      INSERT INTO users (id, name, username, role) VALUES
        ('1', 'Juan Hurtado', 'juan.hurtado', 'gestor'),
        ('2', 'Miguel Conde',  'miguel.conde',  'vendedor'),
        ('3', 'Gian Luca',     'gian.luca',     'vendedor')
    `);
    console.log('✅ 3 usuários criados com sucesso!');
  } catch (err) {
    console.error('❌ Erro:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

run();
