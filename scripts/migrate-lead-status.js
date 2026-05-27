// Migra os status antigos dos leads para os novos 5 status
import pg from 'pg';
const { Client } = pg;

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  console.log('Iniciando migração de status dos leads...');

  // Mapeamento: status antigos → novo status
  // novo_lead, ligar_novamente, enviar_email, perdido → novo_lead
  // em_contato_comprador, cliente_ativo, cliente_inativo → qualificado
  // cotacao_enviada, visita_marcada → negociacao
  const migracoes = [
    {
      de: ["'ligar_novamente'", "'enviar_email'", "'perdido'"],
      para: 'novo_lead',
      label: 'ligar_novamente / enviar_email / perdido → novo_lead',
    },
    {
      de: ["'em_contato_comprador'", "'cliente_ativo'", "'cliente_inativo'"],
      para: 'qualificado',
      label: 'em_contato_comprador / cliente_ativo / cliente_inativo → qualificado',
    },
    {
      de: ["'cotacao_enviada'", "'visita_marcada'"],
      para: 'negociacao',
      label: 'cotacao_enviada / visita_marcada → negociacao',
    },
  ];

  for (const m of migracoes) {
    const inClause = m.de.join(', ');
    const result = await client.query(
      `UPDATE leads SET status = $1 WHERE status IN (${inClause})`,
      [m.para]
    );
    console.log(`  ✓ ${m.label}: ${result.rowCount} lead(s) migrado(s)`);
  }

  // Marca como qualificado=true todos que ficaram em qualificado (se ainda não estiver)
  const resQ = await client.query(
    `UPDATE leads SET qualificado = true WHERE status = 'qualificado' AND qualificado = false`
  );
  console.log(`  ✓ qualificado=true aplicado em ${resQ.rowCount} lead(s)`);

  // Verifica total
  const { rows } = await client.query(
    `SELECT status, COUNT(*) as total FROM leads GROUP BY status ORDER BY status`
  );
  console.log('\nDistribuição final:');
  rows.forEach(r => console.log(`  ${r.status}: ${r.total}`));

  await client.end();
  console.log('\nMigração concluída!');
}

main().catch(err => { console.error('Erro:', err.message); process.exit(1); });
