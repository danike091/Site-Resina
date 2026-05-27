-- Adiciona coluna motivo_perda na tabela leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS motivo_perda TEXT;
