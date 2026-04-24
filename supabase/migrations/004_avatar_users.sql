-- Adiciona coluna avatar na tabela users
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT;

-- Cria bucket de avatares (público)
INSERT INTO storage.buckets (id, name, public)
VALUES ('avatares', 'avatares', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas do bucket avatares
DROP POLICY IF EXISTS "avatares_select" ON storage.objects;
CREATE POLICY "avatares_select" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatares');

DROP POLICY IF EXISTS "avatares_insert" ON storage.objects;
CREATE POLICY "avatares_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'avatares');

DROP POLICY IF EXISTS "avatares_update" ON storage.objects;
CREATE POLICY "avatares_update" ON storage.objects
  FOR UPDATE USING (bucket_id = 'avatares');

DROP POLICY IF EXISTS "avatares_delete" ON storage.objects;
CREATE POLICY "avatares_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'avatares');
