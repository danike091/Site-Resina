-- ============================================================
-- 035 — Vendas: empresa por qual foi vendida (Lord, Azul Pack, Pro Polímeros)
-- ============================================================
ALTER TABLE vendas
  ADD COLUMN IF NOT EXISTS empresa_vendida TEXT DEFAULT 'Lord'
    CHECK (empresa_vendida IN ('Lord', 'Azul Pack', 'Pro Polímeros'));
