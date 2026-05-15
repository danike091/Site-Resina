const https = require('https');

const supabaseRef = "afghtrixckykvwwbvrel";
const serviceKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFmZ2h0cml4Y2t5a3Z3d2J2cmVsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3NjEzMTcwNiwiZXhwIjoyMDkxNzA3NzA2fQ.Sqfn39xj6-NpBNkLHwPBDqmqTsNaV3FhNf6KsR1sRD0";

function httpsGet(hostname, path, headers) {
  return new Promise((resolve) => {
    const options = { hostname, path, method: 'GET', headers };
    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => data += chunk);
      res.on('end', () => resolve({ status: res.statusCode, body: data }));
    });
    req.on('error', (e) => resolve({ status: 0, body: e.message }));
    req.setTimeout(30000, () => { req.destroy(); resolve({ status: 0, body: 'TIMEOUT' }); });
    req.end();
  });
}

const headers = {
  'apikey': serviceKey,
  'Authorization': 'Bearer ' + serviceKey,
  'Content-Type': 'application/json'
};

(async () => {
  const hostname = supabaseRef + '.supabase.co';

  // Get all columns for vendas
  console.log('\n=== COLUNAS DA TABELA vendas ===');
  const colVendas = await httpsGet(hostname, '/rest/v1/vendas?limit=0', headers);
  console.log('Status:', colVendas.status);

  // Get vendas with all columns, ordered by data_emissao
  console.log('\n=== DADOS vendas (id, empresa, vendedor, data_emissao - TODAS COLUNAS) ===');
  const vendas = await httpsGet(hostname, '/rest/v1/vendas?select=*&order=data_emissao', headers);
  console.log('Status:', vendas.status);
  try {
    const parsed = JSON.parse(vendas.body);
    if (Array.isArray(parsed) && parsed.length > 0) {
      console.log('Colunas disponíveis:', Object.keys(parsed[0]).join(', '));
      console.log('Total de registros:', parsed.length);
      console.log('\nDados:');
      parsed.forEach(row => {
        console.log(JSON.stringify(row));
      });
    } else {
      console.log(JSON.stringify(parsed, null, 2));
    }
  } catch(e) {
    console.log(vendas.body.substring(0, 3000));
  }

  // Get clientes with all columns, ordered by data_criacao
  console.log('\n=== DADOS clientes (id, nome_empresa, vendedor_responsavel, data_criacao - TODAS COLUNAS) ===');
  const clientes = await httpsGet(hostname, '/rest/v1/clientes?select=*&order=data_criacao', headers);
  console.log('Status:', clientes.status);
  try {
    const parsed = JSON.parse(clientes.body);
    if (Array.isArray(parsed) && parsed.length > 0) {
      console.log('Colunas disponíveis:', Object.keys(parsed[0]).join(', '));
      console.log('Total de registros:', parsed.length);
      console.log('\nDados:');
      parsed.forEach(row => {
        console.log(JSON.stringify(row));
      });
    } else {
      console.log(JSON.stringify(parsed, null, 2));
    }
  } catch(e) {
    console.log(clientes.body.substring(0, 3000));
  }
})();
