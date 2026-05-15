const https = require('https');

const projectId = "64e6d912-acd6-4916-8008-9dfb65f89d3d";
const key = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmZ2h0cml4Y2t5a3Z3d2J2cmVsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjEzMTcwNiwiZXhwIjoyMDkxNzA3NzA2fQ.Sqfn39xj6-NpBNkLHwPBDqmqTsNaV3FhNf6KsR1sRD0";

const queries = [
  {
    label: "QUERY 1 - vendas",
    sql: "SELECT id, empresa, vendedor, data_emissao, cliente_novo FROM vendas ORDER BY data_emissao;"
  },
  {
    label: "QUERY 2 - clientes",
    sql: "SELECT id, nome_empresa, vendedor_responsavel, data_criacao, cliente_novo FROM clientes ORDER BY data_criacao;"
  }
];

function executeQuery(label, sql) {
  return new Promise((resolve, reject) => {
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
      console.log('\n=== ' + label + ' - ERROR ===');
      console.log(e.message);
      resolve();
    });

    req.setTimeout(30000, () => {
      req.destroy();
      console.log('\n=== ' + label + ' - TIMEOUT ===');
      resolve();
    });

    req.write(body);
    req.end();
  });
}

(async () => {
  for (const q of queries) {
    await executeQuery(q.label, q.sql);
  }
})();
