-- PP: registros de clientes que usam PP, por vendedor
-- Um registro = uma empresa + várias grades (array jsonb)
CREATE TABLE IF NOT EXISTS pp_registros (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendedor_id   text NOT NULL,
  nome_empresa  text NOT NULL,
  vende_pe      boolean NOT NULL DEFAULT false,   -- já vende PE nessa empresa?
  grades        jsonb NOT NULL DEFAULT '[]'::jsonb, -- [{grade, quantidade, preco}]
  criado_em     timestamptz NOT NULL DEFAULT now()
);

-- Índice para listar por vendedor e ordenar por data
CREATE INDEX IF NOT EXISTS idx_pp_registros_vendedor
  ON pp_registros (vendedor_id, criado_em);

-- RLS habilitado com política permissiva (app controla o filtro)
ALTER TABLE pp_registros ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pp_registros_all_anon" ON pp_registros;
CREATE POLICY "pp_registros_all_anon" ON pp_registros
  FOR ALL USING (true) WITH CHECK (true);