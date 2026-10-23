// ── Quadro de Tarefas da IA ─────────────────────────────────────────────────
// A IA lê o CRM inteiro (leads, clientes, vendas, visitas, negociações e
// análises de crédito) e devolve tarefas acionáveis para a pessoa:
//   • cotação em aberto por resolver;
//   • lembrete de visita, calculando o tempo de viagem de Alphaville/SP até
//     o local e o horário em que precisamos sair para chegar no horário certo;
//   • clientes sem análise de crédito feita (adiantar o processo);
//   • clientes parados há muito tempo sem negociação (reativar contato);
//   • leads parados no pipeline; e o mais que a IA achar relevante.
// O resultado é salvo na tabela `tarefas_ia` e aparece num quadro Kanban.
//
// Há dois motores de IA disponíveis: OpenAI (GPT) e Anthropic (Claude).
// O usuário escolhe qual usar no quadro de tarefas.

import { AppData } from '@/types';

export type TipoTarefa =
  | 'cotacao' | 'visita' | 'credito' | 'reativacao' | 'pipeline' | 'manual' | 'outro';
export type PrioridadeTarefa = 'alta' | 'media' | 'baixa';
export type StatusTarefa = 'a_fazer' | 'em_andamento' | 'concluido';

export type TipoIA = 'openai' | 'claude';

export interface StatusIA {
  id: TipoIA;
  nome: string;
  disponivel: boolean;
}

export interface TarefaIA {
  id?: string;
  chave?: string | null;        // dedup para tarefas da IA (tipo:refId)
  titulo: string;
  descricao: string;
  tipo: TipoTarefa;
  prioridade: PrioridadeTarefa;
  status: StatusTarefa;
  origem: 'ia' | 'manual';
  clienteId?: string | null;
  visitaId?: string | null;
  empresa?: string | null;
  responsavelId?: string | null;
  dataReferencia?: string | null;   // YYYY-MM-DD
  horario?: string | null;          // HH:MM
  cidade?: string | null;
  tempoViagemMin?: number | null;   // minutos estimados de Alphaville ao local
  horarioSaida?: string | null;     // horário sugerido de saída de Alphaville
  criadoEm?: string;
  atualizadoEm?: string;
}

const openaiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;
const anthropicKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

const IAS: StatusIA[] = [
  { id: 'openai', nome: 'OpenAI (GPT)', disponivel: Boolean(openaiKey) },
  { id: 'claude', nome: 'Anthropic (Claude)', disponivel: Boolean(anthropicKey) },
];

export function statusIAs(): StatusIA[] {
  return IAS;
}

/** Compat: pelo menos uma IA configurada. */
export function iaDisponivel(): boolean {
  return IAS.some(i => i.disponivel);
}

/** IA padrão: a primeira disponível, preferindo OpenAI. */
export function iaPadrao(): TipoIA | null {
  if (openaiKey) return 'openai';
  if (anthropicKey) return 'claude';
  return null;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function dataParaDate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const iso = s.includes('T') ? s : s + 'T12:00:00';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? null : d;
}

