-- Negociação aberta dentro da ficha do cliente:
--   negociacao_aberta:        true quando há uma negociação em andamento (card laranja)
--   negociacao_material:      material que está sendo negociado
--   negociacao_quantidade:    quantidade (kg) negociada
--   negociacao_preco:         preço (R$/kg) repassado
--   negociacao_motivo_perda:  motivo registrado quando a negociação foi perdida (histórico)

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_aberta BOOLEAN DEFAULT FALSE;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_material TEXT;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_quantidade NUMERIC DEFAULT 0;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_preco NUMERIC DEFAULT 0;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS negociacao_motivo_perda TEXT;