// Popula o localStorage com os dados financeiros de abril/2025
// Receita: R$ 47.358,00 | Gastos totais: R$ 49.028,00 | Resultado: -R$ 1.670,00 (Prejuízo)
// Comissão Juan: R$ 45.915,00 | Salário Miguel (fixo R$2.000 + comissão R$1.113): R$ 3.113,00

const STORAGE_KEY = 'financeiro_lancamentos';
const STORAGE_SALARIOS_KEY = 'financeiro_salarios';
const SEED_FLAG = 'financeiro_abril_2025_seeded_v2';

const MES_CHAVE = '2025-04';
const JUAN_USER_ID = '1';
const MIGUEL_USER_ID = '2';

export function seedFinanceiroAbril() {
  if (localStorage.getItem(SEED_FLAG)) return;

  // Remove dados antigos de abril/2025 para evitar duplicatas
  try {
    const rawL = localStorage.getItem(STORAGE_KEY);
    const todosL: { id: string; data: string }[] = rawL ? JSON.parse(rawL) : [];
    const semAbril = todosL.filter(l => !l.data.startsWith(MES_CHAVE));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(semAbril));
  } catch { /* ignora */ }

  try {
    const rawS = localStorage.getItem(STORAGE_SALARIOS_KEY);
    const todosS: { userId: string; mesComissao: string }[] = rawS ? JSON.parse(rawS) : [];
    const semAbrilS = todosS.filter(s => s.mesComissao !== MES_CHAVE);
    localStorage.setItem(STORAGE_SALARIOS_KEY, JSON.stringify(semAbrilS));
  } catch { /* ignora */ }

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
  ];

  const idsExistentes = new Set((lancamentosExistentes as { id: string }[]).map(l => l.id));
  const paraAdicionar = novosLancamentos.filter(l => !idsExistentes.has(l.id));

  if (paraAdicionar.length > 0) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...lancamentosExistentes, ...paraAdicionar]));
  }

  // ── Salários no STORAGE_SALARIOS_KEY ────────────────────────────────────────
  const salariosExistentes: unknown[] = (() => {
    try {
      const raw = localStorage.getItem(STORAGE_SALARIOS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  })();

  const salariosParaAdicionar: { userId: string; fixo: number; comissao: number; mesComissao: string }[] = [];

  const jaTenJuan = (salariosExistentes as { userId: string; mesComissao: string }[])
    .some(s => s.userId === JUAN_USER_ID && s.mesComissao === MES_CHAVE);

  if (!jaTenJuan) {
    salariosParaAdicionar.push({
      userId: JUAN_USER_ID,
      fixo: 0,
      comissao: 45915,
      mesComissao: MES_CHAVE,
    });
  }

  const jaTenMiguel = (salariosExistentes as { userId: string; mesComissao: string }[])
    .some(s => s.userId === MIGUEL_USER_ID && s.mesComissao === MES_CHAVE);

  if (!jaTenMiguel) {
    salariosParaAdicionar.push({
      userId: MIGUEL_USER_ID,
      fixo: 2000,
      comissao: 1113,
      mesComissao: MES_CHAVE,
    });
  }

  if (salariosParaAdicionar.length > 0) {
    localStorage.setItem(STORAGE_SALARIOS_KEY, JSON.stringify([...salariosExistentes, ...salariosParaAdicionar]));
  }

  localStorage.setItem(SEED_FLAG, '1');
}
