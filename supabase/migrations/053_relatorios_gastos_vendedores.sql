-- Adiciona a coluna de gastos por vendedor na tabela relatorios.
-- O código de geração de relatório (AppContext.gerarRelatorio) já gravava esse
-- campo, mas a coluna nunca havia sido criada, fazendo o upsert falhar com
-- "Erro ao gerar relatório".
ALTER TABLE relatorios
  ADD COLUMN IF NOT EXISTS gastos_vendedores JSONB DEFAULT NULL;
