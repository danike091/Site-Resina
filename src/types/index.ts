export type UserRole = 'vendedor' | 'gestor';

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
}

export type LeadStatus =
  | 'novo_lead'
  | 'ligar_novamente'
  | 'em_contato_comprador'
  | 'cotacao_enviada'
  | 'enviar_email'
  | 'visita_marcada'
  | 'cliente_ativo'
  | 'cliente_inativo'
  | 'perdido';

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
  criadoEm: string;
  atualizadoEm: string;
}

export interface Cliente {
  id: string;
  empresa: string;
  comprador: string;
  telefone: string;
  email: string;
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
  criadoEm: string;
}

export interface Venda {
  id: string;
  clienteId: string;
  clienteNome: string;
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
}

export interface RelatorioTopCliente {
  empresa: string;
  total: number;
  kg: number;
  vendedorNome: string;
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
}
