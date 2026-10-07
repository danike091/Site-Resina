-- Corrige o CHECK CONSTRAINT leads_status_check para incluir o status 'negociacao_perdida'.
-- O banco estava rejeitando qualquer update que colocasse um lead em Negociação Perdida,
-- disparando o "Erro ao atualizar lead" e revertendo o lead para a coluna Negociação
-- (em vez de mantê-lo 3 dias em Negociação Perdida e voltar sozinho pra Qualificado).
-- Mantemos os valores legados já permitidos (cliente_ativo, cliente_inativo, perdido)
-- para não invalidar linhas antigas; apenas SOMAMOS 'negociacao_perdida'.

ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;

ALTER TABLE leads ADD CONSTRAINT leads_status_check
  CHECK (status IN (
    'novo_lead', 'identificacao', 'qualificado', 'negociacao', 'negociacao_perdida',
    'cliente_ativo', 'cliente_inativo', 'perdido'
  ));