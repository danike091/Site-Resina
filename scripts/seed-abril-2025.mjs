import pg from 'pg';
const { Client } = pg;
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
console.log('Conectado ao banco');

const MES_CHAVE = '2025-04';
const JUAN_ID = '1';
const MIGUEL_ID = '2';

try {
  // ── 1. Lançamentos financeiros ────────────────────────────────────────────
  const lancamentos = [
    {
      id: 'manual-receita-abril-2025',
      tipo: 'receita',
      categoria: 'Outros',
      descricao: 'Receita total — Abril 2025',
      valor: 47358.00,
      data: '2025-04-30',
    },
    {
      id: `sal-${JUAN_ID}-${MES_CHAVE}`,
      tipo: 'despesa',
      categoria: 'Salários',
      descricao: '[AUTO] Salário/Comissão — Juan Hurtado',
      valor: 45915.00,
      data: '2025-04-28',
    },
    {
      id: `sal-${MIGUEL_ID}-${MES_CHAVE}`,
      tipo: 'despesa',
      categoria: 'Salários',
      descricao: '[AUTO] Salário/Comissão — Miguel Conde',
      valor: 3113.00,
      data: '2025-04-28',
    },
  ];

  for (const l of lancamentos) {
    await client.query(`
      INSERT INTO financeiro_lancamentos (id, tipo, categoria, descricao, valor, data)
      VALUES ($1, $2, $3, $4, $5, $6)
      ON CONFLICT (id) DO UPDATE SET
        tipo = EXCLUDED.tipo,
        categoria = EXCLUDED.categoria,
        descricao = EXCLUDED.descricao,
        valor = EXCLUDED.valor,
        data = EXCLUDED.data
    `, [l.id, l.tipo, l.categoria, l.descricao, l.valor, l.data]);
    console.log(`  Lançamento inserido: ${l.descricao}`);
  }

  // ── 2. Salários / comissões ────────────────────────────────────────────────
  const salarios = [
    { user_id: JUAN_ID,   fixo: 0,    comissao: 45915.00, mes_comissao: MES_CHAVE },
    { user_id: MIGUEL_ID, fixo: 2000, comissao: 1113.00,  mes_comissao: MES_CHAVE },
  ];

  for (const s of salarios) {
    await client.query(`
      INSERT INTO financeiro_salarios (user_id, fixo, comissao, mes_comissao)
      VALUES ($1, $2, $3, $4)
      ON CONFLICT (user_id, mes_comissao) DO UPDATE SET
        fixo = EXCLUDED.fixo,
        comissao = EXCLUDED.comissao
    `, [s.user_id, s.fixo, s.comissao, s.mes_comissao]);
    console.log(`  Salário inserido: user ${s.user_id} — fixo R$${s.fixo} + comissão R$${s.comissao}`);
  }

  // ── 3. Status de pagamento (ambos pagos em abril) ─────────────────────────
  const pagamentos = [
    { user_id: JUAN_ID,   mes: MES_CHAVE, pago: true },
    { user_id: MIGUEL_ID, mes: MES_CHAVE, pago: true },
  ];

  for (const p of pagamentos) {
    await client.query(`
      INSERT INTO financeiro_pagamentos (user_id, mes, pago)
      VALUES ($1, $2, $3)
      ON CONFLICT (user_id, mes) DO UPDATE SET pago = EXCLUDED.pago
    `, [p.user_id, p.mes, p.pago]);
    console.log(`  Pagamento marcado: user ${p.user_id} — pago: ${p.pago}`);
  }

  // ── 4. Publica o mês de abril no histórico ────────────────────────────────
  const totalReceitas = 47358.00;
  const totalDespesas = 45915.00 + 3113.00; // 49028.00
  const saldo = totalReceitas - totalDespesas; // -1670.00

  await client.query(`
    INSERT INTO financeiro_meses_publicados (mes_chave, mes, ano, total_receitas, total_despesas, saldo, publicado_em)
    VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (mes_chave) DO UPDATE SET
      mes = EXCLUDED.mes,
      ano = EXCLUDED.ano,
      total_receitas = EXCLUDED.total_receitas,
      total_despesas = EXCLUDED.total_despesas,
      saldo = EXCLUDED.saldo,
      publicado_em = EXCLUDED.publicado_em
  `, [MES_CHAVE, 4, 2025, totalReceitas, totalDespesas, saldo, '2025-04-30T18:00:00Z']);

  console.log(`\n✅ Financeiro de Abril/2025 inserido com sucesso!`);
  console.log(`   Receita:   R$ ${totalReceitas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`   Despesas:  R$ ${totalDespesas.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`);
  console.log(`   Saldo:     R$ ${saldo.toLocaleString('pt-BR', { minimumFractionDigits: 2 })} (Prejuízo)`);

} catch (err) {
  console.error('Erro:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
