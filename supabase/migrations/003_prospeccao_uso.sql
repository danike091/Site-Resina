-- Tabela de controle de uso da prospecção por IA
CREATE TABLE IF NOT EXISTS prospeccao_uso (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id  text NOT NULL,
  data_uso    date NOT NULL DEFAULT CURRENT_DATE,
  total_usos  integer NOT NULL DEFAULT 1,
  criado_em   timestamptz NOT NULL DEFAULT now(),
  atualizado_em timestamptz NOT NULL DEFAULT now(),
  UNIQUE (usuario_id, data_uso)
);

-- Índice para consulta rápida por usuário e data
CREATE INDEX IF NOT EXISTS idx_prospeccao_uso_usuario_data
  ON prospeccao_uso (usuario_id, data_uso);

-- RLS: desabilitado (acesso via service_role key na Edge Function)
ALTER TABLE prospeccao_uso DISABLE ROW LEVEL SECURITY;
