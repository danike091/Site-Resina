-- Adiciona colunas de marcação com X na tabela leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS marcado_x BOOLEAN DEFAULT FALSE;
ALTER TABLE leads ADD COLUMN IF NOT EXISTS motivo_marcacao_x TEXT;
