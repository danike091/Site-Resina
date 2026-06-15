-- Tabela de ferias dos vendedores
CREATE TABLE IF NOT EXISTS ferias (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('fixas', 'livre')),
  data_inicio DATE NOT NULL,
  data_fim DATE NOT NULL,
  periodo_num INTEGER NOT NULL DEFAULT 1,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE ferias DISABLE ROW LEVEL SECURITY;
