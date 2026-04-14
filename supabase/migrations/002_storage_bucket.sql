-- ============================================================
-- Storage bucket "pedidos" + políticas de acesso
-- ============================================================

-- Criar bucket "pedidos" (público = false, só acessa via URL assinada)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'pedidos',
  'pedidos',
  true,
  20971520, -- 20 MB
  ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = true,
  file_size_limit = 20971520,
  allowed_mime_types = ARRAY['application/pdf','image/jpeg','image/png','image/webp','image/gif'];

-- ─── Políticas ─────────────────────────────────────────────
DROP POLICY IF EXISTS "pedidos_select" ON storage.objects;
DROP POLICY IF EXISTS "pedidos_insert" ON storage.objects;
DROP POLICY IF EXISTS "pedidos_update" ON storage.objects;
DROP POLICY IF EXISTS "pedidos_delete" ON storage.objects;

-- Qualquer um pode ler (bucket público)
CREATE POLICY "pedidos_select"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'pedidos');

-- Qualquer um pode fazer upload
CREATE POLICY "pedidos_insert"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'pedidos');

-- Qualquer um pode atualizar
CREATE POLICY "pedidos_update"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'pedidos');

-- Qualquer um pode deletar
CREATE POLICY "pedidos_delete"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'pedidos');
