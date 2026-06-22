-- ============================================================
-- Storage buckets: comprovantes-gastos + avatares
-- ============================================================

-- Bucket "comprovantes-gastos"
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'comprovantes-gastos',
  'comprovantes-gastos',
  true,
  10485760, -- 10 MB
  ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif'];

-- Políticas comprovantes-gastos
DROP POLICY IF EXISTS "comprovantes_gastos_select" ON storage.objects;
DROP POLICY IF EXISTS "comprovantes_gastos_insert" ON storage.objects;
DROP POLICY IF EXISTS "comprovantes_gastos_update" ON storage.objects;
DROP POLICY IF EXISTS "comprovantes_gastos_delete" ON storage.objects;

CREATE POLICY "comprovantes_gastos_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'comprovantes-gastos');

CREATE POLICY "comprovantes_gastos_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'comprovantes-gastos');

CREATE POLICY "comprovantes_gastos_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'comprovantes-gastos');

CREATE POLICY "comprovantes_gastos_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'comprovantes-gastos');

-- ============================================================
-- Bucket "avatares"
-- ============================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'avatares',
  'avatares',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif'];

-- Políticas avatares
DROP POLICY IF EXISTS "avatares_select" ON storage.objects;
DROP POLICY IF EXISTS "avatares_insert" ON storage.objects;
DROP POLICY IF EXISTS "avatares_update" ON storage.objects;
DROP POLICY IF EXISTS "avatares_delete" ON storage.objects;

CREATE POLICY "avatares_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'avatares');

CREATE POLICY "avatares_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'avatares');

CREATE POLICY "avatares_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'avatares');

CREATE POLICY "avatares_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'avatares');
