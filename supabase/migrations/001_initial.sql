-- ============================================================
-- BlueResin CRM — Schema inicial
-- ============================================================

-- Extensão para UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- USERS (espelha usuários do app — usados como FK)
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  username    TEXT NOT NULL UNIQUE,
  role        TEXT NOT NULL DEFAULT 'vendedor' CHECK (role IN ('vendedor','gestor')),
  criado_em   TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- LEADS
-- ============================================================
CREATE TABLE IF NOT EXISTS leads (
  id                  TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  nome_empresa        TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'novo_lead'
                        CHECK (status IN (
                          'novo_lead','ligar_novamente','em_contato_comprador',
                          'cotacao_enviada','visita_marcada','cliente_ativo',
                          'cliente_inativo','perdido'
                        )),
  cidade              TEXT,
  estado              TEXT,
  nome_comprador      TEXT,
  telefone            TEXT,
  email               TEXT,
  materiais           TEXT[],
  condicao_pagamento  TEXT,
  volume_estimado     NUMERIC DEFAULT 0,
  cliente_novo        BOOLEAN DEFAULT TRUE,
  analise_credito     TEXT DEFAULT 'nao',
  observacao          TEXT,
  proxima_acao        TEXT,
  data_retorno        DATE,
  ultimo_contato      DATE,
  vendedor_responsavel TEXT REFERENCES users(id) ON DELETE SET NULL,
  criado_em           TIMESTAMPTZ DEFAULT NOW(),
  atualizado_em       TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- CLIENTES
-- ============================================================
CREATE TABLE IF NOT EXISTS clientes (
  id                   TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  nome_empresa         TEXT NOT NULL,
  cidade               TEXT,
  estado               TEXT,
  nome_comprador       TEXT,
  telefone             TEXT,
  email                TEXT,
  materiais            TEXT[],
  condicao_pagamento   TEXT,
  volume_mensal        NUMERIC DEFAULT 0,
  ultimo_pedido        DATE,
  ultimo_contato       DATE,
  status               TEXT DEFAULT 'ativo' CHECK (status IN ('ativo','inativo','em_risco')),
  analise_credito      TEXT DEFAULT 'nao',
  observacoes          TEXT,
  vendedor_responsavel TEXT REFERENCES users(id) ON DELETE SET NULL,
  data_criacao         TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- VENDAS
-- ============================================================
CREATE TABLE IF NOT EXISTS vendas (
  id               TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  empresa          TEXT NOT NULL,
  cliente_id       TEXT REFERENCES clientes(id) ON DELETE SET NULL,
  vendedor         TEXT REFERENCES users(id) ON DELETE SET NULL,
  valor_total      NUMERIC NOT NULL DEFAULT 0,
  quantidade_kg    NUMERIC NOT NULL DEFAULT 0,
  materiais        JSONB DEFAULT '[]',
  data_emissao     DATE NOT NULL,
  data_entrega     DATE,
  prazo_pagamento  TEXT,
  arquivo_pedido   TEXT,
  observacoes      TEXT,
  criado_em        TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- VISITAS
-- ============================================================
CREATE TABLE IF NOT EXISTS visitas (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  empresa      TEXT NOT NULL,
  lead_id      TEXT REFERENCES leads(id) ON DELETE SET NULL,
  vendedor     TEXT REFERENCES users(id) ON DELETE SET NULL,
  data_visita  DATE NOT NULL,
  dia_semana   TEXT,
  horario      TEXT,
  endereco     TEXT,
  cidade       TEXT,
  nome_contato TEXT,
  observacao_pre TEXT,
  status_visita  TEXT DEFAULT 'pendente' CHECK (status_visita IN ('pendente','realizada','cancelada')),
  criado_em    TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- RELATORIO_VISITA
-- ============================================================
CREATE TABLE IF NOT EXISTS relatorio_visita (
  id                 TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  visita_id          TEXT REFERENCES visitas(id) ON DELETE CASCADE,
  observacao         TEXT,
  volume_estimado    NUMERIC DEFAULT 0,
  condicao_pagamento TEXT,
  analise_credito    TEXT,
  proximo_passo      TEXT,
  criado_em          TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================
-- METAS
-- ============================================================
CREATE TABLE IF NOT EXISTS metas (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  vendedor     TEXT REFERENCES users(id) ON DELETE CASCADE,
  meta_valor   NUMERIC DEFAULT 0,
  meta_kg      NUMERIC DEFAULT 0,
  meta_leads   INTEGER DEFAULT 0,
  meta_visitas INTEGER DEFAULT 0,
  meta_clientes INTEGER DEFAULT 0,
  meta_cotacoes INTEGER DEFAULT 0,
  mes          INTEGER NOT NULL CHECK (mes BETWEEN 1 AND 12),
  ano          INTEGER NOT NULL,
  UNIQUE (vendedor, mes, ano)
);

-- ============================================================
-- META_ESCRITORIO
-- ============================================================
CREATE TABLE IF NOT EXISTS meta_escritorio (
  id           TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  meta_valor   NUMERIC DEFAULT 0,
  meta_kg      NUMERIC DEFAULT 0,
  meta_clientes INTEGER DEFAULT 0,
  meta_leads   INTEGER DEFAULT 0,
  meta_visitas INTEGER DEFAULT 0,
  mes          INTEGER NOT NULL CHECK (mes BETWEEN 1 AND 12),
  ano          INTEGER NOT NULL,
  UNIQUE (mes, ano)
);

-- ============================================================
-- RELATORIOS MENSAIS
-- ============================================================
CREATE TABLE IF NOT EXISTS relatorios (
  id                TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  mes               INTEGER NOT NULL,
  ano               INTEGER NOT NULL,
  gerado_em         TIMESTAMPTZ DEFAULT NOW(),
  faturamento_total NUMERIC DEFAULT 0,
  kg_total          NUMERIC DEFAULT 0,
  vendedores        JSONB DEFAULT '[]',
  top_clientes      JSONB DEFAULT '[]',
  UNIQUE (mes, ano)
);

-- ============================================================
-- RLS — desabilita para acesso total (sistema interno/autenticado pelo app)
-- ============================================================
ALTER TABLE users              DISABLE ROW LEVEL SECURITY;
ALTER TABLE leads              DISABLE ROW LEVEL SECURITY;
ALTER TABLE clientes           DISABLE ROW LEVEL SECURITY;
ALTER TABLE vendas             DISABLE ROW LEVEL SECURITY;
ALTER TABLE visitas            DISABLE ROW LEVEL SECURITY;
ALTER TABLE relatorio_visita   DISABLE ROW LEVEL SECURITY;
ALTER TABLE metas              DISABLE ROW LEVEL SECURITY;
ALTER TABLE meta_escritorio    DISABLE ROW LEVEL SECURITY;
ALTER TABLE relatorios         DISABLE ROW LEVEL SECURITY;

-- ============================================================
-- Trigger: atualiza atualizado_em em leads
-- ============================================================
CREATE OR REPLACE FUNCTION update_atualizado_em()
RETURNS TRIGGER AS $$
BEGIN
  NEW.atualizado_em = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_leads_atualizado ON leads;
CREATE TRIGGER trg_leads_atualizado
  BEFORE UPDATE ON leads
  FOR EACH ROW EXECUTE FUNCTION update_atualizado_em();
