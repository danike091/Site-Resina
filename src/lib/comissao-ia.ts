// ── Interpretação da planilha de comissão por vendedor ───────────────────────
// O usuário anexa a planilha de comissão do mês e envia um texto indicando
// quais empresas (com os nomes que constam NA planilha) pertencem a cada
// vendedor. A IA lê a planilha, casa cada empresa com o vendedor informado
// e soma a comissão de cada um.

import * as XLSX from 'xlsx';

export interface EmpresaComissaoPlan {
  empresa: string;
  comissao: number | null; // pode não existir na planilha
}

export interface ComissaoVendedorResultado {
  nome: string;
  empresas: string[];
  comissao: number;
}

export interface ResultadoComissaoIA {
  comissaoTotal: number;
  vendedores: ComissaoVendedorResultado[];
  naoIdentificados: string[]; // empresas da planilha que não casaram com ninguém
}

/** Converte um arquivo anexo em texto tabular (CSV) para enviar à IA. */
export async function arquivoParaTexto(file: File): Promise<{ texto: string; linhas: number }> {
  const nome = file.name.toLowerCase();
  const buf = await file.arrayBuffer();

  // CSV / TSV / texto
  if (nome.endsWith('.csv') || nome.endsWith('.txt') || nome.endsWith('.tsv')) {
    const texto = new TextDecoder('utf-8').decode(buf);
    const linhas = texto.split(/\r?\n/).filter(Boolean).length;
    return { texto, linhas };
  }

  // Excel / PDF de imagem: usa SheetJS
  try {
    const wb = XLSX.read(buf, { type: 'array' });
    const partes: string[] = [];
    for (const sheet of wb.SheetNames) {
      const ws = wb.Sheets[sheet];
      const csv = XLSX.utils.sheet_to_csv(ws, { FS: '\t', RS: '\n' });
      partes.push(`=== Aba: ${sheet} ===\n${csv}`);
    }
    const texto = partes.join('\n\n');
    const linhas = texto.split(/\r?\n/).filter(Boolean).length;
    return { texto, linhas };
  } catch {
    // fallback: tenta decodificar como texto puro
    const texto = new TextDecoder('utf-8').decode(buf);
    return { texto, linhas: texto.split(/\r?\n/).filter(Boolean).length };
  }
}

const apiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;

export function iaDisponivel(): boolean {
  return Boolean(apiKey);
}

/**
 * Envia a planilha (em texto) + o mapeamento de empresas por vendedor para a
 * IA, que devolve a comissão de cada vendedor já somada.
 */
export async function interpretarComissaoPorVendedor(
  planilhaTexto: string,
  mapeamentoTexto: string,
): Promise<ResultadoComissaoIA> {
  if (!apiKey) {
    throw new Error('NO_KEY');
  }

  // Limita o tamanho do texto da planilha para não estourar o contexto.
  const MAX = 6000;
  const planilhaRecortada = planilhaTexto.length > MAX
    ? planilhaTexto.slice(0, MAX) + '\n[... planilha truncada ...]'
    : planilhaTexto;

  const prompt =
    `Você é um assistente financeiro que lê planilhas de comissão de vendas.\n` +
    `Abaixo está o conteúdo de uma planilha de comissão do mês (pode conter colunas como empresa/cliente, valor de comissão, percentual, etc.) ` +
    `e um texto onde o usuário indicou quais empresas pertencem a cada vendedor (os nomes das empresas são os que aparecem NA PLANILHA).\n\n` +
    `Sua tarefa:\n` +
    `1. Identificar, na planilha, o valor de comissão de cada empresa.\n` +
    `2. Atribuir cada empresa ao vendedor correspondente conforme o texto do usuário.\n` +
    `3. Somar a comissão total de cada vendedor.\n` +
    `4. Listar as empresas da planilha que NÃO casaram com nenhum vendedor informado.\n` +
    `Considere variações de nome (abreviações, sufixos LTDA/ME, acentos, maiúsculas, ordem de palavras). Seja preciso com os números: some exatamente os valores monetários que aparecem como comissão (se a planilha trouxer valor de venda e % de comissão, calcule valor × %). Se não houver valor de comissão explícito para uma empresa, use 0.\n\n` +
    `CONTEÚDO DA PLANILHA:\n"""${planilhaRecortada}"""\n\n` +
    `MAPEAMENTO DE EMPRESAS POR VENDEDOR (texto do usuário):\n"""${mapeamentoTexto}"""\n\n` +
    `Responda SOMENTE JSON no formato:\n` +
    `{"comissaoTotal": <número>, "vendedores": [{"nome": "<vendedor>", "empresas": ["..."], "comissao": <número>}], "naoIdentificados": ["..."]}\n` +
    `Use números decimais simples (ex: 1234.50). O "nome" do vendedor deve ser exatamente como aparece no mapeamento.`;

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
      max_tokens: 1500,
    }),
  });

  if (!res.ok) {
    throw new Error(`IA_ERROR_${res.status}`);
  }
  const data = await res.json();
  const content: string = data?.choices?.[0]?.message?.content || '{}';
  const parsed = JSON.parse(content) as ResultadoComissaoIA;

  // normalização/validação básica
  const vendedores = (parsed.vendedores || []).map(v => ({
    nome: String(v.nome ?? '').trim(),
    empresas: (v.empresas || []).map(e => String(e)),
    comissao: Number(v.comissao) || 0,
  }));
  const naoIdentificados = (parsed.naoIdentificados || []).map(s => String(s));
  const comissaoTotal = Number(parsed.comissaoTotal) || vendedores.reduce((s, v) => s + v.comissao, 0);

  return { comissaoTotal, vendedores, naoIdentificados };
}
