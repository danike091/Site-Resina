-- Adiciona novos campos ao cadastro de clientes:
-- - recebe_bag:            se o cliente recebe em bag (sim/não)
-- - recebe_sacaria_lisa:   se o cliente recebe sacaria lisa (sim/não)
-- - data_ultima_visita:    data da última visita feita ao cliente

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS recebe_bag BOOLEAN DEFAULT FALSE;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS recebe_sacaria_lisa BOOLEAN DEFAULT FALSE;

ALTER TABLE clientes
  ADD COLUMN IF NOT EXISTS data_ultima_visita DATE;