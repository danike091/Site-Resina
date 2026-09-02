// src/lib/matchEmpresa.ts
var SUFIXOS_JURIDICOS = /* @__PURE__ */ new Set([
  "ltda",
  "limitada",
  "me",
  "epp",
  "eireli",
  "sa",
  "cia",
  "companhia"
]);
var CONECTIVOS = /* @__PURE__ */ new Set([
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "the",
  "of",
  "la",
  "el"
]);
function base(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}
function tokensSignificativos(s) {
  return base(s).split(" ").filter((t) => t.length > 0 && !SUFIXOS_JURIDICOS.has(t) && !CONECTIVOS.has(t));
}
function levenshtein(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const prev = new Array(n + 1);
  const curr = new Array(n + 1);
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
function razaoSimilaridade(a, b) {
  if (!a && !b) return 1;
  const max = Math.max(a.length, b.length);
  if (max === 0) return 1;
  return 1 - levenshtein(a, b) / max;
}
function empresasIguais(a, b) {
  const na = base(a);
  const nb = base(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ca = na.replace(/\s+/g, "");
  const cb = nb.replace(/\s+/g, "");
  if (ca === cb && ca.length >= 4) return true;
  if (na.length >= 3 && nb.length >= 3) {
    if (na.includes(nb) || nb.includes(na)) {
      const ta2 = tokensSignificativos(a);
      const tb2 = tokensSignificativos(b);
      const menor = ta2.length <= tb2.length ? ta2 : tb2;
      const maior = ta2.length <= tb2.length ? tb2 : ta2;
      if (menor.some((t) => maior.includes(t))) return true;
    }
  }
  const ta = tokensSignificativos(a);
  const tb = tokensSignificativos(b);
  if (ta.length && tb.length) {
    const [menor, maior] = ta.length <= tb.length ? [ta, tb] : [tb, ta];
    const temForte = menor.some((t) => t.length >= 4);
    if (temForte && menor.every((t) => maior.includes(t))) return true;
  }
  if (na.length >= 5 && nb.length >= 5 && Math.abs(na.length - nb.length) <= 2 && razaoSimilaridade(na, nb) >= 0.92) {
    return true;
  }
  return false;
}

export {
  empresasIguais
};
