-- Azul Pack: solicitações de material dos vendedores, acompanhadas pelo gestor
CREATE TABLE IF NOT EXISTS azul_pack_solicitacoes (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendedor_id   text NOT NULL,
  nome_cliente  text NOT NULL,
  material      text NOT NULL,        -- 'baixa' | 'alta'
  preco         numeric(12,2),
  quantidade    text,
  data_entrega  date,
  status        text NOT NULL DEFAULT 'pendente',  -- pendente | disponivel | indisponivel
  resposta_em   timestamptz,
  criado_em     timestamptz NOT NULL DEFAULT now()
);

-- Índice para listar por vendedor e ordenar por data
CREATE INDEX IF NOT EXISTS idx_azul_pack_vendedor
  ON azul_pack_solicitacoes (vendedor_id, criado_em);

-- RLS habilitado com política permissiva (app controla o filtro)
ALTER TABLE azul_pack_solicitacoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "azul_pack_all_anon" ON azul_pack_solicitacoes;
CREATE POLICY "azul_pack_all_anon" ON azul_pack_solicitacoes
  FOR ALL USING (true) WITH CHECK (true);
