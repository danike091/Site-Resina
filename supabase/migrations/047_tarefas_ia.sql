-- ============================================================
-- Quadro de Tarefas da IA — lê o CRM e gera tarefas para a pessoa
-- (cotação em aberto, lembrete de visita com cálculo de saída de
--  Alphaville, análise de crédito pendente, reativação de contato,
--  leads parados no pipeline, etc.) + tarefas manuais.
-- ============================================================

CREATE TABLE IF NOT EXISTS tarefas_ia (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  chave             TEXT,                       -- chave de dedup para tarefas da IA (tipo:refId)
  titulo            TEXT NOT NULL,
  descricao         TEXT,
  tipo              TEXT NOT NULL DEFAULT 'outro'
                      CHECK (tipo IN (
                        'cotacao','visita','credito','reativacao','pipeline','manual','outro'
                      )),
  prioridade        TEXT NOT NULL DEFAULT 'media'
                      CHECK (prioridade IN ('alta','media','baixa')),
  status            TEXT NOT NULL DEFAULT 'a_fazer'
                      CHECK (status IN ('a_fazer','em_andamento','concluido')),
  origem            TEXT NOT NULL DEFAULT 'ia'
                      CHECK (origem IN ('ia','manual')),
  cliente_id        TEXT,
  visita_id         TEXT,
  empresa           TEXT,
  responsavel_id    TEXT,
  data_referencia   TEXT,                       -- YYYY-MM-DD
  horario           TEXT,                       -- HH:MM
  cidade            TEXT,
  tempo_viagem_min  INTEGER,                    -- estimativa IA (minutos) de Alphaville até o local
  horario_saida     TEXT,                       -- horário sugerido de saída de Alphaville (HH:MM)
  criado_em         TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em     TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE tarefas_ia DISABLE ROW LEVEL SECURITY;

-- Garante unicidade das tarefas geradas pela IA (mesma chave). Índice completo
-- (não parcial) para poder ser usado como árbitro em ON CONFLICT (chave) e em
-- upserts do supabase-js. NULLs continuam permitidos (distintos entre si).
DROP INDEX IF EXISTS tarefas_ia_chave_unica;
CREATE UNIQUE INDEX IF NOT EXISTS tarefas_ia_chave_unica
  ON tarefas_ia (chave);

-- Trigger: atualiza atualizado_em
CREATE OR REPLACE FUNCTION update_tarefas_ia_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_tarefas_ia_atualizado ON tarefas_ia;
CREATE TRIGGER trg_tarefas_ia_atualizado
  BEFORE UPDATE ON tarefas_ia
  FOR EACH ROW EXECUTE FUNCTION update_tarefas_ia_em();