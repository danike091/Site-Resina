-- Quadro de prospecção pessoal: empresas que o usuário vai prospectar
CREATE TABLE IF NOT EXISTS prospeccao_empresas (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  text NOT NULL,
  nome_empresa text NOT NULL,
  cnpj        text,
  site        text,
  telefone    text,
  ligou       boolean NOT NULL DEFAULT false,
  nao_atendeu boolean NOT NULL DEFAULT false,
  tentativas  integer NOT NULL DEFAULT 0,
  criado_em   timestamptz NOT NULL DEFAULT now()
);

-- Índice para listar por usuário
CREATE INDEX IF NOT EXISTS idx_prospeccao_empresas_usuario
  ON prospeccao_empresas (usuario_id, criado_em);

-- Segurança: RLS habilitado com política permissiva (app controla o filtro por usuario_id)
ALTER TABLE prospeccao_empresas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "prospeccao_empresas_all_anon" ON prospeccao_empresas;
CREATE POLICY "prospeccao_empresas_all_anon" ON prospeccao_empresas
  FOR ALL USING (true) WITH CHECK (true);
