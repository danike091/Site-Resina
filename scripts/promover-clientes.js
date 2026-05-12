import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

async function main() {
  await client.connect();

  // Busca os leads da Águia Plast e Gelza Plast
  const { rows: leads } = await client.query(`
    SELECT * FROM leads
    WHERE LOWER(nome_empresa) LIKE '%aguia plast%'
       OR LOWER(nome_empresa) LIKE '%gelza plast%'
  `);

  console.log('Leads encontrados:', leads.map(l => ({ id: l.id, empresa: l.nome_empresa, responsavel: l.vendedor_responsavel })));

  // Verifica se já existem na tabela de clientes
  const { rows: existentes } = await client.query(`
    SELECT nome_empresa FROM clientes
    WHERE LOWER(nome_empresa) LIKE '%aguia plast%'
       OR LOWER(nome_empresa) LIKE '%gelza plast%'
  `);

  console.log('Já existem como clientes:', existentes.map(c => c.nome_empresa));

  for (const lead of leads) {
    const jaExiste = existentes.some(c =>
      c.nome_empresa.toLowerCase().includes(lead.nome_empresa.toLowerCase().split(' ')[0])
    );

    if (jaExiste) {
      console.log(`Pulando ${lead.nome_empresa} — já é cliente`);
      continue;
    }

    const { rows: inserted } = await client.query(`
      INSERT INTO clientes (
        nome_empresa, cidade, estado, nome_comprador, telefone, email,
        materiais, condicao_pagamento, volume_mensal, ultimo_pedido,
        ultimo_contato, status, analise_credito, observacoes,
        vendedor_responsavel, data_criacao
      ) VALUES (
        $1, $2, $3, $4, $5, $6,
        $7, $8, $9, $10,
        $11, 'ativo', 'nao', '',
        $12, NOW()
      ) RETURNING id, nome_empresa, data_criacao
    `, [
      lead.nome_empresa,
      lead.cidade || '',
      lead.estado || '',
      lead.nome_comprador || '',
      lead.telefone || '',
      lead.email || '',
      lead.materiais || '{}',
      lead.condicao_pagamento || '',
      0,
      null,
      null,
      lead.vendedor_responsavel || null,
    ]);

    console.log(`✅ Criado cliente: ${inserted[0].nome_empresa} (id: ${inserted[0].id}, data: ${inserted[0].data_criacao})`);
  }

  await client.end();
}

main().catch(err => {
  console.error('Erro:', err.message);
  process.exit(1);
});
