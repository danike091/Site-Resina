-- Tabela de preços da semana por material
CREATE TABLE IF NOT EXISTS precos_semana (
  id SERIAL PRIMARY KEY,
  material TEXT NOT NULL UNIQUE,
  preco NUMERIC(10, 2) NOT NULL DEFAULT 0,
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Habilitar RLS
ALTER TABLE precos_semana ENABLE ROW LEVEL SECURITY;

-- Política: todos os usuários autenticados podem ler
DROP POLICY IF EXISTS "precos_semana_select" ON precos_semana;
CREATE POLICY "precos_semana_select" ON precos_semana
  FOR SELECT USING (true);

-- Política: todos podem inserir/atualizar (controlamos no app quem é gestor)
DROP POLICY IF EXISTS "precos_semana_insert" ON precos_semana;
CREATE POLICY "precos_semana_insert" ON precos_semana
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "precos_semana_update" ON precos_semana;
CREATE POLICY "precos_semana_update" ON precos_semana
  FOR UPDATE USING (true);

DROP POLICY IF EXISTS "precos_semana_delete" ON precos_semana;
CREATE POLICY "precos_semana_delete" ON precos_semana
  FOR DELETE USING (true);

-- Tabela para data da última publicação
CREATE TABLE IF NOT EXISTS precos_semana_publicacao (
  id INT PRIMARY KEY DEFAULT 1,
  publicado_em TIMESTAMPTZ DEFAULT NOW(),
  publicado_por TEXT DEFAULT ''
);

ALTER TABLE precos_semana_publicacao ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "precos_pub_select" ON precos_semana_publicacao;
CREATE POLICY "precos_pub_select" ON precos_semana_publicacao FOR SELECT USING (true);

DROP POLICY IF EXISTS "precos_pub_upsert" ON precos_semana_publicacao;
CREATE POLICY "precos_pub_upsert" ON precos_semana_publicacao FOR ALL USING (true);
