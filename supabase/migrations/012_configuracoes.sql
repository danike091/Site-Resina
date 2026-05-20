-- Tabela de configurações gerais do sistema
CREATE TABLE IF NOT EXISTS configuracoes (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Valor padrão da meta semanal de qualificados
INSERT INTO configuracoes (chave, valor)
VALUES ('meta_qualificados_semana', '25')
ON CONFLICT (chave) DO NOTHING;
