export type UserRole = 'vendedor' | 'gestor' | 'representante_externo' | 'vendedor_restrito';

export interface User {
  id: string;
  name: string;
  username: string;
  password: string;
  role: UserRole;
  avatar?: string;
}

export interface Meta {
  userId: string;
  month: number;
  year: number;
  metaReais: number;
  metaKg: number;
  metaClientes: number;
  metaLeads: number;
  metaVisitas: number;
  metaCotacoes: number;
}

export interface MetaEscritorio {
  month: number;
  year: number;
  metaReais: number;
  metaKg: number;
  metaClientes: number;
  metaLeads: number;
  metaVisitas: number;
  metaCotacoes: number;
}

export type LeadStatus =
  | 'identificado'
  | 'a_ligar'
  | 'tentativa_contato'
  | 'em_contato'
  | 'informacoes_registradas';

export type Material =
  | 'LINEAR'
  | 'CONVENCIONAL'
  | 'METALOCENO'
  | 'INDUSTRIAL'
  | 'ALTA'
  | 'CRISTAL'
  | 'LEITOSO'
  | 'COLORIDO'
  | 'EVA'
  | 'PP'
  | 'STRETCH'
  | 'PIGMENTO'
  | 'CANELA';

export interface Lead {
  id: string;
  empresa: string;
  cidade: string;
  estado: string;
  comprador: string;
  telefone: string;
  email: string;
  cnpj: string;
  condicaoPagamento: string;
  materiais: Material[];
  volumeEstimado: number;
  clienteNovo: boolean;
  analiseCredito: 'sim' | 'nao' | 'em_andamento' | 'informacoes_solicitadas' | 'reprovada';
  observacoes: string;
  ultimoContato: string;
  proximaAcao: string;
  dataRetorno: string;
  responsavelId: string;
  status: LeadStatus;
  emailEnviado: boolean;
  qualificado: boolean;
  vendaFechada: boolean;
  motivoPerda: string;
  marcadoX: boolean;
  motivoMarcacaoX: string;
  solto: boolean;
  tentativasContato: number;
  criadoEm: string;
  atualizadoEm: string;
}

export interface Cliente {
  id: string;
  empresa: string;
  comprador: string;
  telefone: string;
  email: string;
  cnpj: string;
  cidade: string;
  estado: string;
  materiais: Material[];
  condicaoPagamento: string;
  volumeMensal: number;
  ultimoPedido: string;
  ultimoContato: string;
  status: 'ativo' | 'inativo' | 'em_risco';
  analiseCredito: 'sim' | 'nao' | 'em_andamento' | 'informacoes_solicitadas' | 'reprovada';
  observacoes: string;
  responsavelId: string;
  recebeBag: boolean;
  recebeSacariaLisa: boolean;
  dataUltimaVisita: string;
  negociacaoAberta: boolean;
  negociacaoMaterial: string;
  negociacaoQuantidade: number;
  negociacaoPreco: number;
  negociacaoMotivoPerda: string;
  // Lista de itens da negociação (permite vários materiais por negociação).
  // Cada item guarda o preço que você passou e, opcionalmente, o preço que o cliente tem.
  negociacaoItens: NegociacaoItem[];
  criadoEm: string;
}

export interface NegociacaoItem {
  material: string;          // pode ser escrito livremente pelo vendedor
  quantidade: number;       // kg
  precoPassado: number;     // preço que você passou (R$/kg)
  precoCliente: number | null; // preço que o cliente tem (R$/kg) — opcional
  // origem, icms e ipi são opcionais mas úteis para a negociação.
  origem?: 'nacional' | 'importado' | '';
  icms?: number | null;     // % de ICMS do produto (opcional)
  ipi?: number | null;      // % de IPI do produto (opcional) — somado ao total
}

// Histórico de negociações resolvidas (aprovada / perdida), guardado no banco
// para ser compartilhado entre todos os usuários e dispositivos.
export interface NegociacaoHist {
  id: string;
  clienteId: string;
  empresa: string;
  vendedorId: string;
  data: string;            // YYYY-MM-DD
  status: 'aprovada' | 'perdida';
  material: string;
  quantidade: number;
  preco: number;          // valor total da negociação (qtd x preço passado somado)
  motivo: string;
  // Itens detalhados da negociação: cada material com a quantidade, o preço que
  // o vendedor passou (ofertou) e o preço que o cliente tinha (opcional).
  itens: NegociacaoItem[];
}

export type EmpresaVendida = 'Lord' | 'Azul Pack' | 'Pro Polímeros';

export const EMPRESAS_VENDIDA: EmpresaVendida[] = ['Lord', 'Azul Pack', 'Pro Polímeros'];

export interface Venda {
  id: string;
  leadId?: string;
  clienteId: string;
  clienteNome: string;
  empresaVendida?: EmpresaVendida;
  valorTotal: number;
  dataEmissao: string;
  dataEntrega: string;
  prazoPagamento: string;
  materiais: { material: Material; quantidade: number; valorKg?: number }[];
  totalKg: number;
  observacoes: string;
  arquivo?: string;
  vendedorId: string;
  criadoEm: string;
}

