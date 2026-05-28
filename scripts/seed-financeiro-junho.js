// Script: insere lançamentos financeiros de exemplo para Junho/2026
import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

const mes = '2026-06';

// Limpar lançamentos anteriores de junho (se houver)
await client.query(
  `DELETE FROM financeiro_lancamentos WHERE data >= '2026-06-01' AND data < '2026-07-01'`
);
await client.query(
  `DELETE FROM financeiro_salarios WHERE mes_comissao = $1`, [mes]
);

// ── Receitas ──────────────────────────────────────────────────────────────
const receitas = [
  { id: `rec-1-${mes}`, tipo: 'receita', categoria: 'Venda de Resina', descricao: 'Venda Polimix Concreto Ltda',        valor: 28400, data: '2026-06-05' },
  { id: `rec-2-${mes}`, tipo: 'receita', categoria: 'Venda de Resina', descricao: 'Venda Construtora Andrade & Filhos', valor: 22100, data: '2026-06-10' },
  { id: `rec-3-${mes}`, tipo: 'receita', categoria: 'Venda de Resina', descricao: 'Venda Arte em Resina SP',             valor: 17300, data: '2026-06-14' },
  { id: `rec-4-${mes}`, tipo: 'receita', categoria: 'Venda de Resina', descricao: 'Venda Resina & Cia Decorações',       valor: 14800, data: '2026-06-18' },
  { id: `rec-5-${mes}`, tipo: 'receita', categoria: 'Venda de Resina', descricao: 'Venda Mundo Criativo LTDA',           valor: 10200, data: '2026-06-23' },
  { id: `rec-6-${mes}`, tipo: 'receita', categoria: 'Outros',          descricao: 'Bonificação fornecedor',               valor: 2400,  data: '2026-06-28' },
];

// ── Despesas manuais ──────────────────────────────────────────────────────
const despesas = [
  { id: `dep-1-${mes}`, tipo: 'despesa', categoria: 'Aluguel',       descricao: 'Aluguel do escritório',           valor: 3200,  data: '2026-06-05' },
  { id: `dep-2-${mes}`, tipo: 'despesa', categoria: 'Marketing',     descricao: 'Anúncios Google/Instagram',        valor: 1800,  data: '2026-06-08' },
  { id: `dep-3-${mes}`, tipo: 'despesa', categoria: 'Logística',     descricao: 'Fretes e entregas do mês',         valor: 2600,  data: '2026-06-12' },
  { id: `dep-4-${mes}`, tipo: 'despesa', categoria: 'Administrativo','descricao': 'Material de escritório',          valor: 430,   data: '2026-06-15' },
  { id: `dep-5-${mes}`, tipo: 'despesa', categoria: 'Serviços',      descricao: 'Contador / Honorários',            valor: 980,   data: '2026-06-20' },
  { id: `dep-6-${mes}`, tipo: 'despesa', categoria: 'Outros',        descricao: 'Manutenção veículo',               valor: 650,   data: '2026-06-25' },
];

// ── Salários automáticos (usando IDs reais do sistema) ───────────────────
const salarios = [
  { user_id: '1', mes_comissao: mes, fixo: 0,    comissao: 9500  }, // Juan — comissão
  { user_id: '2', mes_comissao: mes, fixo: 2800,  comissao: 4820  }, // Miguel — fixo + comissão
  { user_id: '3', mes_comissao: mes, fixo: 2800,  comissao: 3150  }, // Gian — fixo + comissão
];

// Lançamentos automáticos de salário
const lancsAutoSalario = [
  { id: `sal-1-2026-06`, tipo: 'despesa', categoria: 'Remuneração', descricao: '[AUTO] Salário/Comissão — Juan Hurtado',  valor: 9500,  data: '2026-06-28' },
  { id: `sal-2-2026-06`, tipo: 'despesa', categoria: 'Remuneração', descricao: '[AUTO] Salário/Comissão — Miguel Conde',  valor: 7620,  data: '2026-06-28' },
  { id: `sal-3-2026-06`, tipo: 'despesa', categoria: 'Remuneração', descricao: '[AUTO] Salário/Comissão — Gian Luca',     valor: 5950,  data: '2026-06-28' },
];

const todos = [...receitas, ...despesas, ...lancsAutoSalario];

for (const l of todos) {
  await client.query(
    `INSERT INTO financeiro_lancamentos (id, tipo, categoria, descricao, valor, data)
     VALUES ($1, $2, $3, $4, $5, $6)
     ON CONFLICT (id) DO NOTHING`,
    [l.id, l.tipo, l.categoria, l.descricao, l.valor, l.data]
  );
}

for (const s of salarios) {
  await client.query(
    `INSERT INTO financeiro_salarios (user_id, mes_comissao, fixo, comissao)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id, mes_comissao) DO UPDATE SET fixo=$3, comissao=$4`,
    [s.user_id, s.mes_comissao, s.fixo, s.comissao]
  );
}

const totalReceitas = receitas.reduce((s, r) => s + r.valor, 0);
const totalDespesas = [...despesas, ...lancsAutoSalario].reduce((s, d) => s + d.valor, 0);
const saldo = totalReceitas - totalDespesas;

console.log('✅ Financeiro de Junho/2026 inserido!');
console.log(`   Receita:  R$ ${totalReceitas.toLocaleString('pt-BR')}`);
console.log(`   Despesas: R$ ${totalDespesas.toLocaleString('pt-BR')}`);
console.log(`   Saldo:    R$ ${saldo.toLocaleString('pt-BR')} ${saldo >= 0 ? '✅' : '❌'}`);

await client.end();
