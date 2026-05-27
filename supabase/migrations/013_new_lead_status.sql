-- Atualiza constraint de status dos leads para os 5 novos valores

-- 1. Remove a constraint antiga
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;

-- 2. Migra status antigos para os novos
UPDATE leads SET status = 'novo_lead'   WHERE status IN ('ligar_novamente', 'enviar_email', 'perdido');
UPDATE leads SET status = 'qualificado' WHERE status IN ('em_contato_comprador', 'cliente_ativo', 'cliente_inativo');
UPDATE leads SET status = 'negociacao'  WHERE status IN ('cotacao_enviada', 'visita_marcada');

-- 3. Garante qualificado=true para todos em 'qualificado'
UPDATE leads SET qualificado = true WHERE status = 'qualificado' AND qualificado = false;

-- 4. Adiciona nova constraint com os 5 novos valores
ALTER TABLE leads ADD CONSTRAINT leads_status_check
  CHECK (status IN ('novo_lead', 'identificacao', 'qualificado', 'negociacao', 'negociacao_perdida'));
