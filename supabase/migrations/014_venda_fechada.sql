-- Adiciona coluna venda_fechada na tabela leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS venda_fechada BOOLEAN NOT NULL DEFAULT FALSE;
