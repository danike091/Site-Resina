-- Adiciona coluna qualificado na tabela leads
-- Um lead qualificado é aquele que já passou pela coluna "em_contato_comprador"
-- com todos os campos obrigatórios preenchidos.
-- Uma vez qualificado, não volta a false mesmo que o lead mude de coluna.

ALTER TABLE leads ADD COLUMN IF NOT EXISTS qualificado BOOLEAN NOT NULL DEFAULT false;
