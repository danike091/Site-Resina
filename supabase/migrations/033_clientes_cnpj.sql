-- Adiciona a coluna CNPJ na tabela de clientes para o sistema anti-dumping
-- poder comparar por CNPJ (mais confiável que nome).
ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS cnpj TEXT DEFAULT '';
