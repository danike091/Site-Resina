-- Novo funil de lead (contato/prospecção):
--   identificado, a_ligar, tentativa_contato, em_contato, informacoes_registradas
-- Substitui os antigos: novo_lead, identificacao, qualificado, negociacao, negociacao_perdida, perdido, cliente_ativo, cliente_inativo.
-- Adiciona tentativas_contato (conta quantas vezes o lead passou por "Tentativa de contato").

ALTER TABLE leads
  ADD COLUMN IF NOT EXISTS tentativas_contato INTEGER NOT NULL DEFAULT 0;

-- 1) Solta o CHECK antigo
ALTER TABLE leads DROP CONSTRAINT IF EXISTS leads_status_check;

-- 2) Remapeia TODOS os status antigos -> novos (ninguém se perde)
UPDATE leads SET status = 'identificado'            WHERE status = 'novo_lead';
UPDATE leads SET status = 'identificado'            WHERE status = 'identificacao';
UPDATE leads SET status = 'informacoes_registradas' WHERE status = 'qualificado';
UPDATE leads SET status = 'em_contato'              WHERE status = 'negociacao';
UPDATE leads SET status = 'em_contato'              WHERE status = 'negociacao_perdida';
UPDATE leads SET status = 'em_contato'              WHERE status = 'perdido';
UPDATE leads SET status = 'em_contato'              WHERE status = 'cliente_ativo';
UPDATE leads SET status = 'em_contato'              WHERE status = 'cliente_inativo';

-- 3) Recria o CHECK só com os 5 status novos
ALTER TABLE leads ADD CONSTRAINT leads_status_check
  CHECK (status IN ('identificado', 'a_ligar', 'tentativa_contato', 'em_contato', 'informacoes_registradas'));

-- 4) Histórico de movimentações: remapeia status_para / status_de
UPDATE lead_history SET status_para = 'identificado'            WHERE status_para = 'novo_lead';
UPDATE lead_history SET status_para = 'identificado'            WHERE status_para = 'identificacao';
UPDATE lead_history SET status_para = 'informacoes_registradas' WHERE status_para = 'qualificado';
UPDATE lead_history SET status_para = 'em_contato'              WHERE status_para = 'negociacao';
UPDATE lead_history SET status_para = 'em_contato'              WHERE status_para = 'negociacao_perdida';
UPDATE lead_history SET status_para = 'em_contato'              WHERE status_para = 'perdido';
UPDATE lead_history SET status_para = 'em_contato'              WHERE status_para = 'cliente_ativo';
UPDATE lead_history SET status_para = 'em_contato'              WHERE status_para = 'cliente_inativo';

UPDATE lead_history SET status_de = 'identificado'            WHERE status_de = 'novo_lead';
UPDATE lead_history SET status_de = 'identificado'            WHERE status_de = 'identificacao';
UPDATE lead_history SET status_de = 'informacoes_registradas' WHERE status_de = 'qualificado';
UPDATE lead_history SET status_de = 'em_contato'              WHERE status_de = 'negociacao';
UPDATE lead_history SET status_de = 'em_contato'              WHERE status_de = 'negociacao_perdida';
UPDATE lead_history SET status_de = 'em_contato'              WHERE status_de = 'perdido';
UPDATE lead_history SET status_de = 'em_contato'              WHERE status_de = 'cliente_ativo';
UPDATE lead_history SET status_de = 'em_contato'              WHERE status_de = 'cliente_inativo';