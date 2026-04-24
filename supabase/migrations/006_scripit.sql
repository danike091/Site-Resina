-- Tabela para armazenar o mapa mental publicado (SCRIPIT)
CREATE TABLE IF NOT EXISTS scripit (
  id          TEXT PRIMARY KEY DEFAULT 'main', -- sempre um único registro
  nodes       JSONB NOT NULL DEFAULT '[]',
  edges       JSONB NOT NULL DEFAULT '[]',
  publicado   BOOLEAN NOT NULL DEFAULT false,
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Garante que só exista uma linha
INSERT INTO scripit (id, nodes, edges, publicado)
VALUES ('main', '[]', '[]', false)
ON CONFLICT (id) DO NOTHING;