export interface Visita {
  id: string;
  empresa: string;
  diaSemana: string;
  data: string; // YYYY-MM-DD
  horario: string; // HH:MM
  endereco: string;
  cidade: string;
  contatoRecebimento: string;
  realizada: boolean;
  responsavelId: string;
  leadId?: string;
  criadoEm: string;
}

export interface RelatorioVendedor {
  userId: string;
  nome: string;
  reais: number;
  kg: number;
  leads: number;
  clientes: number;
  visitas: number;
  // dados do pipeline por vendedor
  identificado: number;
  aLigar: number;
  tentativaContato: number;
  emContato: number;
  informacoesRegistradas: number;
  vendasFechadas: number;
}

export interface RelatorioTopCliente {
  empresa: string;
  total: number;
  kg: number;
  vendedorNome: string;
}

export interface RelatorioPipeline {
  identificado: number;
  aLigar: number;
  tentativaContato: number;
  emContato: number;
  informacoesRegistradas: number;
  vendasFechadas: number;
  clientesNovos: number;
}

export interface RelatorioConversao {
  identificadoParaALigar: number;
  aLigarParaTentativa: number;
  tentativaParaEmContato: number;
  emContatoParaInformacoes: number;
  informacoesParaVenda: number;
}

export interface RelatorioMetas {
  metaReais: number;
  metaKg: number;
  metaVisitas: number;
  metaLeads: number;
  realizadoReais: number;
  realizadoKg: number;
  realizadoVisitas: number;
  realizadoLeads: number;
}

export interface RelatorioMetaVendedor {
  userId: string;
  nome: string;
  metaReais: number;
  metaKg: number;
  metaClientes: number;
  metaLeads: number;
  metaVisitas: number;
  metaCotacoes: number;
  realizadoReais: number;
  realizadoKg: number;
  realizadoClientes: number;
  realizadoLeads: number;
  realizadoVisitas: number;
  realizadoCotacoes: number;
}

export interface RelatorioGastoVendedor {
  userId: string;
  nome: string;
  totalGastos: number;
  gastos: {
    id: string;
    data: string;
    tipo_gasto: string;
    valor: number;
    observacao: string | null;
    comprovante_url: string | null;
    comprovante_nome: string | null;
  }[];
}

export interface Relatorio {
  id: string;
  mes: number;
  ano: number;
  geradoEm: string;
  faturamentoTotal: number;
  kgTotal: number;
  vendedores: RelatorioVendedor[];
  topClientes: RelatorioTopCliente[];
  pipeline: RelatorioPipeline;
  conversao: RelatorioConversao;
  metas: RelatorioMetas;
  metasPorVendedor?: RelatorioMetaVendedor[];
  gastosVendedores?: RelatorioGastoVendedor[];
  anexoUrl?: string;
  anexoNome?: string;
}

export interface Ferias {
  id: string;
  userId: string;
  tipo: 'fixas' | 'livre';
  dataInicio: string;
  dataFim: string;
  periodoNum: number;
  criadoEm: string;
}

export type ProspecacaoStatus = 'solta' | 'sem_cadastro' | 'inativa' | 'ativa';

export interface EmpresaProspecacao {
  id: string;
  usuarioId: string;
  nomeEmpresa: string;
  cnpj: string;
  site: string;
  telefone: string;
  ligou: boolean;
  naoAtendeu: boolean;
  tentativas: number;
  status: ProspecacaoStatus;
  criadoEm: string;
}

export type AnaliseCreditoStatus =
  | 'pendente'
  | 'em_analise'
  | 'aprovada'
  | 'reprovada'
  | 'informacoes_solicitadas';

export interface ArquivoAnalise {
  tipo: string;
  nome: string;
  url: string;
}

export interface AnaliseCredito {
  id: string;
  leadId: string | null;
  empresaNome: string;
  representanteId: string | null;
  representanteNome: string | null;
  status: AnaliseCreditoStatus;
  visitouCliente: boolean | null;
  relatoVisita: string;
  tipoInstalacao: 'propria' | 'alugada' | '';
  conheceuPor: string;
  clienteProcurou: boolean | null;
  limiteDesejado: number;
  condicaoPagamento: string;
  pedidoProvisionado: boolean | null;
  empresasFornecedoras: string;
  arquivos: ArquivoAnalise[];
  gestorId: string | null;
  gestorNome: string | null;
  observacaoGestor: string;
  limiteAprovado: number | null;
  condicaoAprovada: string;
  criadoEm: string;
  atualizadoEm: string;
}

export interface AppData {
  users: User[];
  metas: Meta[];
  metaEscritorio: MetaEscritorio[];
  leads: Lead[];
  clientes: Cliente[];
  vendas: Venda[];
  visitas: Visita[];
  relatorios: Relatorio[];
  ferias: Ferias[];
  negociacoesHist: NegociacaoHist[];
}
