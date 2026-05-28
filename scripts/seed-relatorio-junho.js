// Script: insere relatório de exemplo para Junho/2026
// Executa: node scripts/seed-relatorio-junho.js

import pg from 'pg';
const { Client } = pg;

const client = new Client({ connectionString: process.env.DATABASE_URL });

await client.connect();

// ── Dados simulados ──────────────────────────────────────────────────────────
const mes = 6;
const ano = 2026;

// Vendedores (IDs reais do sistema: 1=Juan, 2=Miguel, 3=Gian)
const vendedores = [
  {
    userId: '2', nome: 'Miguel Conde',
    reais: 48200, kg: 620,
    leads: 14, clientes: 4, visitas: 9,
    novoLead: 14, identificacao: 11, qualificado: 8,
    negociacao: 6, negociacaoPerdida: 2, vendasFechadas: 5,
  },
  {
    userId: '3', nome: 'Gian Luca',
    reais: 31500, kg: 410,
    leads: 10, clientes: 3, visitas: 7,
    novoLead: 10, identificacao: 8, qualificado: 6,
    negociacao: 4, negociacaoPerdida: 1, vendasFechadas: 3,
  },
  {
    userId: '1', nome: 'Juan Hurtado',
    reais: 19800, kg: 240,
    leads: 6, clientes: 2, visitas: 4,
    novoLead: 6, identificacao: 5, qualificado: 4,
    negociacao: 3, negociacaoPerdida: 1, vendasFechadas: 2,
  },
];

const topClientes = [
  { empresa: 'Polimix Concreto Ltda',       total: 28400, kg: 360, vendedorNome: 'Miguel Conde' },
  { empresa: 'Construtora Andrade & Filhos', total: 22100, kg: 285, vendedorNome: 'Gian Luca'   },
  { empresa: 'Arte em Resina SP',            total: 17300, kg: 210, vendedorNome: 'Juan Hurtado' },
];

// Pipeline total do escritório no mês
const pipeline = {
  novoLead: 30,
  identificacao: 24,
  qualificado: 18,
  negociacao: 13,
  negociacaoPerdida: 4,
  vendasFechadas: 10,
  clientesNovos: 9,
};

// Taxas de conversão (%)
const pct = (n, d) => d > 0 ? Math.round((n / d) * 1000) / 10 : 0;
const conversao = {
  novoParaIdentificacao:         pct(24, 30),  // 80%
  novoParaQualificado:           pct(18, 30),  // 60%
  novoParaNegociacao:            pct(13, 30),  // 43.3%
  novoParaVenda:                 pct(10, 30),  // 33.3%
  identificacaoParaQualificado:  pct(18, 24),  // 75%
  qualificadoParaNegociacao:     pct(13, 18),  // 72.2%
  negociacaoParaVenda:           pct(10, 13),  // 76.9%
  taxaPerda:                     pct(4,  13),  // 30.8%
};

// Metas do escritório vs realizado
const metas = {
  metaReais:    120000,
  metaKg:       1500,
  metaVisitas:  25,
  metaLeads:    25,
  realizadoReais:   99500,
  realizadoKg:      1270,
  realizadoVisitas: 20,
  realizadoLeads:   30,
};

const faturamentoTotal = vendedores.reduce((s, v) => s + v.reais, 0); // 99500
const kgTotal = vendedores.reduce((s, v) => s + v.kg, 0);            // 1270

// ── Verificar se já existe ──────────────────────────────────────────────────
const check = await client.query(
  'SELECT id FROM relatorios WHERE mes = $1 AND ano = $2',
  [mes, ano]
);

if (check.rows.length > 0) {
  console.log(`⚠️  Já existe relatório para ${mes}/${ano}. Removendo para recriar...`);
  await client.query('DELETE FROM relatorios WHERE mes = $1 AND ano = $2', [mes, ano]);
}

// ── Inserir relatório ───────────────────────────────────────────────────────
const { rows } = await client.query(
  `INSERT INTO relatorios
     (mes, ano, faturamento_total, kg_total, vendedores, top_clientes, pipeline, conversao, metas)
   VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
   RETURNING id`,
  [
    mes, ano, faturamentoTotal, kgTotal,
    JSON.stringify(vendedores),
    JSON.stringify(topClientes),
    JSON.stringify(pipeline),
    JSON.stringify(conversao),
    JSON.stringify(metas),
  ]
);

console.log(`✅ Relatório de Junho/2026 criado com sucesso! ID: ${rows[0].id}`);
console.log(`   Faturamento: R$ ${faturamentoTotal.toLocaleString('pt-BR')}`);
console.log(`   Volume: ${kgTotal} kg`);
console.log(`   Leads novos: ${pipeline.novoLead} → Vendas: ${pipeline.vendasFechadas}`);
console.log(`   Taxa novo→venda: ${conversao.novoParaVenda}%`);

await client.end();
