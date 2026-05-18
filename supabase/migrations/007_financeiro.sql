-- Tabela de lançamentos financeiros (receitas e despesas)
CREATE TABLE IF NOT EXISTS financeiro_lancamentos (
  id TEXT PRIMARY KEY,
  tipo TEXT NOT NULL CHECK (tipo IN ('receita', 'despesa')),
  categoria TEXT NOT NULL,
  descricao TEXT NOT NULL,
  valor NUMERIC(12,2) NOT NULL,
  data DATE NOT NULL,
  criado_em TIMESTAMPTZ DEFAULT NOW()
);

-- Tabela de salários/remuneração por mês
CREATE TABLE IF NOT EXISTS financeiro_salarios (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  fixo NUMERIC(12,2) NOT NULL DEFAULT 0,
  comissao NUMERIC(12,2) NOT NULL DEFAULT 0,
  mes_comissao TEXT NOT NULL, -- "YYYY-MM"
  UNIQUE (user_id, mes_comissao)
);

-- Tabela de status de pagamento por mês
CREATE TABLE IF NOT EXISTS financeiro_pagamentos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id TEXT NOT NULL,
  mes TEXT NOT NULL, -- "YYYY-MM"
  pago BOOLEAN NOT NULL DEFAULT FALSE,
  UNIQUE (user_id, mes)
);

-- RLS desabilitado para acesso interno do app
ALTER TABLE financeiro_lancamentos DISABLE ROW LEVEL SECURITY;
ALTER TABLE financeiro_salarios DISABLE ROW LEVEL SECURITY;
ALTER TABLE financeiro_pagamentos DISABLE ROW LEVEL SECURITY;
