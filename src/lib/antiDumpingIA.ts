// ── Sistema Anti-Dumping com IA ──────────────────────────────────────────────
// Identifica se a empresa que o usuário está registrando já existe no sistema,
// MESMO que o nome tenha sido digitado de forma diferente (abreviações, sufixos
// jurídicos, ordem trocada de palavras, erros de digitação, nome parcial...).
//
// Estratégia em camadas (rápida + inteligente):
//   1. Passada determinística instantânea (empresasIguais) — captura a maioria.
//   2. Pré-filtro por token/substring para montar uma "lista de suspeitos".
//   3. IA (OpenAI) decide sobre os suspeitos quando a regra simples não pega —
//      só bloqueia com confiança alta, para evitar falsos positivos.

import { empresasIguais } from '@/lib/matchEmpresa';

export type OrigemEmpresa = 'lead' | 'cliente' | 'prospecção';

export interface EmpresaRegistrada {
  id: string;
  origem: OrigemEmpresa;
  nome: string;
  cnpj?: string;
  registradoPorId: string;
  criadoEm: string; // ISO
}

// Extrai apenas os dígitos do CNPJ (ignora pontos, barras, traços e espaços).
export function apenasDigitosCnpj(cnpj: string): string {
  return (cnpj || '').replace(/\D/g, '');
}

// Considera válido para comparação CNPJs com 14 dígitos.
export function cnpjValido(cnpj: string): boolean {
  return apenasDigitosCnpj(cnpj).length === 14;
}

export type StatusDumping = 'idle' | 'checking' | 'bloqueado' | 'livre';

export interface ResultadoDumping {
  duplicado: boolean;
  empresa?: EmpresaRegistrada;
  metodo: 'ia' | 'deterministico' | 'nenhum';
}

function base(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const SUFIXOS = new Set([
  'ltda', 'limitada', 'me', 'epp', 'eireli', 'sa', 'cia', 'companhia',
  'comercio', 'industria', 'industrial',
]);
const CONECTIVOS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'the', 'of', 'la', 'el']);

// Tokens "fortes" = palavras distintivas da empresa (descarta sufixos/conectivos).
function tokensFortes(s: string): string[] {
  return base(s)
    .split(' ')
    .filter(t => t.length >= 3 && !SUFIXOS.has(t) && !CONECTIVOS.has(t));
}

// Pré-filtro: candidatos que compartilham ao menos um token forte ou substring
// com o nome digitado. Maximiza recall (a IA cuida da precisão).
function shortlist(nome: string, candidatos: EmpresaRegistrada[]): EmpresaRegistrada[] {
  const nb = base(nome);
  const cn = nb.replace(/\s+/g, ''); // forma compacta (sem espaços)
  const ts = tokensFortes(nome);
  const out: EmpresaRegistrada[] = [];
  for (const c of candidatos) {
    const cb = base(c.nome);
    const cc = cb.replace(/\s+/g, '');
    let hit = false;
    // Igualdade/substring na forma normalizada (com espaços).
    if (nb && cb && nb.length >= 3 && cb.length >= 3 && (nb.includes(cb) || cb.includes(nb))) hit = true;
    // Igualdade/substring na forma compacta: pega "NekPlast" vs "Nek Plast".
    if (!hit && cn && cc && cn.length >= 4 && cc.length >= 4 && (cn.includes(cc) || cc.includes(cn))) hit = true;
    // Compartilha ao menos um token forte.
    if (!hit && ts.length) {
      const ct = tokensFortes(c.nome);
      hit = ts.some(t => ct.includes(t));
    }
    if (hit) {
      out.push(c);
      if (out.length >= 40) break;
    }
  }
  return out;
}

/**
 * Verifica se `nomeDigitado`/`cnpjDigitado` é duplicata de alguma empresa em `candidatos`.
 *
 * Prioridade de comparação:
 *   1. CNPJ — quando o usuário digitou um CNPJ válido (14 dígitos), a comparação é
 *      EXATA por dígitos. Isso é o método mais confiável e elimina os falsos
 *      positivos causados por nomes parecidos.
 *   2. Nome — quando não há CNPJ, mantém o fluxo anterior (determinístico + IA).
 *
 * Retorna a empresa encontrada (com quem registrou e quando) ou null.
 */
