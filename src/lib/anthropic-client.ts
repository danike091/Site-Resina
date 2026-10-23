// ── Cliente Anthropic (Claude) via Edge Function (proxy) ─────────────────────
// Assim como a OpenAI, a Anthropic pode bloquear chamadas diretas do navegador.
// Por isso as chamadas ao Claude passam por aqui, que vai até a Edge Function
// `anthropic-ia` (roda no servidor) e repassa a chamada.

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export interface AnthropicMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AnthropicParams {
  model?: string;
  system?: string;
  messages: AnthropicMessage[];
  max_tokens?: number;
  temperature?: number;
}

export interface AnthropicResponse {
  content: Array<{ type: string; text?: string }>;
}

/**
 * Envia um pedido ao Claude através da Edge Function `anthropic-ia`.
 * Retorna o JSON bruto da Anthropic (com `content`).
 */
export async function anthropicChat(params: AnthropicParams): Promise<AnthropicResponse> {
  const anthropicKey = import.meta.env.VITE_ANTHROPIC_API_KEY as string | undefined;

  if (!supabaseUrl) {
    throw new Error('Configuração do servidor (Lasy Cloud) não encontrada.');
  }

  let res: Response;
  try {
    res = await fetch(`${supabaseUrl}/functions/v1/anthropic-ia`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: supabaseAnonKey || '',
      },
      body: JSON.stringify({ api_key: anthropicKey, ...params }),
    });
  } catch {
    throw new Error('Não foi possível falar com o servidor da IA. Tente novamente em instantes.');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => ({} as Record<string, unknown>));
    const msg = (err && typeof err === 'object' && 'error' in err && typeof (err as { error: unknown }).error === 'string')
      ? (err as { error: string }).error
      : `CLAUDE_ERROR_${res.status}`;
    throw new Error(msg);
  }

  return res.json() as Promise<AnthropicResponse>;
}

/** Convenience: devolve só o texto concatenado da resposta. */
export async function anthropicChatText(params: AnthropicParams): Promise<string> {
  const data = await anthropicChat(params);
  return (data?.content ?? [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text ?? '')
    .join('\n');
}
