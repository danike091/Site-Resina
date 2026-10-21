-- Guarda os itens detalhados de cada negociação resolvida (aprovada/perdida),
-- cada um com material, quantidade, preço que o vendedor passou (ofertou) e
-- preço que o cliente tinha (opcional). Assim a exportação mostra os dois preços
-- também para as negociações aprovadas (pedidos já registrados).
ALTER TABLE negociacoes_hist
  ADD COLUMN IF NOT EXISTS itens JSONB DEFAULT '[]'::jsonb;
