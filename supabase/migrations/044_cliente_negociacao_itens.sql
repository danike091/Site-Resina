-- Negociação com vários materiais:
--   negociacao_itens: lista de itens, cada um com material, quantidade (kg),
--   preco_passado (preço que você passou) e preco_cliente (preço que o cliente tem — opcional).
-- Mantida para compatibilidade com a coluna negociacao_material/quantidade/preco já existente.
ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_itens JSONB DEFAULT '[]'::jsonb;
