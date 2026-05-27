-- Histórico de movimentações do pipeline de leads
-- Registra cada vez que um lead muda de coluna (status)

CREATE TABLE IF NOT EXISTS lead_history (
  id          TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  lead_id     TEXT NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  status_de   TEXT,          -- status anterior (NULL = criação do lead)
  status_para TEXT NOT NULL, -- novo status
  vendedor    TEXT,          -- responsável pelo lead no momento
  empresa     TEXT,          -- nome da empresa (desnormalizado para relatórios históricos)
  registrado_em TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lead_history_lead_id ON lead_history(lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_history_registrado_em ON lead_history(registrado_em);
CREATE INDEX IF NOT EXISTS idx_lead_history_status_para ON lead_history(status_para);
