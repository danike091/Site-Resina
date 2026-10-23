// ── Cliente OpenAI via Edge Function (proxy) ─────────────────────────────────
// A OpenAI bloqueia chamadas diretas feitas do navegador (CORS), o que gera
// "Failed to fetch". Por isso TODAS as chamadas à OpenAI passam por esta função,
// que vai até a Edge Function `openai-ia` (roda no servidor) e repassa a chamada.
// A chave da OpenAI é enviada no corpo do pedido (a Edge Function também tenta
// ler a chave do ambiente do servidor, se houver).

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAIChatParams {
  model?: string;
  messages: OpenAIMessage[];
  temperature?: number;
  max_tokens?: number;
  response_format?: { type: 'json_object' | 'text' };
}

export interface OpenAIChatResponse {
  choices: Array<{ message: { content: string } }>;
  error?: { message: string };
}

/**
 * Envia um pedido de chat para a OpenAI através da Edge Function `openai-ia`.
 * Retorna o JSON bruto da OpenAI (com `choices`).
 */
export async function openaiChat(params: OpenAIChatParams): Promise<OpenAIChatResponse> {
  const openaiKey = import.meta.env.VITE_OPENAI_API_KEY as string | undefined;

  if (!supabaseUrl) {
    throw new Error('Configuração do servidor (Lasy Cloud) não encontrada.');
  }

  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/openai-ia`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey || '',
      },
      body: JSON.stringify({ api_key: openaiKey, ...params }),
    });
  } catch {
    throw new Error('Não foi possível falar com o servidor da IA. Tente novamente em instantes.');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({} as Record<string, unknown>));
    const msg = (err && typeof err === 'object' && 'error' in err && typeof (err as { error: unknown }).error === 'string')
      ? (err as { error: string }).error
      : `IA_ERROR_${res.status}`;
    throw new Error(msg);
  }

  return res.json() as Promise<OpenAIChatResponse>;
}

/** Convenience: devolve só o texto da resposta. */
export async function openaiChatText(params: OpenAIChatParams): Promise<string> {
  const data = await openaiChat(params);
  return data?.choices?.[0]?.message?.content ?? '';
}
