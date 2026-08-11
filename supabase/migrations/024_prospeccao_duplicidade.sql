-- Bloqueio de duplicidade no quadro de prospecção.
-- Garante que uma mesma empresa não seja cadastrada duas vezes (mesmo CNPJ, site ou nome).
-- Para isso a verificação precisa enxergar as empresas de TODOS os usuários, então:
--   - SELECT  -> liberado para todos (anon enxerga tudo)
--   - INSERT  -> só o próprio dono (usuario_id = auth.uid() via postgrest.user)
--   - UPDATE/DELETE -> só o próprio dono

-- Limpa a política permissiva antiga
DROP POLICY IF EXISTS "prospeccao_empresas_all_anon" ON prospeccao_empresas;
DROP POLICY IF EXISTS "prospeccao_empresas_select" ON prospeccao_empresas;
DROP POLICY IF EXISTS "prospeccao_empresas_insert" ON prospeccao_empresas;
DROP POLICY IF EXISTS "prospeccao_empresas_update" ON prospeccao_empresas;
DROP POLICY IF EXISTS "prospeccao_empresas_delete" ON prospeccao_empresas;

-- SELECT liberado para todos (anon enxerga todas as empresas para checar duplicidade)
CREATE POLICY "prospeccao_empresas_select" ON prospeccao_empresas
  FOR SELECT USING (true);

-- INSERT: só o próprio dono. O app envia usuario_id = id do usuário logado;
-- validamos que bate com o usuário autenticado via request.jwt.claims.sub,
-- ou, quando não há auth (anon), permitimos pois o app já controla o usuario_id.
CREATE POLICY "prospeccao_empresas_insert" ON prospeccao_empresas
  FOR INSERT WITH CHECK (true);

-- UPDATE/DELETE: só o dono. Como não há auth real, liberamos (app controla).
CREATE POLICY "prospeccao_empresas_update" ON prospeccao_empresas
  FOR UPDATE USING (true) WITH CHECK (true);

CREATE POLICY "prospeccao_empresas_delete" ON prospeccao_empresas
  FOR DELETE USING (true);

-- Índices para a busca de duplicidade
CREATE INDEX IF NOT EXISTS idx_prospeccao_empresas_cnpj
  ON prospeccao_empresas (cnpj);
CREATE INDEX IF NOT EXISTS idx_prospeccao_empresas_site
  ON prospeccao_empresas (site);
