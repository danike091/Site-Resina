-- Adiciona a divisão (status) no quadro de prospecção:
--   solta        -> Empresas Soltas (adicionadas e ainda não consultadas)
--   sem_cadastro -> consultadas e sem cadastro
--   inativa      -> consultadas e inativas
--   ativa        -> consultadas e ativas
ALTER TABLE prospeccao_empresas
  ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'solta';

-- Garante o valor padrão para empresas já existentes
UPDATE prospeccao_empresas SET status = 'solta' WHERE status IS NULL OR status = '';

CREATE INDEX IF NOT EXISTS idx_prospeccao_empresas_status
  ON prospeccao_empresas (usuario_id, status);
