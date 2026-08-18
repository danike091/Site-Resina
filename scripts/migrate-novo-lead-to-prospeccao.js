// Move os leads da coluna "Novo Lead" para "Empresas Soltas" da Prospecção,
// preservando o vendedor responsável de cada lead (os leads do Joaquim vão
// para as empresas soltas do Joaquim, os do Miguel para as do Miguel, etc.).
// Após copiar, os leads novo_lead são removidos (a coluna foi extinta).
import pg from 'pg';
const { Client } = pg;

async function main() {
  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  console.log('Migrando leads "Novo Lead" → Empresas Soltas da Prospecção...');

  // Total inicial
  const { rows: antes } = await client.query(
    `SELECT COUNT(*)::int AS total FROM leads WHERE status = 'novo_lead'`
  );
  console.log(`  • Leads em novo_lead antes da migração: ${antes[0].total}`);

  if (antes[0].total === 0) {
    console.log('  • Nenhum lead em novo_lead. Nada a migrar.');
    await client.end();
    return;
  }

  // 1) Insere em prospeccao_empresas (status = 'solta') preservando o vendedor.
  //    Dedup: não duplica empresas já existentes na prospecção do mesmo vendedor
  //    (por nome) e não duplica leads com o mesmo nome para o mesmo vendedor.
  const insertRes = await client.query(`
    WITH src AS (
      SELECT
        COALESCE(
          NULLIF(l.vendedor_responsavel, ''),
          (SELECT id FROM users WHERE role = 'gestor' ORDER BY id LIMIT 1)
        ) AS usuario_id,
        l.nome_empresa,
        NULLIF(l.telefone, '') AS telefone,
        COALESCE(l.criado_em, now()) AS criado_em
      FROM leads l
      WHERE l.status = 'novo_lead'
        AND l.nome_empresa IS NOT NULL
        AND l.nome_empresa <> ''
    ),
    unicas AS (
      SELECT DISTINCT ON (usuario_id, nome_empresa) *
      FROM src
      ORDER BY usuario_id, nome_empresa, criado_em DESC
    )
    INSERT INTO prospeccao_empresas (usuario_id, nome_empresa, telefone, status, criado_em)
    SELECT u.usuario_id, u.nome_empresa, u.telefone, 'solta', u.criado_em
    FROM unicas u
    WHERE NOT EXISTS (
      SELECT 1 FROM prospeccao_empresas pe
      WHERE pe.usuario_id = u.usuario_id
        AND pe.nome_empresa ILIKE u.nome_empresa
    )
  `);
  console.log(`  • ${insertRes.rowCount} empresa(s) inserida(s) em "Empresas Soltas" da Prospecção.`);

  // 2) Remove os leads novo_lead (já copiados para a prospecção).
  //    lead_history referencia lead_id com ON DELETE CASCADE — histórico limpo junto.
  const delRes = await client.query(`DELETE FROM leads WHERE status = 'novo_lead'`);
  console.log(`  • ${delRes.rowCount} lead(s) removido(s) da categoria Leads.`);

  // Resumo por vendedor
  const { rows: resumo } = await client.query(`
    SELECT u.name AS vendedor, COUNT(*)::int AS soltas
    FROM prospeccao_empresas pe
    JOIN users u ON u.id = pe.usuario_id
    WHERE pe.status = 'solta'
    GROUP BY u.name
    ORDER BY soltas DESC
  `);
  console.log('\nResumo de empresas soltas por vendedor:');
  for (const r of resumo) {
    console.log(`  • ${r.vendedor}: ${r.soltas} solta(s)`);
  }

  await client.end();
  console.log('\n✅ Migração concluída.');
}

main().catch(err => {
  console.error('❌ Erro na migração:', err.message);
  process.exit(1);
});
