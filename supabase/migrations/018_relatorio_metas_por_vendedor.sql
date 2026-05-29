-- Adiciona coluna de metas individuais por vendedor na tabela relatorios
ALTER TABLE relatorios ADD COLUMN IF NOT EXISTS metas_por_vendedor JSONB DEFAULT NULL;
