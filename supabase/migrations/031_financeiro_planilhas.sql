-- ============================================================
-- Planilhas de comissão: oficial, final e por vendedor
-- ============================================================

-- 1) Colunas da planilha oficial e da planilha final (por mês)
ALTER TABLE financeiro_comissao_mes
  ADD COLUMN IF NOT EXISTS planilha_oficial_url TEXT,
  ADD COLUMN IF NOT EXISTS planilha_oficial_nome TEXT,
  ADD COLUMN IF NOT EXISTS planilha_final_url TEXT,
  ADD COLUMN IF NOT EXISTS planilha_final_nome TEXT;

-- 2) Colunas da planilha de comissão de cada vendedor (por mês)
ALTER TABLE financeiro_salarios
  ADD COLUMN IF NOT EXISTS planilha_url TEXT,
  ADD COLUMN IF NOT EXISTS planilha_nome TEXT;