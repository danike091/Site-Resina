-- ============================================================
-- Anexos dos relatórios gerais do escritório (arquivo por mês)
-- ============================================================

-- Colunas para guardar o arquivo anexado a cada relatório mensal
ALTER TABLE relatorios
  ADD COLUMN IF NOT EXISTS anexo_url TEXT,
  ADD COLUMN IF NOT EXISTS anexo_nome TEXT;

-- ============================================================
-- Storage bucket: relatorios-anexos
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'relatorios-anexos',
  'relatorios-anexos',
  true,
  10485760, -- 10 MB
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'text/csv',
    'application/octet-stream',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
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
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/webp'
  ];

DROP POLICY IF EXISTS "relatorios_anexos_select" ON storage.objects;
DROP POLICY IF EXISTS "relatorios_anexos_insert" ON storage.objects;
DROP POLICY IF EXISTS "relatorios_anexos_update" ON storage.objects;
DROP POLICY IF EXISTS "relatorios_anexos_delete" ON storage.objects;

CREATE POLICY "relatorios_anexos_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'relatorios-anexos');

CREATE POLICY "relatorios_anexos_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'relatorios-anexos');

CREATE POLICY "relatorios_anexos_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'relatorios-anexos');

CREATE POLICY "relatorios_anexos_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'relatorios-anexos');
