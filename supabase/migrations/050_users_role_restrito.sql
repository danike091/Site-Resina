-- Permite o cargo 'vendedor_restrito' na tabela users
-- (perfil com acesso limitado: apenas Metas, Clientes e Vendas)
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;

ALTER TABLE users ADD CONSTRAINT users_role_check
  CHECK (role IN ('vendedor','gestor','representante_externo','vendedor_restrito'));

-- Insere o usuário Edi (id 11) caso não exista
INSERT INTO users (id, name, username, role)
VALUES ('11', 'Edi Silveira', 'edi.silveira', 'vendedor_restrito')
ON CONFLICT (id) DO UPDATE
SET name = EXCLUDED.name, username = EXCLUDED.username, role = EXCLUDED.role;
