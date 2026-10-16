-- Promove para a base de clientes todos os leads que já estão em
-- "Informações registradas" ou com venda registrada (venda_fechada = true).
-- Não duplica: pula leads cuja empresa já existe como cliente (mesmo nome, trimmed, case-insensitive).

INSERT INTO clientes (
  nome_empresa, cidade, estado, nome_comprador, telefone, email, cnpj,
  materiais, condicao_pagamento, volume_mensal, ultimo_pedido, ultimo_contato,
  status, analise_credito, observacoes, vendedor_responsavel, data_criacao
)
SELECT
  l.nome_empresa,
  COALESCE(l.cidade, ''),
  COALESCE(l.estado, ''),
  COALESCE(l.nome_comprador, ''),
  COALESCE(l.telefone, ''),
  COALESCE(l.email, ''),
  COALESCE(l.cnpj, ''),
  COALESCE(l.materiais, ARRAY[]::text[]),
  COALESCE(l.condicao_pagamento, ''),
  COALESCE(l.volume_estimado, 0),
  l.ultimo_contato,
  l.ultimo_contato,
  'ativo',
  COALESCE(l.analise_credito, 'nao'),
  COALESCE(l.observacao, ''),
  l.vendedor_responsavel,
  NOW()
FROM leads l
WHERE (l.status = 'informacoes_registradas' OR l.venda_fechada = true)
  AND l.nome_empresa IS NOT NULL
  AND TRIM(l.nome_empresa) <> ''
  AND NOT EXISTS (
    SELECT 1 FROM clientes c
    WHERE LOWER(TRIM(c.nome_empresa)) = LOWER(TRIM(l.nome_empresa))
  );