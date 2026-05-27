-- Adiciona colunas de pipeline, conversão e metas na tabela relatorios
ALTER TABLE relatorios ADD COLUMN IF NOT EXISTS pipeline JSONB DEFAULT '{}';
ALTER TABLE relatorios ADD COLUMN IF NOT EXISTS conversao JSONB DEFAULT '{}';
ALTER TABLE relatorios ADD COLUMN IF NOT EXISTS metas JSONB DEFAULT '{}';
