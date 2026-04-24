-- Tabela para registrar os resets mensais já executados
-- Garante idempotência: cada reset só roda uma vez por mês/ano
CREATE TABLE IF NOT EXISTS reset_log (
  id         TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  mes        INTEGER NOT NULL,
  ano        INTEGER NOT NULL,
  executado_em TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (mes, ano)
);
