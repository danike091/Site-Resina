-- ============================================================
-- Comissão do mês (planilha + comissão total + sobra p/ caixa)
-- ============================================================

CREATE TABLE IF NOT EXISTS financeiro_comissao_mes (
  mes_chave TEXT PRIMARY KEY,                 -- "YYYY-MM"
  comissao_total NUMERIC(14,2) NOT NULL DEFAULT 0,  -- pool de comissão do mês (da planilha)
  planilha_url TEXT,
  planilha_nome TEXT,
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE financeiro_comissao_mes DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- Storage bucket: planilhas-comissao
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'planilhas-comissao',
  'planilhas-comissao',
  true,
  10485760, -- 10 MB
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/octet-stream',
    'image/jpeg',
    'image/png',
    'image/webp'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/octet-stream',
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

DROP POLICY IF EXISTS "planilhas_comissao_select" ON storage.objects;
DROP POLICY IF EXISTS "planilhas_comissao_insert" ON storage.objects;
DROP POLICY IF EXISTS "planilhas_comissao_update" ON storage.objects;
DROP POLICY IF EXISTS "planilhas_comissao_delete" ON storage.objects;

CREATE POLICY "planilhas_comissao_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'planilhas-comissao');

CREATE POLICY "planilhas_comissao_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'planilhas-comissao');

CREATE POLICY "planilhas_comissao_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'planilhas-comissao');

CREATE POLICY "planilhas_comissao_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'planilhas-comissao');
