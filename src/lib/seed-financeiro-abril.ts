// Popula o localStorage com os dados financeiros de abril/2025
// Receita: R$ 47.358,00 | Gasto (Salário Miguel): R$ 3.113,00 | Lucro: R$ 44.245,00

const STORAGE_KEY = 'financeiro_lancamentos';
const STORAGE_SALARIOS_KEY = 'financeiro_salarios';
const SEED_FLAG = 'financeiro_abril_2025_seeded';

const MES_CHAVE = '2025-04';
const MIGUEL_USER_ID = '2';

export function seedFinanceiroAbril() {
  if (localStorage.getItem(SEED_FLAG)) return;

  // ── Lançamentos financeiros ──────────────────────────────────────────────────
  const lancamentosExistentes: unknown[] = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  })();

  const novosLancamentos = [
    {
      id: 'manual-receita-abril-2025',
      tipo: 'receita',
      categoria: 'Outros',
      descricao: 'Receita total — Abril 2025',
      valor: 47358,
      data: '2025-04-30',
    },
    {
      id: `sal-${MIGUEL_USER_ID}-${MES_CHAVE}`,
      tipo: 'despesa',
      categoria: 'Salários',
      descricao: '[AUTO] Salário/Comissão — Miguel Conde',
      valor: 3113,
      data: '2025-04-28',
    },
  ];

  const idsExistentes = new Set((lancamentosExistentes as { id: string }[]).map(l => l.id));
  const paraAdicionar = novosLancamentos.filter(l => !idsExistentes.has(l.id));

  if (paraAdicionar.length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...lancamentosExistentes, ...paraAdicionar]));
  }

  // ── Salário do Miguel no STORAGE_SALARIOS_KEY ────────────────────────────────
  const salariosExistentes: unknown[] = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_SALARIOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  })();

  const jaTem = (salariosExistentes as { userId: string; mesComissao: string }[])
    .some(s => s.userId === MIGUEL_USER_ID && s.mesComissao === MES_CHAVE);

  if (!jaTem) {
    const novoSalario = {
      userId: MIGUEL_USER_ID,
      fixo: 3113,
      comissao: 0,
      mesComissao: MES_CHAVE,
    };
    localStorage.setItem(STORAGE_SALARIOS_KEY, JSON.stringify([...salariosExistentes, novoSalario]));
  }

  localStorage.setItem(SEED_FLAG, '1');
}
