// ── Reconhecimento inteligente de nomes de empresa ──
// Resolve variações "bobas" entre o nome cadastrado e o nome importado:
//   "Inapel"                 casa com "Inapel Embalagens Ltda"
//   "Inapel Embalagens"      casa com "Inapel Embalagens Ltda"
//   "Inapel Embalagens Lida" casa com "Inapel Embalagens Ltda" (typo)
//
// Estratégia (sem custo de API, determinística e rápida):
//   1. Normaliza: remove acentos, pontuação, lowercase.
//   2. Descarta sufixos jurídicos (ltda, me, eireli, sa, limitada, cia, ...)
//      e conectivos irrelevantes (de, da, do, e, ...).
//   3. Compara por conjunto de tokens significativos: se todos os tokens do
//      nome menor aparecem no maior, considera a mesma empresa.
//   4. Fallback por similaridade (Levenshtein) para pequenos erros de digitação.

// Apenas sufixos jurídicos reais (não palavras descritivas como
// "comércio"/"indústria", que podem fazer parte do nome distinto).
const SUFIXOS_JURIDICOS = new Set([
  'ltda', 'limitada', 'me', 'epp', 'eireli', 'sa', 'cia', 'companhia',
]);

const CONECTIVOS = new Set([
  'de', 'da', 'do', 'das', 'dos', 'e', 'the', 'of', 'la', 'el',
]);

function base(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '') // remove acentos
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ') // remove pontuação
    .replace(/\s+/g, ' ')
    .trim();
}

// Tokens que realmente identificam a empresa (descarta sufixos/conectivos).
function tokensSignificativos(s: string): string[] {
  return base(s)
    .split(' ')
    .filter(t => t.length > 0 && !SUFIXOS_JURIDICOS.has(t) && !CONECTIVOS.has(t));
}

// Distância de Levenshtein (pequena, para strings curtas).
function levenshtein(a: string, b: string): number {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

function razaoSimilaridade(a: string, b: string): number {
  if (!a && !b) return 1;
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return 1 - levenshtein(a, b) / max;
}

/**
 * Retorna true se dois nomes de empresa devem ser considerados a mesma empresa,
 * mesmo com abreviações, sufixos jurídicos ou pequenos erros de digitação.
 */
export function empresasIguais(a: string, b: string): boolean {
  const na = base(a);
  const nb = base(b);
  if (!na || !nb) return false;
  if (na === nb) return true;

  // Forma compacta (remove todos os espaços): pega variações de junção/separação.
  //   "NekPlast" == "Nek Plast" == "Nek-Plast"  →  "nekplast" == "nekplast"
  // Exige comprimento mínimo para evitar casar palavras triviais de 1-2 letras.
  const ca = na.replace(/\s+/g, '');
  const cb = nb.replace(/\s+/g, '');
  if (ca === cb && ca.length >= 4) return true;

  // Um nome é parte (substring) do outro após normalização.
  // Ex.: "inapel" contido em "inapel embalagens ltda".
  if (na.length >= 3 && nb.length >= 3) {
    if (na.includes(nb) || nb.includes(na)) {
      // Confirma que há ao menos um token significativo em comum,
      // para evitar casar palavras puramente genéricas.
      const ta = tokensSignificativos(a);
      const tb = tokensSignificativos(b);
      const menor = ta.length <= tb.length ? ta : tb;
      const maior = ta.length <= tb.length ? tb : ta;
      if (menor.some(t => maior.includes(t))) return true;
    }
  }

  // Comparação por tokens significativos:
  // todos os tokens do nome menor precisam aparecer no maior.
  const ta = tokensSignificativos(a);
  const tb = tokensSignificativos(b);
  if (ta.length && tb.length) {
    const [menor, maior] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    // Exige ao menos um token "forte" (>= 4 chars) para evitar casar
    // nomes genéricos de 1 token curto.
    const temForte = menor.some(t => t.length >= 4);
    if (temForte && menor.every(t => maior.includes(t))) return true;
  }

  // Fallback por similaridade para erros de digitação leves
  // (ex.: "Inapel Embalagens Lida" vs "Inapel Embalagens Ltda").
  // Só aplica quando os nomes têm tamanho parecido e são longos o suficiente,
  // para evitar falsos positivos como "Empresa X" vs "Empresa Y".
  if (
    na.length >= 5 && nb.length >= 5 &&
    Math.abs(na.length - nb.length) <= 2 &&
    razaoSimilaridade(na, nb) >= 0.92
  ) {
    return true;
  }

  return false;
}

/**
 * Versão que mantém a assinatura esperada pelo código legado:
 * compara apenas por nome (mantém compatibilidade com checarDuplicidade).
 */
export function nomesIguais(a: string, b: string): boolean {
  return empresasIguais(a, b);
}
