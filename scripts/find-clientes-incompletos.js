import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
async function run() {
  await client.connect();
  const { rows } = await client.query(`
    SELECT id, nome_empresa, nome_comprador, telefone, condicao_pagamento, vendedor_responsavel
    FROM clientes
    WHERE TRIM(COALESCE(nome_comprador,'')) = ''
       OR TRIM(COALESCE(telefone,'')) = ''
       OR TRIM(COALESCE(condicao_pagamento,'')) = ''
    ORDER BY nome_empresa
  `);
  console.log(`Clientes sem comprador/telefone/condição completos: ${rows.length}`);
  console.table(rows.map(r => ({
    nome_empresa: r.nome_empresa,
    comprador: r.nome_comprador || '(vazio)',
    telefone: r.telefone || '(vazio)',
    condicao: r.condicao_pagamento || '(vazio)',
  })));
  await client.end();
}
run().catch(e => { console.error(e.message); process.exit(1); });