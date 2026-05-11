-- Atualiza o CHECK CONSTRAINT da coluna status na tabela leads
-- para incluir o novo status 'enviar_email'
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;

ALTER TABLE leads ADD CONSTRAINT leads_status_check
  CHECK (status IN (
    'novo_lead','ligar_novamente','em_contato_comprador',
    'cotacao_enviada','enviar_email','visita_marcada',
    'cliente_ativo','cliente_inativo','perdido'
  ));
