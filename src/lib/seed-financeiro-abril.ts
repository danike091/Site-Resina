// Popula o banco de dados com os dados financeiros de abril/2025
// Receita: R$ 47.358,00 | Gastos totais: R$ 49.028,00 | Resultado: -R$ 1.670,00 (Prejuízo)
// Comissão Juan: R$ 45.915,00 | Salário Miguel (fixo R$2.000 + comissão R$1.113): R$ 3.113,00

import { supabase } from '@/lib/supabase';

const SEED_FLAG = 'financeiro_abril_2025_seeded_v3';
const MES_CHAVE = '2025-04';
const JUAN_USER_ID = '1';
const MIGUEL_USER_ID = '2';

export async function seedFinanceiroAbril() {
  // Verifica flag local para não rodar múltiplas vezes na mesma sessão
  if (localStorage.getItem(SEED_FLAG)) return;

  try {
    // Verifica se já existe no banco (para evitar duplicatas em outros dispositivos)
    const { data: existente } = await supabase
      .from('financeiro_lancamentos')
      .select('id')
      .eq('id', 'manual-receita-abril-2025')
      .maybeSingle();

    if (existente) {
      localStorage.setItem(SEED_FLAG, '1');
      return;
    }

    // Insere lançamentos financeiros de abril/2025
    await supabase.from('financeiro_lancamentos').upsert([
      {
        id: 'manual-receita-abril-2025',
        tipo: 'receita',
        categoria: 'Outros',
        descricao: 'Receita total — Abril 2025',
        valor: 47358,
        data: '2025-04-30',
      },
      {
        id: `sal-${JUAN_USER_ID}-${MES_CHAVE}`,
        tipo: 'despesa',
        categoria: 'Salários',
        descricao: '[AUTO] Salário/Comissão — Juan Hurtado',
        valor: 45915,
        data: '2025-04-28',
      },
      {
        id: `sal-${MIGUEL_USER_ID}-${MES_CHAVE}`,
        tipo: 'despesa',
        categoria: 'Salários',
        descricao: '[AUTO] Salário/Comissão — Miguel Conde',
        valor: 3113,
        data: '2025-04-28',
      },
    ], { onConflict: 'id' });

    // Insere salários de abril/2025
    await supabase.from('financeiro_salarios').upsert([
      {
        user_id: JUAN_USER_ID,
        fixo: 0,
        comissao: 45915,
        mes_comissao: MES_CHAVE,
      },
      {
        user_id: MIGUEL_USER_ID,
        fixo: 2000,
        comissao: 1113,
        mes_comissao: MES_CHAVE,
      },
    ], { onConflict: 'user_id,mes_comissao' });

    // Marca como pago no banco
    await supabase.from('financeiro_pagamentos').upsert([
      { user_id: JUAN_USER_ID, mes: MES_CHAVE, pago: true },
      { user_id: MIGUEL_USER_ID, mes: MES_CHAVE, pago: true },
    ], { onConflict: 'user_id,mes' });

    localStorage.setItem(SEED_FLAG, '1');
  } catch (err) {
    console.error('Erro ao inserir seed de abril/2025:', err);
  }
}
