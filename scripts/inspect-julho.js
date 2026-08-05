// Inspeção do estado dos dados de Julho/2026
import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

console.log('=== ESTADO DOS DADOS DE JULHO/2026 ===\n');

// 1. Relatório existe?
const r1 = await client.query(
  'SELECT id, mes, ano, faturamento_total, kg_total, gerado_em FROM relatorios WHERE mes = 7 AND ano = 2026'
);
console.log('1) Relatório (tabela relatorios) mes=7 ano=2026:');
console.log(r1.rows.length ? r1.rows : '  >>> NÃO EXISTE <<<');
console.log();

// 2. Mês publicado?
const r2 = await client.query(
  "SELECT * FROM financeiro_meses_publicados WHERE mes_chave = '2026-07'"
);
console.log('2) Financeiro publicado (mes_chave=2026-07):');
console.log(r2.rows.length ? r2.rows : '  >>> NÃO PUBLICADO <<<');
console.log();

// 3. Todos os meses publicados (para contexto)
const r2b = await client.query(
  'SELECT mes_chave, mes, ano, total_receitas, total_despesas, saldo FROM financeiro_meses_publicados ORDER BY mes_chave'
);
console.log('2b) Todos os meses publicados:');
console.log(r2b.rows.length ? r2b.rows : '  (nenhum)');
console.log();

// 4. Lançamentos financeiros de julho
const r3 = await client.query(
  `SELECT tipo, categoria, descricao, valor, data FROM financeiro_lancamentos
   WHERE data >= '2026-07-01' AND data < '2026-08-01' ORDER BY data`
);
console.log(`3) Lançamentos financeiros de julho (${r3.rows.length}):`);
const recJulho = r3.rows.filter(l => l.tipo === 'receita').reduce((s,l)=>s+Number(l.valor),0);
const despJulho = r3.rows.filter(l => l.tipo === 'despesa').reduce((s,l)=>s+Number(l.valor),0);
console.log(`   Receitas: R$ ${recJulho} | Despesas: R$ ${despJulho} | Saldo: R$ ${recJulho-despJulho}`);
console.log(r3.rows.length ? r3.rows : '  (nenhum lançamento)');
console.log();

// 5. Salários de julho
const r4 = await client.query(
  "SELECT * FROM financeiro_salarios WHERE mes_comissao = '2026-07'"
);
console.log(`4) Salários de julho (mes_comissao=2026-07) [${r4.rows.length}]:`);
console.log(r4.rows.length ? r4.rows : '  (nenhum)');
console.log();

// 6. Vendas de julho
const r5 = await client.query(
  `SELECT count(*) as total, coalesce(sum(valor),0) as faturamento, coalesce(sum(kg),0) as kg_total
   FROM vendas WHERE data >= '2026-07-01' AND data < '2026-08-01'`
);
console.log('5) Vendas de julho:');
console.log(r5.rows[0]);
const r5b = await client.query(
  `SELECT v.vendedor_id, u.nome, count(*) as vendas, coalesce(sum(v.valor),0) as reais, coalesce(sum(v.kg),0) as kg
   FROM vendas v LEFT JOIN users u ON u.id::text = v.vendedor_id::text
   WHERE v.data >= '2026-07-01' AND v.data < '2026-08-01'
   GROUP BY v.vendedor_id, u.nome ORDER BY reais DESC`
);
console.log('   Por vendedor:');
console.log(r5b.rows.length ? r5b.rows : '   (nenhuma venda)');
console.log();

// 7. Gastos de vendedor em julho
const r6 = await client.query(
  `SELECT count(*) as total, coalesce(sum(valor),0) as total_valor
   FROM gastos_vendedor WHERE data >= '2026-07-01' AND data < '2026-08-01'`
);
console.log('6) Gastos de vendedor em julho:');
console.log(r6.rows[0]);
console.log();

// 8. Movimentações de lead_history em julho (para pipeline)
const r7 = await client.query(
  `SELECT count(*) as total FROM lead_history WHERE registrado_em >= '2026-07-01' AND registrado_em < '2026-08-01'`
);
console.log('7) Movimentações de lead_history em julho:');
console.log(r7.rows[0]);

await client.end();
