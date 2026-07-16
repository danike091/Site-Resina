-- Adiciona campo de rendimento (quanto o vendedor gerou de receita) na remuneração
ALTER TABLE financeiro_salarios
  ADD COLUMN IF NOT EXISTS rendimento NUMERIC(12,2) NOT NULL DEFAULT 0;
