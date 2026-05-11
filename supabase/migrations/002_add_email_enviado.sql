-- Adiciona coluna email_enviado na tabela leads
ALTER TABLE leads ADD COLUMN IF NOT EXISTS email_enviado BOOLEAN DEFAULT FALSE;
