-- Tabela para registrar meses financeiros publicados (fechados)
CREATE TABLE IF NOT EXISTS financeiro_meses_publicados (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  mes_chave TEXT NOT NULL UNIQUE, -- "YYYY-MM"
  mes INTEGER NOT NULL,
  ano INTEGER NOT NULL,
  total_receitas NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_despesas NUMERIC(12,2) NOT NULL DEFAULT 0,
  saldo NUMERIC(12,2) NOT NULL DEFAULT 0,
  publicado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE financeiro_meses_publicados DISABLE ROW LEVEL SECURITY;
