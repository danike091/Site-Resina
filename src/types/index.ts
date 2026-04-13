export type UserRole = 'vendedor' | 'gestor' | 'admin';

export interface User {
  id: string;
  name: string;
  email: string;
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
  metaLigacoes: number;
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
  | 'primeiro_contato'
  | 'em_contato_comprador'
  | 'qualificado'
  | 'aguardando_retorno'
  | 'cotacao_enviada'
  | 'em_negociacao'
  | 'visita_marcada'
  | 'pedido_andamento'
  | 'cliente_ativo'
  | 'perdido';

export type Material =
  | 'PEBD'
  | 'PEBDL'
  | 'PEAD'
  | 'PP'
  | 'metaloceno'
  | 'reciclado'
  | 'alta_densidade'
  | 'baixa_densidade'
  | 'nylon'
  | 'EVA';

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
  analiseCredito: 'sim' | 'nao' | 'em_andamento';
  observacoes: string;
  ultimoContato: string;
  proximaAcao: string;
  dataRetorno: string;
  responsavelId: string;
  status: LeadStatus;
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
  analiseCredito: 'sim' | 'nao' | 'em_andamento';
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
  materiais: { material: Material; quantidade: number }[];
  totalKg: number;
  observacoes: string;
  arquivo?: string;
  vendedorId: string;
  criadoEm: string;
}

export interface Ligacao {
  id: string;
  vendedorId: string;
  data: string;
  clienteContato: string;
  resultado: string;
  proximaAcao: string;
}

export interface AppData {
  users: User[];
  metas: Meta[];
  metaEscritorio: MetaEscritorio[];
  leads: Lead[];
  clientes: Cliente[];
  vendas: Venda[];
  ligacoes: Ligacao[];
}
