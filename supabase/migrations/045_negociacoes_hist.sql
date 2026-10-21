-- Histórico de negociações resolvidas (aprovadas / perdidas) compartilhado entre
-- todos os usuários e dispositivos. Antes vivia no localStorage do navegador,
-- o que fazia a exportação mostrar só o que foi registrado naquele computador.
CREATE TABLE IF NOT EXISTS negociacoes_hist (
  id            TEXT PRIMARY KEY,
  cliente_id    TEXT,
  empresa       TEXT,
  vendedor_id   TEXT,
  data          DATE,
  status        TEXT NOT NULL DEFAULT 'aprovada',
  material      TEXT,
  quantidade    NUMERIC DEFAULT 0,
  preco         NUMERIC DEFAULT 0,
  motivo        TEXT,
  criado_em     TIMESTAMPTZ DEFAULT now()
);

-- Leitura/escrita liberadas para o cliente anônimo (a chave anon já é usada pelo app).
ALTER TABLE negociacoes_hist ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "negociacoes_hist_read" ON negociacoes_hist;
CREATE POLICY "negociacoes_hist_read" ON negociacoes_hist
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "negociacoes_hist_insert" ON negociacoes_hist;
CREATE POLICY "negociacoes_hist_insert" ON negociacoes_hist
  FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "negociacoes_hist_update" ON negociacoes_hist;
CREATE POLICY "negociacoes_hist_update" ON negociacoes_hist
  FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "negociacoes_hist_delete" ON negociacoes_hist;
CREATE POLICY "negociacoes_hist_delete" ON negociacoes_hist
  FOR DELETE USING (true);
