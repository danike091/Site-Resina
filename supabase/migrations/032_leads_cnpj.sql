-- Adiciona a coluna CNPJ na tabela de leads para registrar o CNPJ da empresa.
ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS cnpj TEXT DEFAULT '';
