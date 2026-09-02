// Restaura o usuário Joaquim no id '4' (que foi sobrescrito por engano)
// e adiciona o Pedro Augusto como usuário NOVO no id '7' (sem sobrescrever ninguém).
import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function run() {
  await client.connect();
  console.log('✅ Conectado ao banco');

  // 1) Restaura o Joaquim no id '4' (id original dele)
  await client.query(
    `UPDATE public.users
       SET name = $1, username = $2, role = $3
     WHERE id = $4`,
    ['Joaquim Ulson', 'joaquim.ulson', 'vendedor', '4']
  );
  console.log('✅ Joaquim restaurado no id 4');

  // 2) Adiciona o Pedro Augusto como usuário NOVO (id '7') — ON CONFLICT DO NOTHING
  //    garante que nunca sobrescreve ninguém se o id já existir.
  const ins = await client.query(
    `INSERT INTO public.users (id, name, username, role)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (id) DO NOTHING`,
    ['7', 'Pedro Augusto', 'pedro.augusto', 'vendedor']
  );
  console.log(`✅ Pedro Augusto adicionado no id 7 (linhas inseridas: ${ins.rowCount})`);

  // Confirmação final
  const { rows } = await client.query(
    `SELECT id, name, username, role FROM public.users ORDER BY id`
  );
  console.log('\n📋 Usuários atuais no banco:');
  console.table(rows);

  await client.end();
}

run().catch((err) => {
  console.error('❌ Erro:', err.message);
  process.exit(1);
});
