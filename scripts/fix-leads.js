import pg from 'pg'

const { Client } = pg

const DATABASE_URL = 'postgresql://postgres:iw17rICBbOb1_DEqgHKKzWXoGvrFa9wYdO1B59y_fN8@db.afghtrixckykvwwbvrel.supabase.co:5432/postgres'

const client = new Client({ connectionString: DATABASE_URL, ssl: { rejectUnauthorized: false } })

async function run() {
  await client.connect()
  console.log('Conectado ao banco de dados.\n')

  // 1. Atualizar Gelza Plast
  console.log('=== 1. Atualizando cliente_novo para Gelza Plast ===')
  const r1 = await client.query("UPDATE leads SET cliente_novo = true WHERE LOWER(nome_empresa) LIKE '%gelza%'")
  console.log(`Linhas afetadas: ${r1.rowCount}\n`)

  // 2. Atualizar MPV
  console.log('=== 2. Atualizando cliente_novo para MPV Soluções ===')
  const r2 = await client.query("UPDATE leads SET cliente_novo = true WHERE LOWER(nome_empresa) LIKE '%mpv%'")
  console.log(`Linhas afetadas: ${r2.rowCount}\n`)

  // 3. Confirmar alterações na tabela leads
  console.log('=== 3. Confirmação das alterações em leads ===')
  const r3 = await client.query(
    "SELECT nome_empresa, vendedor_responsavel, cliente_novo, status FROM leads WHERE LOWER(nome_empresa) LIKE '%gelza%' OR LOWER(nome_empresa) LIKE '%mpv%'"
  )
  if (r3.rows.length === 0) {
    console.log('Nenhum registro encontrado para gelza ou mpv em leads.')
  } else {
    console.table(r3.rows)
  }

  // 4. Verificar MPV na tabela clientes
  console.log('\n=== 4. Verificando MPV na tabela clientes ===')
  const r4 = await client.query(
    "SELECT nome_empresa, vendedor_responsavel, data_criacao FROM clientes WHERE LOWER(nome_empresa) LIKE '%mpv%'"
  )
  if (r4.rows.length === 0) {
    console.log('Nenhum registro encontrado para mpv em clientes.')
  } else {
    console.table(r4.rows)
  }

  await client.end()
  console.log('\nConexão encerrada.')
}

run().catch(err => {
  console.error('Erro:', err.message)
  process.exit(1)
})