function diasDesde(s: string | null | undefined): number | null {
  const d = dataParaDate(s);
  if (!d) return null;
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

function addDiasISO(iso: string, dias: number): string {
  const d = new Date(iso);
  d.setDate(d.getDate() + dias);
  return d.toISOString().split('T')[0];
}

// Monta um snapshot compacto do CRM para enviar à IA. Inclui só o que importa
// para gerar tarefas, evitando estourar o contexto.
function montarSnapshot(data: AppData) {
  const hoje = new Date();
  const hojeISO = hoje.toISOString().split('T')[0];
  const limiteFuturo = addDiasISO(hojeISO, 45); // visitas dos próximos 45 dias

  const userName = (id: string | null | undefined) =>
    id ? (data.users.find(u => u.id === id)?.name ?? id) : null;

  // 1) Cotações/negociações em aberto (clientes com negociacao_aberta)
  const cotacoesAbertas = data.clientes
    .filter(c => c.negociacaoAberta)
    .map(c => ({
      empresa: c.empresa,
      cidade: c.cidade,
      vendedor: userName(c.responsavelId),
      material: c.negociacaoMaterial || (c.negociacaoItens?.[0]?.material ?? ''),
      itens: c.negociacaoItens?.map(i => ({ material: i.material, qtd: i.quantidade, preco: i.precoPassado })) ?? [],
      motivoPerda: c.negociacaoMotivoPerda || '',
      ultimoContato: c.ultimoContato,
    }));

  // 2) Visitas futuras (próximos 45 dias, ainda não realizadas)
  const visitasFuturas = data.visitas
    .filter(v => {
      const d = dataParaDate(v.data);
      if (!d) return false;
      const iso = v.data.includes('T') ? v.data : v.data;
      return !v.realizada && iso >= hojeISO && iso <= limiteFuturo;
    })
    .map(v => ({
      empresa: v.empresa,
      cidade: v.cidade,
      endereco: v.endereco,
      data: v.data,
      horario: v.horario,
      vendedor: userName(v.responsavelId),
    }));

  // 3) Clientes/leads sem análise de crédito concluída (pendentes)
  const creditoPendente = [
    ...data.clientes
      .filter(c => c.analiseCredito && c.analiseCredito !== 'sim' && c.analiseCredito !== 'reprovada')
      .map(c => ({ origem: 'cliente', empresa: c.empresa, status: c.analiseCredito, vendedor: userName(c.responsavelId) })),
    ...data.leads
      .filter(l => l.analiseCredito && l.analiseCredito !== 'sim' && l.analiseCredito !== 'reprovada')
      .map(l => ({ origem: 'lead', empresa: l.empresa, status: l.analiseCredito, vendedor: userName(l.responsavelId) })),
  ];

  // 4) Clientes parados há muito tempo sem contato (reativar)
  const clientesParados = data.clientes
    .map(c => ({
      empresa: c.empresa,
      vendedor: userName(c.responsavelId),
      status: c.status,
      ultimoContato: c.ultimoContato,
      diasSemContato: diasDesde(c.ultimoContato),
    }))
    .filter(c => (c.diasSemContato ?? 999) >= 30);

  // 5) Leads parados no pipeline (sem atualização há um tempo)
  const leadsParados = data.leads
    .filter(l => l.status !== 'informacoes_registradas')
    .map(l => ({
      empresa: l.empresa,
      status: l.status,
      vendedor: userName(l.responsavelId),
      diasParado: diasDesde(l.atualizadoEm || l.ultimoContato || l.criadoEm),
      tentativasContato: l.tentativasContato,
    }))
    .filter(l => (l.diasParado ?? 999) >= 7);

  // 6) Equipe (para a IA endereçar tarefas às pessoas certas)
  const equipe = data.users
    .filter(u => u.role === 'vendedor' || u.role === 'gestor' || u.role === 'representante_externo')
    .map(u => ({ id: u.id, nome: u.name, cargo: u.role }));

  return {
    referencia: hojeISO,
    cidade_base: 'Alphaville, São Paulo - SP',
    equipe,
    cotacoesAbertas,
    visitasFuturas,
    creditoPendente,
    clientesParados,
    leadsParados,
  };
}

// ── Prompt comum a ambas as IAs ──────────────────────────────────────────────

function montarPrompt(snapshot: ReturnType<typeof montarSnapshot>): string {
  return (
    `Você é um assistente comercial de uma distribuidora de resinas (escritório em Alphaville, São Paulo - SP).\n` +
    `Abaixo está um snapshot do CRM. Gere uma lista de tarefas acionáveis para a equipe de vendas,\n` +
    `priorizando o que precisa ser feito AGORA.\n\n` +
    `TIPOS DE TAREFA que você deve considerar (não precisa se limitar a eles — gere o que achar relevante):\n` +
    `1. "cotacao"  — Resolver cotação/negociação em aberto de um cliente. Inclua empresa, material e o que falta.\n` +
    `2. "visita"   — Lembrete de visita marcada. Para CADA visita, estime o tempo de viagem DE CARRO saindo de\n` +
    `   Alphaville (São Paulo - SP) até a cidade/endereço da visita (em minutos) e calcule o horário de saída\n` +
    `   sugerido = horário da visita menos o tempo de viagem menos 20 minutos de margem. Devolva em "tempo_viagem_min"\n` +
    `   (número) e "horario_saida" (formato HH:MM). Use a cidade informada para estimar a distância.\n` +
    `3. "credito"  — Cliente/lead sem análise de crédito concluída. Proponha adiantar a análise.\n` +
    `4. "reativacao" — Cliente parado há muito tempo sem contato. Proponha retomar o relacionamento.\n` +
    `5. "pipeline" — Lead parado no funil há muitos dias. Proponha a próxima ação.\n` +
    `6. "outro"    — Qualquer outra tarefa relevante que encontrar no CRM.\n\n` +
    `Para cada tarefa, defina "prioridade" (alta/media/baixa) considerando valor, urgência e prazo.\n` +
    `O campo "responsavel_id" deve ser o id da pessoa da "equipe" mais apropriada (use o id exato). Se não souber, use null.\n` +
    `O campo "chave" deve ser "tipo:empresa" (ex: "cotacao:Empresa X" ou "visita:Empresa Y") para evitar duplicatas.\n\n` +
    `SNAPSHOT DO CRM (JSON):\n"""${JSON.stringify(snapshot)}"""\n\n` +
    `Gere no máximo 25 tarefas, das mais urgentes às menos. Descrições em português, diretas e curtas.`
  );
}

// ── Normalização do resultado (comum a ambas as IAs) ─────────────────────────

type TarefaIAInput = {
  titulo?: string; descricao?: string; tipo?: string; prioridade?: string;
  chave?: string; empresa?: string; responsavel_id?: string;
  data_referencia?: string; horario?: string; cidade?: string;
  tempo_viagem_min?: number | null; horario_saida?: string;
};

function normalizarTipo(t: string | undefined): TipoTarefa {
  const v = String(t ?? '').toLowerCase();
  if (v === 'cotacao' || v === 'visita' || v === 'credito' || v === 'reativacao' || v === 'pipeline' || v === 'manual') {
    return v as TipoTarefa;
  }
  return 'outro';
}
function normalizarPrioridade(p: string | undefined): PrioridadeTarefa {
  const v = String(p ?? '').toLowerCase();
  if (v === 'alta' || v === 'baixa') return v;
  return 'media';
}

export function normalizarStatus(s: string | undefined | null): StatusTarefa {
  const v = String(s ?? '').toLowerCase();
  if (v === 'em_andamento') return 'em_andamento';
  if (v === 'concluido') return 'concluido';
  return 'a_fazer';
}

function extrairJSON(texto: string): unknown {
  const limpo = String(texto ?? '').trim();
  if (!limpo) return { tarefas: [] };
  // Tenta direto primeiro
  try { return JSON.parse(limpo); } catch { /* continua */ }
  // Senão, pega do primeiro '{' ao último '}' (o modelo pode ter colocado texto em volta)
  const ini = limpo.indexOf('{');
  const fim = limpo.lastIndexOf('}');
  if (ini >= 0 && fim > ini) {
    try { return JSON.parse(limpo.slice(ini, fim + 1)); } catch { /* continua */ }
  }
  return { tarefas: [] };
}

function parseTarefas(conteudo: unknown): TarefaIA[] {
  const parsed = (extrairJSON(conteudo as string) ?? { tarefas: [] }) as { tarefas?: TarefaIAInput[] };
  return ((parsed.tarefas || []) as TarefaIAInput[])
    .map(t => ({
      titulo: String(t.titulo ?? '').trim().slice(0, 200),
      descricao: String(t.descricao ?? '').trim(),
      tipo: normalizarTipo(t.tipo),
      prioridade: normalizarPrioridade(t.prioridade),
      chave: t.chave ? String(t.chave).trim() : null,
      origem: 'ia' as const,
      status: 'a_fazer' as const,
      empresa: t.empresa ? String(t.empresa) : null,
      responsavelId: t.responsavel_id ? String(t.responsavel_id) : null,
      dataReferencia: t.data_referencia ? String(t.data_referencia) : null,
      horario: t.horario ? String(t.horario) : null,
      cidade: t.cidade ? String(t.cidade) : null,
      tempoViagemMin: t.tempo_viagem_min != null ? Number(t.tempo_viagem_min) || null : null,
      horarioSaida: t.horario_saida ? String(t.horario_saida) : null,
    }))
    .filter(t => t.titulo); // descarta tarefas sem título
}

// ── Dispatcher: escolhe a IA ────────────────────────────────────────────────

/** Gera tarefas usando a IA escolhida ('openai' ou 'claude'). */
export async function gerarTarefas(ia: TipoIA, data: AppData): Promise<TarefaIA[]> {
  if (ia === 'claude') return gerarTarefasClaude(data);
  return gerarTarefasIA(data); // OpenAI
}

// ── OpenAI (GPT) ────────────────────────────────────────────────────────────

/**
 * Chama a OpenAI para ler o snapshot do CRM e devolver tarefas acionáveis.
 * Para visitas, a IA estima o tempo de viagem de carro saindo de Alphaville/SP
 * até a cidade da visita e calcula o horário de saída sugerido.
 */
export async function gerarTarefasIA(data: AppData): Promise<TarefaIA[]> {
  if (!openaiKey) throw new Error('NO_KEY');

  const snapshot = montarSnapshot(data);
  const prompt =
    montarPrompt(snapshot) + '\n\n' +
    `Responda SOMENTE JSON neste formato:\n` +
    `{"tarefas":[{"titulo":"...","descricao":"...","tipo":"cotacao|visita|credito|reativacao|pipeline|outro",` +
    `"prioridade":"alta|media|baixa","chave":"...","empresa":"...","responsavel_id":"...|null",` +
    `"data_referencia":"YYYY-MM-DD|null","horario":"HH:MM|null","cidade":"...|null",` +
    `"tempo_viagem_min":<número ou null>,"horario_saida":"HH:MM|null"}]}`;

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2500,
    }),
  });

  if (!res.ok) throw new Error(`IA_ERROR_${res.status}`);

  const json = await res.json();
  const content: string = json?.choices?.[0]?.message?.content || '{"tarefas":[]}';
  return parseTarefas(content);
}