export async function verificarDuplicidadeIA(
  nomeDigitado: string,
  candidatos: EmpresaRegistrada[],
  cnpjDigitado?: string,
): Promise<ResultadoDumping> {
  // 0) Verificação por CNPJ (prioritária e determinística).
  const cnpjDigitos = apenasDigitosCnpj(cnpjDigitado || '');
  if (cnpjValido(cnpjDigitos)) {
    const porCnpj = candidatos.find(c => apenasDigitosCnpj(c.cnpj || '') === cnpjDigitos);
    if (porCnpj) return { duplicado: true, empresa: porCnpj, metodo: 'deterministico' };
    // CNPJ digitado e válido mas não encontrado entre os candidatos:
    // é uma empresa nova com certeza — não há motivo para chamar a IA.
    return { duplicado: false, metodo: 'deterministico' };
  }

  const nome = (nomeDigitado || '').trim();
  if (nome.length < 3) return { duplicado: false, metodo: 'nenhum' };

  // 1) Passada determinística instantânea (por nome).
  const direto = candidatos.find(c => c.nome && empresasIguais(c.nome, nome));
  if (direto) return { duplicado: true, empresa: direto, metodo: 'deterministico' };

  // 2) Pré-filtro para a IA (economiza tokens e custo).
  const suspeitos = shortlist(nome, candidatos);
  if (suspeitos.length === 0) return { duplicado: false, metodo: 'nenhum' };

  // 3) IA: inteligente para variações que a regra simples não captura.
  const apiKey = import.meta.env.VITE_OPENAI_API_KEY;
  if (!apiKey) {
    // Sem chave configurada: confia apenas na passada determinística (já rodou).
    return { duplicado: false, metodo: 'nenhum' };
  }

  const lista = suspeitos.map((c, i) => `${i + 1}. "${c.nome}"`).join('\n');
  const prompt =
    `Você é um especialista em identificar nomes de empresa que se referem à MESMA empresa, ` +
    `mesmo quando escritos de formas diferentes (abreviações, sufixos jurídicos como LTDA/ME/S/A/EIRELI, ` +
    `ordem trocada de palavras, erros de digitação, nome parcial, ou acréscimo do ramo de atividade ` +
    `como "embalagens", "plásticos", "comércio", "indústria").\n\n` +
    `Nome digitado agora: "${nome}"\n\n` +
    `Empresas já registradas:\n${lista}\n\n` +
    `Decida se o nome digitado é a MESMA empresa que alguma da lista. ` +
    `Seja CONSERVADOR: só considere duplicado quando houver evidência clara de que é a mesma empresa ` +
    `(mesma marca/nome distintivo principal). Em caso de dúvida, NÃO considere duplicado.\n\n` +
    `Responda SOMENTE JSON no formato: ` +
    `{"duplicado": true|false, "indice": <número do item da lista ou null>, "confianca": "alta"|"media"|"baixa"}`;

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        temperature: 0,
        response_format: { type: 'json_object' },
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 200,
      }),
    });
    if (!res.ok) return { duplicado: false, metodo: 'ia' };
    const data = await res.json();
    const content: string = data?.choices?.[0]?.message?.content || '{}';
    const parsed = JSON.parse(content);
    if (
      parsed?.duplicado === true &&
      parsed?.confianca === 'alta' &&
      typeof parsed?.indice === 'number'
    ) {
      const idx = parsed.indice - 1;
      const empresa = suspeitos[idx];
      if (empresa) return { duplicado: true, empresa, metodo: 'ia' };
    }
    return { duplicado: false, metodo: 'ia' };
  } catch {
    return { duplicado: false, metodo: 'ia' };
  }
}

/** Formata a data de registro em pt-BR ("18/08/2026 às 14:30"). */
export function formatarDataRegistro(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' às ' +
      d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
  } catch {
    return '';
  }
}
