-- Adiciona a coluna "solto" na tabela de leads.
-- Um lead "solto" foi solto do pipeline de um vendedor e fica disponível
-- para qualquer vendedor pegar na área de Leads Soltos.
ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS solto BOOLEAN NOT NULL DEFAULT FALSE;
