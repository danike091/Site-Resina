// Publica o fechamento financeiro de Julho/2026
// Replica fielmente o botão "Publicar" do FinanceiroTab (Gestao.tsx -> publicarFinanceiro):
// soma receitas e despesas de financeiro_lancamentos do mês e faz upsert em financeiro_meses_publicados.
import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const mesChave = '2026-07';
const mesNum = 7;
const anoNum = 2026;

// 1) Soma dos lançamentos do mês (igual ao publicarFinanceiro do app)
const recRes = await client.query(
  `SELECT coalesce(sum(valor),0) as total FROM financeiro_lancamentos
   WHERE data >= $1 AND data < $2 AND tipo = 'receita'`,
  [`${mesChave}-01`, `${anoNum}-${String(mesNum + 1).padStart(2, '0')}-01`]
);
const despRes = await client.query(
  `SELECT coalesce(sum(valor),0) as total FROM financeiro_lancamentos
   WHERE data >= $1 AND data < $2 AND tipo = 'despesa'`,
  [`${mesChave}-01`, `${anoNum}-${String(mesNum + 1).padStart(2, '0')}-01`]
);

const totalReceitas = Number(recRes.rows[0].total);
const totalDespesas = Number(despRes.rows[0].total);
const saldo = totalReceitas - totalDespesas;

console.log(`Publicando financeiro de ${mesChave}:`);
console.log(`  Receitas:  R$ ${totalReceitas}`);
console.log(`  Despesas:  R$ ${totalDespesas}`);
console.log(`  Saldo:     R$ ${saldo}`);

// 2) Upsert em financeiro_meses_publicados (onConflict mes_chave)
const { rows, error } = await client.query(
  `INSERT INTO financeiro_meses_publicados
     (mes_chave, mes, ano, total_receitas, total_despesas, saldo)
   VALUES ($1, $2, $3, $4, $5, $6)
   ON CONFLICT (mes_chave)
   DO UPDATE SET mes = EXCLUDED.mes, ano = EXCLUDED.ano,
                 total_receitas = EXCLUDED.total_receitas,
                 total_despesas = EXCLUDED.total_despesas,
                 saldo = EXCLUDED.saldo,
                 publicado_em = NOW()
   RETURNING id, mes_chave, publicado_em`,
  [mesChave, mesNum, anoNum, totalReceitas, totalDespesas, saldo]
);

if (error) {
  console.error('Erro ao publicar:', error);
  process.exit(1);
}

console.log(`\n✅ Financeiro de Julho/2026 publicado com sucesso!`);
console.log(`   ID: ${rows[0].id}`);
console.log(`   Publicado em: ${rows[0].publicado_em}`);

await client.end();
