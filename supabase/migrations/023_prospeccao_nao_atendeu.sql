-- Adiciona colunas "não atendeu" e contador de tentativas no quadro de prospecção
ALTER TABLE prospeccao_empresas
  ADD COLUMN IF NOT EXISTS nao_atendeu boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS tentativas integer NOT NULL DEFAULT 0;
