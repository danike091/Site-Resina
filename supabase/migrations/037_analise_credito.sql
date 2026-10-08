-- ============================================================
-- Análise de Crédito — solicitada pelo Representante Externo
-- ============================================================

CREATE TABLE IF NOT EXISTS analises_credito (
  id                    TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  lead_id               TEXT REFERENCES leads(id) ON DELETE SET NULL,
  empresa_nome          TEXT NOT NULL,
  representante_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  representante_nome    TEXT,
  status                TEXT NOT NULL DEFAULT 'pendente'
                          CHECK (status IN (
                            'pendente','em_analise','aprovada','reprovada','informacoes_solicitadas'
                          )),
  -- Respostas do formulário
  visitou_cliente       BOOLEAN,
  relato_visita         TEXT,
  tipo_instalacao       TEXT,   -- 'propria' | 'alugada'
  conheceu_por          TEXT,
  cliente_procurou      BOOLEAN,
  limite_desejado       NUMERIC DEFAULT 0,
  condicao_pagamento    TEXT,
  pedido_provisionado   BOOLEAN,
  empresas_fornecedoras TEXT,
  arquivos              JSONB DEFAULT '[]',  -- [{ tipo, nome, url }]
  -- Resposta do gestor
  gestor_id             TEXT,
  gestor_nome           TEXT,
  observacao_gestor     TEXT,
  limite_aprovado       NUMERIC,
  condicao_aprovada     TEXT,
  criado_em             TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em         TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE analises_credito DISABLE ROW LEVEL SECURITY;

-- Trigger: atualiza atualizado_em
CREATE OR REPLACE FUNCTION update_analise_credito_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_analises_credito_atualizado ON analises_credito;
CREATE TRIGGER trg_analises_credito_atualizado
  BEFORE UPDATE ON analises_credito
  FOR EACH ROW EXECUTE FUNCTION update_analise_credito_em();

-- ============================================================
-- Storage bucket: analise-credito (DRE, Balanço, Faturamento, etc.)
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'analise-credito',
  'analise-credito',
  true,
  15728640, -- 15 MB
  ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif',
        'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 15728640,
  allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif',
        'application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'text/csv','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

DROP POLICY IF EXISTS "analise_credito_select" ON storage.objects;
DROP POLICY IF EXISTS "analise_credito_insert" ON storage.objects;
DROP POLICY IF EXISTS "analise_credito_update" ON storage.objects;
DROP POLICY IF EXISTS "analise_credito_delete" ON storage.objects;

CREATE POLICY "analise_credito_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'analise-credito');

CREATE POLICY "analise_credito_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'analise-credito');

CREATE POLICY "analise_credito_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'analise-credito');

CREATE POLICY "analise_credito_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'analise-credito');