const https = require('https');
const fs = require('fs');

const env = Object.fromEntries(
  fs.readFileSync('.env', 'utf8').split('\n')
    .filter(l => l && l.includes('='))
    .map(l => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })
);

const projectId = env.VITE_LASY_PROJECT_ID || env.SUPABASE_PROJECT_REF;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

function executeQuery(label, sql) {
  return new Promise((resolve) => {
    const body = JSON.stringify({ sql });
    const options = {
      hostname: 'lasy-cloud-api.lasy.com.br',
      path: '/api/projects/' + projectId + '/execute-sql',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + key,
        'Content-Length': Buffer.byteLength(body)
      }
    };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        console.log('\n=== ' + label + ' (status: ' + res.statusCode + ') ===');
        try { console.log(JSON.stringify(JSON.parse(data), null, 2).slice(0, 4000)); }
        catch (e) { console.log(data.substring(0, 4000)); }
        resolve();
      });
    });
    req.on('error', (e) => { console.log('ERR ' + label + ': ' + e.message); resolve(); });
    req.setTimeout(30000, () => { req.destroy(); console.log('TIMEOUT ' + label); resolve(); });
    req.write(body); req.end();
  });
}

(async () => {
  await executeQuery('TABELAS', `SELECT table_name FROM information_schema.tables WHERE table_schema='public' ORDER BY table_name;`);
  await executeQuery('CONTAGENS', `SELECT 'leads' t, count(*)::int n FROM leads UNION ALL SELECT 'clientes', count(*)::int FROM clientes UNION ALL SELECT 'vendas', count(*)::int FROM vendas UNION ALL SELECT 'visitas', count(*)::int FROM visitas UNION ALL SELECT 'metas', count(*)::int FROM metas UNION ALL SELECT 'users', count(*)::int FROM users UNION ALL SELECT 'relatorios', count(*)::int FROM relatorios UNION ALL SELECT 'ferias', count(*)::int FROM ferias UNION ALL SELECT 'negociacoes_hist', count(*)::int FROM negociacoes_hist UNION ALL SELECT 'configuracoes', count(*)::int FROM configuracoes UNION ALL SELECT 'gastos_vendedor', count(*)::int FROM gastos_vendedor UNION ALL SELECT 'reset_log', count(*)::int FROM reset_log;`);
  await executeQuery('RLS', `SELECT relname, relrowsecurity FROM pg_class WHERE relname IN ('leads','clientes','vendas','visitas','metas','users','relatorios','ferias','negociacoes_hist','configuracoes','gastos_vendedor') AND relkind='r';`);
  await executeQuery('POLICIES', `SELECT schemaname, tablename, policyname, cmd, permissive, roles, qual FROM pg_policies WHERE schemaname='public' ORDER BY tablename;`);
  await executeQuery('LEADS_RECENTES', `SELECT nome_empresa, status, vendedor_responsavel, criado_em FROM leads ORDER BY criado_em DESC LIMIT 5;`);
  await executeQuery('VENDAS_RECENTES', `SELECT empresa, vendedor, data_emissao, valor_total FROM vendas ORDER BY criado_em DESC LIMIT 5;`);
  await executeQuery('USERS', `SELECT id, name, username, role FROM users ORDER BY id LIMIT 20;`);
})();
