-- Relatórios pessoais dos vendedores, gerados pelo gestor e enviados para o
-- vendedor visualizar. Cada registro guarda um snapshot (payload) das métricas
-- do vendedor naquele mês.

CREATE TABLE IF NOT EXISTS relatorios_pessoais (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        text NOT NULL,
  nome_vendedor  text NOT NULL,
  mes_chave      text NOT NULL,        -- "YYYY-MM"
  mes            integer NOT NULL,
  ano            integer NOT NULL,
  payload        jsonb NOT NULL,       -- snapshot completo do relatório
  enviado_em     timestamptz NOT NULL DEFAULT now(),
  gerado_por     text,
  UNIQUE(user_id, mes_chave)
);

CREATE INDEX IF NOT EXISTS idx_relatorios_pessoais_usuario
  ON relatorios_pessoais (user_id, mes_chave);

ALTER TABLE relatorios_pessoais ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "relatorios_pessoais_all_anon" ON relatorios_pessoais;
CREATE POLICY "relatorios_pessoais_all_anon" ON relatorios_pessoais
  FOR ALL USING (true) WITH CHECK (true);

-- Coluna que registra quando a empresa de prospecção recebeu um "resultado"
-- (virou sem_cadastro / inativa / ativa). Permite contabilizar, por mês, quantas
-- empresas o vendedor importou resultado. Backfill para dados já existentes.
ALTER TABLE prospeccao_empresas ADD COLUMN IF NOT EXISTS resultado_em timestamptz;
UPDATE prospeccao_empresas
   SET resultado_em = criado_em
 WHERE resultado_em IS NULL
   AND status IN ('sem_cadastro', 'inativa', 'ativa');
