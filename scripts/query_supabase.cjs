const https = require('https');

const supabaseUrl = "afghtrixckykvwwbvrel";
const serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmZ2h0cml4Y2t5a3Z3d2J2cmVsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjEzMTcwNiwiZXhwIjoyMDkxNzA3NzA2fQ.Sqfn39xj6-NpBNkLHwPBDqmqTsNaV3FhNf6KsR1sRD0";

function restQuery(table, select, order) {
  return new Promise((resolve) => {
    const path = '/rest/v1/' + table + '?select=' + encodeURIComponent(select) + '&order=' + encodeURIComponent(order);
    const options = {
      hostname: supabaseUrl + '.supabase.co',
      path: path,
      method: 'GET',
      headers: {
        'apikey': serviceKey,
        'Authorization': 'Bearer ' + serviceKey,
        'Content-Type': 'application/json'
      }
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => {
        console.log('\nStatus: ' + res.statusCode);
        try {
          const parsed = JSON.parse(data);
          console.log(JSON.stringify(parsed, null, 2));
        } catch (e) {
          console.log(data.substring(0, 5000));
        }
        resolve();
      });
    });

    req.on('error', (e) => {
      console.log('ERROR: ' + e.message);
      resolve();
    });

    req.setTimeout(30000, () => {
      req.destroy();
      console.log('TIMEOUT');
      resolve();
    });

    req.end();
  });
}

(async () => {
  console.log('\n=== QUERY 1 - vendas ===');
  await restQuery('vendas', 'id,empresa,vendedor,data_emissao,cliente_novo', 'data_emissao');

  console.log('\n=== QUERY 2 - clientes ===');
  await restQuery('clientes', 'id,nome_empresa,vendedor_responsavel,data_criacao,cliente_novo', 'data_criacao');
})();
