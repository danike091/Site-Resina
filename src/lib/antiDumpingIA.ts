// ── Sistema Anti-Dumping ──────────────────────────────────────────────────────
// Identifica se a empresa que o usuário está registrando já existe no sistema.
//
// A verificação agora é feita SOMENTE pelo CNPJ (comparação exata por dígitos),
// que é o identificador único da empresa. Nomes parecidos não causam mais
// bloqueio falso — dois cadastros só colidem se o CNPJ for igual.

export type OrigemEmpresa = 'lead' | 'cliente' | 'prospecção';

export interface EmpresaRegistrada {
  id: string;
  origem: OrigemEmpresa;
  nome: string;
  cnpj?: string;
  registradoPorId: string;
  criadoEm: string; // ISO
}

// Extrai apenas os dígitos do CNPJ (ignora pontos, barras, traços e espaços).
export function apenasDigitosCnpj(cnpj: string): string {
  return (cnpj || '').replace(/\D/g, '');
}

// Considera válido para comparação CNPJs com 14 dígitos.
export function cnpjValido(cnpj: string): boolean {
  return apenasDigitosCnpj(cnpj).length === 14;
}

export type StatusDumping = 'idle' | 'checking' | 'bloqueado' | 'livre';

export interface ResultadoDumping {
  duplicado: boolean;
  empresa?: EmpresaRegistrada;
  metodo: 'ia' | 'deterministico' | 'nenhum';
}

/**
 * Verifica se `cnpjDigitado` é duplicata de alguma empresa em `candidatos`.
 *
 * A verificação agora é feita SOMENTE pelo CNPJ (comparação exata por dígitos),
 * que é o identificador único e confiável da empresa. Nomes parecidos não
 * causam mais bloqueio falso — só o CNPJ decide.
 *
 * Retorna a empresa encontrada (com quem registrou e quando) ou null.
 */
export async function verificarDuplicidadeIA(
  _nomeDigitado: string,
  candidatos: EmpresaRegistrada[],
  cnpjDigitado?: string,
): Promise<ResultadoDumping> {
  const cnpjDigitos = apenasDigitosCnpj(cnpjDigitado || '');

  // Sem CNPJ preenchido (ou incompleto): não há como verificar de forma
  // confiável — libera e pede que o CNPJ seja informado.
  if (!cnpjValido(cnpjDigitos)) {
    return { duplicado: false, metodo: 'nenhum' };
  }

  // Comparação exata por dígitos do CNPJ.
  const porCnpj = candidatos.find(c => apenasDigitosCnpj(c.cnpj || '') === cnpjDigitos);
  if (porCnpj) return { duplicado: true, empresa: porCnpj, metodo: 'deterministico' };

  // CNPJ válido e não encontrado entre os candidatos: empresa nova.
  return { duplicado: false, metodo: 'deterministico' };
}

/** Formata a data de registro em pt-BR ("18/08/2026 às 14:30"). */
export function formatarDataRegistro(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return (
      d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' }) +
      ' às ' +
      d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
    );
  } catch {
    return '';
  }
}
