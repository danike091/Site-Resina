import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

// 1. Atualiza status dos três leads para cliente_ativo
const upd = await client.query(`
  UPDATE leads
  SET status = 'cliente_ativo'
  WHERE LOWER(nome_empresa) LIKE '%aguia plast%'
     OR LOWER(nome_empresa) LIKE '%gelza plast%'
     OR LOWER(nome_empresa) LIKE '%cbs%'
  RETURNING id, nome_empresa, status
`);
console.log('Leads atualizados:', upd.rows);

// 2. Verifica se CBS já existe como cliente
const existe = await client.query(`
  SELECT nome_empresa FROM clientes
  WHERE LOWER(nome_empresa) LIKE '%cbs%'
`);
console.log('CBS já existe como cliente:', existe.rows);

// 3. Se CBS não existe como cliente, insere agora
if (existe.rows.length === 0) {
  const lead = await client.query(`SELECT * FROM leads WHERE LOWER(nome_empresa) LIKE '%cbs%' LIMIT 1`);
  const l = lead.rows[0];
  const ins = await client.query(
    `INSERT INTO clientes (
      nome_empresa, cidade, estado, nome_comprador, telefone, email,
      materiais, condicao_pagamento, volume_mensal, ultimo_pedido,
      ultimo_contato, status, analise_credito, observacoes,
      vendedor_responsavel, data_criacao
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,0,NULL,NULL,'ativo','nao','',$9,NOW())
    RETURNING id, nome_empresa`,
    [
      l.nome_empresa,
      l.cidade || '',
      l.estado || '',
      l.nome_comprador || '',
      l.telefone || '',
      l.email || '',
      l.materiais || '{}',
      l.condicao_pagamento || '',
      l.vendedor_responsavel || null,
    ]
  );
  console.log('CBS inserida como cliente:', ins.rows[0]);
} else {
  console.log('CBS já era cliente, nada a inserir.');
}

await client.end();