// ── Anthropic (Claude) ───────────────────────────────────────────────────────

/**
 * Chama o Claude (Anthropic) para ler o snapshot do CRM e devolver tarefas
 * acionáveis. Mesma lógica da OpenAI, mas com o motor da Anthropic.
 */
export async function gerarTarefasClaude(data: AppData): Promise<TarefaIA[]> {
  if (!anthropicKey) throw new Error('NO_KEY');

  const snapshot = montarSnapshot(data);
  const prompt =
    montarPrompt(snapshot) + '\n\n' +
    `Responda SOMENTE com um objeto JSON válido (sem texto antes nem depois) neste formato:\n` +
    `{"tarefas":[{"titulo":"...","descricao":"...","tipo":"cotacao|visita|credito|reativacao|pipeline|outro",` +
    `"prioridade":"alta|media|baixa","chave":"...","empresa":"...","responsavel_id":"...|null",` +
    `"data_referencia":"YYYY-MM-DD|null","horario":"HH:MM|null","cidade":"...|null",` +
    `"tempo_viagem_min":<número ou null>,"horario_saida":"HH:MM|null"}]}`;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': anthropicKey,
      'anthropic-version': '2023-06-01',
      // Necessário para chamadas diretas do navegador (CORS).
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-5',
      max_tokens: 3000,
      system: 'Você é um assistente comercial que responde SOMENTE em JSON válido, sem texto adicional.',
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!res.ok) {
    // Tenta ler a mensagem de erro para diagnóstico (mas sem expor detalhes)
    throw new Error(`CLAUDE_ERROR_${res.status}`);
  }

  const json = await res.json();
  const blocos: Array<{ type: string; text?: string }> = json?.content ?? [];
  const content: string = blocos
    .filter(b => b.type === 'text')
    .map(b => b.text ?? '')
    .join('\n');

  return parseTarefas(content || '{"tarefas":[]}');
}