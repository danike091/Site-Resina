-- Permite o cargo 'representante_externo' na tabela users
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('vendedor','gestor','representante_externo'));

-- Insere o representante externo (id 10) caso não exista
INSERT INTO users (id, name, username, role)
VALUES ('10', 'Fernando Externo', 'fernando.externo', 'representante_externo')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name, username = EXCLUDED.username, role = EXCLUDED.role;