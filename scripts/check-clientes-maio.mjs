import pg from 'pg';
import { dirname } from 'path';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

// Todos os clientes de maio/2026
const r = await client.query(
  "SELECT c.id, c.nome_empresa, c.data_criacao, u.name as vendedor " +
  "FROM clientes c LEFT JOIN users u ON u.id = c.vendedor_responsavel::text " +
  "WHERE c.data_criacao >= '2026-05-01' AND c.data_criacao < '2026-06-01' " +
  "ORDER BY c.data_criacao"
);
console.log('Clientes de maio/2026 (' + r.rows.length + '):');
for (const c of r.rows) {
  const empresa = c.nome_empresa.toLowerCase().trim();
  const pedidos = await client.query(
    "SELECT empresa, data_emissao FROM vendas WHERE LOWER(TRIM(empresa)) = $1 AND data_emissao < '2026-05-01'",
    [empresa]
  );
  const temAnterior = pedidos.rows.length > 0;
  console.log((temAnterior ? '  EXCLUIR' : '  CONTA  ') + ' | ' + c.nome_empresa + ' | ' + c.vendedor + ' | criado: ' + c.data_criacao.toISOString().split('T')[0]);
  if (temAnterior) console.log('    -> pedido anterior:', JSON.stringify(pedidos.rows));
}

await client.end();
