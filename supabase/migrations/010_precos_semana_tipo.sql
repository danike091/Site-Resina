-- Atualiza tabela precos_semana para suportar nacional e importado
-- Remove a constraint UNIQUE de material e adiciona tipo (nacional/importado)

-- Adiciona coluna tipo se não existir
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'precos_semana' AND column_name = 'tipo'
  ) THEN
    ALTER TABLE precos_semana ADD COLUMN tipo TEXT NOT NULL DEFAULT 'nacional';
  END IF;
END $$;

-- Remove a constraint única antiga (se existir) e cria nova com material+tipo
DO $$
BEGIN
  -- Remove constraint única de material (pode ter sido criada de várias formas)
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'precos_semana'::regclass
    AND contype = 'u'
    AND conname != 'precos_semana_pkey'
  ) THEN
    EXECUTE (
      SELECT 'ALTER TABLE precos_semana DROP CONSTRAINT ' || conname
      FROM pg_constraint
      WHERE conrelid = 'precos_semana'::regclass
      AND contype = 'u'
      AND conname != 'precos_semana_pkey'
      LIMIT 1
    );
  END IF;
END $$;

-- Adiciona nova constraint única com material + tipo
ALTER TABLE precos_semana DROP CONSTRAINT IF EXISTS precos_semana_material_tipo_key;
ALTER TABLE precos_semana ADD CONSTRAINT precos_semana_material_tipo_key UNIQUE (material, tipo);
