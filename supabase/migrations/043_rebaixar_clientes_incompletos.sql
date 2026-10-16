-- Rebaixa para o quadro de Leads (coluna "em_contato") todos os clientes que
-- NÃO têm nome do comprador, telefone E condição de pagamento preenchidos.
-- Recria um lead com os dados do cliente e exclui o cliente.

WITH alvos AS (
  SELECT id, nome_empresa, cidade, estado, nome_comprador, telefone, email, cnpj,
         materiais, condicao_pagamento, volume_mensal, ultimo_pedido, ultimo_contato,
         status, analise_credito, observacoes, vendedor_responsavel, data_criacao
  FROM clientes
  WHERE TRIM(COALESCE(nome_comprador,'')) = ''
     OR TRIM(COALESCE(telefone,'')) = ''
     OR TRIM(COALESCE(condicao_pagamento,'')) = ''
),
inseridos AS (
  INSERT INTO leads (
    nome_empresa, status, cidade, estado, nome_comprador, telefone, email, cnpj,
    materiais, condicao_pagamento, volume_estimado, cliente_novo, analise_credito,
    observacao, vendedor_responsavel, qualificado, venda_fechada,
    ultimo_contato, atualizado_em, tentativas_contato
  )
  SELECT
    nome_empresa, 'em_contato', cidade, estado, nome_comprador, telefone, email, cnpj,
    COALESCE(materiais, ARRAY[]::text[]), condicao_pagamento, volume_mensal, false, analise_credito,
    observacoes, vendedor_responsavel, false, false,
    ultimo_contato, COALESCE(ultimo_contato, NOW()), 0
  FROM alvos
  RETURNING id, nome_empresa, vendedor_responsavel
)
INSERT INTO lead_history (lead_id, status_de, status_para, vendedor, empresa, registrado_em)
SELECT id, NULL, 'em_contato', vendedor_responsavel, nome_empresa, NOW() FROM inseridos;

-- Exclui os clientes que foram rebaixados (os que tinham campo faltando)
DELETE FROM clientes
WHERE TRIM(COALESCE(nome_comprador,'')) = ''
   OR TRIM(COALESCE(telefone,'')) = ''
   OR TRIM(COALESCE(condicao_pagamento,'')) = '';