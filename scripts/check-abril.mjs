import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const lancs = await client.query("SELECT id, tipo, descricao, valor::numeric, data FROM financeiro_lancamentos WHERE data::text >= '2025-04-01' AND data::text <= '2025-04-30' ORDER BY data DESC");
const sals = await client.query("SELECT user_id, fixo::numeric, comissao::numeric FROM financeiro_salarios WHERE mes_comissao = '2025-04'");
const pub = await client.query("SELECT mes_chave, total_receitas::numeric, total_despesas::numeric, saldo::numeric FROM financeiro_meses_publicados WHERE mes_chave = '2025-04'");

console.log('LANÇAMENTOS ABRIL:');
lancs.rows.forEach(r => console.log(` ${r.tipo.toUpperCase()} | ${r.descricao} | R$ ${Number(r.valor).toLocaleString('pt-BR',{minimumFractionDigits:2})} | ${r.data}`));
console.log('\nSALÁRIOS ABRIL:');
sals.rows.forEach(r => console.log(` user_id=${r.user_id} | fixo R$${r.fixo} | comissão R$${r.comissao}`));
console.log('\nPUBLICADO:');
pub.rows.forEach(r => console.log(` ${r.mes_chave} | receitas R$${r.total_receitas} | despesas R$${r.total_despesas} | saldo R$${r.saldo}`));

await client.end();
