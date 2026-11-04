-- Adiciona a meta de cotações na tabela do escritório (cotações puxadas da área de cada cliente).
ALTER TABLE meta_escritorio ADD COLUMN IF NOT EXISTS meta_cotacoes INTEGER DEFAULT 0;