-- Tabela de gastos dos vendedores
CREATE TABLE IF NOT EXISTS gastos_vendedor (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id TEXT NOT NULL,
  user_name TEXT NOT NULL,
  data DATE NOT NULL,
  tipo_gasto TEXT NOT NULL,
  valor NUMERIC(10,2) NOT NULL,
  observacao TEXT,
  comprovante_url TEXT,
  comprovante_nome TEXT,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Storage bucket para comprovantes
INSERT INTO storage.buckets (id, name, public)
VALUES ('comprovantes-gastos', 'comprovantes-gastos', false)
ON CONFLICT (id) DO NOTHING;

-- Policy: vendedores podem fazer upload
DROP POLICY IF EXISTS "vendedores podem upload comprovantes" ON storage.objects;
CREATE POLICY "vendedores podem upload comprovantes"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'comprovantes-gastos');

-- Policy: usuários autenticados podem ver comprovantes
DROP POLICY IF EXISTS "usuarios podem ver comprovantes" ON storage.objects;
CREATE POLICY "usuarios podem ver comprovantes"
ON storage.objects FOR SELECT
USING (bucket_id = 'comprovantes-gastos');

-- Policy: delete
DROP POLICY IF EXISTS "usuarios podem deletar comprovantes" ON storage.objects;
CREATE POLICY "usuarios podem deletar comprovantes"
ON storage.objects FOR DELETE
USING (bucket_id = 'comprovantes-gastos');
