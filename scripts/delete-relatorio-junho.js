import pg from 'pg'

const { Client } = pg
const client = new Client({ connectionString: process.env.DATABASE_URL })

async function deleteRelatorioJunho() {
  await client.connect()

  try {
    // Excluir da tabela relatorios
    const r1 = await client.query(
      'DELETE FROM relatorios WHERE mes = 6 AND ano = 2026 RETURNING id'
    )
    console.log(`relatorios: ${r1.rowCount} registro(s) excluído(s)`)

    // Excluir da tabela financeiro_meses_publicados
    const r2 = await client.query(
      "DELETE FROM financeiro_meses_publicados WHERE mes_chave = '2026-06' RETURNING id"
    )
    console.log(`financeiro_meses_publicados: ${r2.rowCount} registro(s) excluído(s)`)

    console.log('Relatório de junho excluído com sucesso!')
  } finally {
    await client.end()
  }
}

deleteRelatorioJunho().catch(console.error)
