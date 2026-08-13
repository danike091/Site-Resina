-- Histórico de empresas progredidas do quadro de Prospecção para Leads
-- Registra cada vez que um vendedor progride uma empresa da prospecção para a
-- categoria de Leads (a empresa é removida da prospecção e vira um lead).
-- Usado pela aba "Desempenho" da Gestão para mostrar, por vendedor, quais
-- empresas ele progrediu de prospecção para leads.

CREATE TABLE IF NOT EXISTS prospeccao_progressoes (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id   text NOT NULL,
  nome_empresa text NOT NULL,
  lead_id      text REFERENCES leads(id) ON DELETE SET NULL,
  criado_em    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_prospeccao_progressoes_usuario
  ON prospeccao_progressoes (usuario_id, criado_em);

ALTER TABLE prospeccao_progressoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "prospeccao_progressoes_all_anon" ON prospeccao_progressoes;
CREATE POLICY "prospeccao_progressoes_all_anon" ON prospeccao_progressoes
  FOR ALL USING (true) WITH CHECK (true);
