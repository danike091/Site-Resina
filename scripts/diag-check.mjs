import pg from 'pg';
import fs from 'fs';

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').split('\n')
    .filter(l => l && l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: { rejectUnauthorized: false } });

const Q = (t) => "'" + t + "'";
try {
  const tables = await pool.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;`);
  console.log("TABELAS:", tables.rows.map(r => r.table_name).join(", "));

  for (const t of ["leads","clientes","vendas","visitas","metas","meta_escritorio","relatorios","users","ferias","negociacoes_hist","configuracoes","gastos_vendedor","reset_log"]) {
    try {
      const c = await pool.query(`SELECT count(*)::int AS n FROM ${t}`);
      console.log(`${t}: ${c.rows[0].n}`);
    } catch (e) { console.log(`${t}: ERRO ${e.message}`); }
  }

  const rls = await pool.query(`SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('leads','clientes','vendas','visitas','metas','users','relatorios','ferias','negociacoes_hist','configuracoes') AND relkind='r';`);
  console.log("RLS:", JSON.stringify(rls.rows));

  // Sample recent leads / vendas
  const ldr = await pool.query(`SELECT nome_empresa, status, vendedor_responsavel, criado_em FROM leads ORDER BY criado_em DESC LIMIT 3;`);
  console.log("LEADS recentes:", JSON.stringify(ldr.rows));
  const vdr = await pool.query(`SELECT empresa, vendedor, data_emissao, valor_total FROM vendas ORDER BY criado_em DESC LIMIT 3;`);
  console.log("VENDAS recentes:", JSON.stringify(vdr.rows));
} catch (e) {
  console.error("ERR:", e.message);
} finally {
  await pool.end();
}
