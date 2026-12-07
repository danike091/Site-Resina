import { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { montarRelatorioPessoal } from '@/lib/relatorio-pessoal';
import { User, AppData, Meta, MetaEscritorio, Lead, Cliente, Venda, Visita, Relatorio, RelatorioMetaVendedor, LeadStatus, Ferias, NegociacaoItem, NegociacaoHist } from '@/types';

// Extrai mês e ano diretamente da string "YYYY-MM-DD" sem usar new Date()
// (new Date("YYYY-MM-DD") interpreta como UTC e pode deslocar o mês por fuso horário)
function mesAno(dataStr: string): { mes: number; ano: number } {
  if (!dataStr) return { mes: 0, ano: 0 };
  const p = dataStr.split('T')[0].split('-');
  return { ano: parseInt(p[0]), mes: parseInt(p[1]) };
}
function isDoMes(dataStr: string, mes: number, ano: number): boolean {
  const { mes: m, ano: a } = mesAno(dataStr);
  return m === mes && a === ano;
}

// ─── Dados padrão (usados no primeiro boot e como fallback) ──────────────────

const defaultUsers: User[] = [
  { id: '1', name: 'Juan Hurtado',    username: 'juan.hurtado',    password: 'JHp2532009',    role: 'gestor'   },
  { id: '2', name: 'Miguel Conde',    username: 'miguel.conde',    password: 'miguel2026',    role: 'vendedor' },
  { id: '3', name: 'Gianluca Amaral', username: 'gian.luca',       password: 'gianluca1234',  role: 'vendedor' },
  { id: '4', name: 'Joaquim Ulson',   username: 'joaquim.ulson',   password: 'joaquim12@@',    role: 'vendedor' },
  { id: '5', name: 'Gabriel Visneski', username: 'gabriel.visneski', password: 'gabriel2sk@@', role: 'vendedor' },
  { id: '6', name: 'Dani Lobo',       username: 'dani.lobo',       password: 'dani2tt@',      role: 'vendedor' },
  { id: '7', name: 'Pedro Augusto',   username: 'pedro.augusto',   password: 'pedro12@@',     role: 'vendedor' },
  { id: '8', name: 'Rodrigo Galiano', username: 'rodrigo.galiano', password: 'rodrigoGestor@2026', role: 'gestor'   },
  { id: '9', name: 'Raphael Galiano', username: 'raphael.galiano', password: 'rapha@@124',    role: 'vendedor' },
  { id: '10', name: 'Fernando Externo', username: 'fernando.externo', password: 'fernandoextest12322', role: 'representante_externo' },
  { id: '11', name: 'Edi Silveira',     username: 'edi.silveira',    password: 'edi161126',          role: 'vendedor_restrito' },
];

const emptyAppData = (): AppData => ({
  users: defaultUsers,
  metas: [],
  metaEscritorio: [],
  leads: [],
  clientes: [],
  vendas: [],
  visitas: [],
  relatorios: [],
  ferias: [],
  negociacoesHist: [],
});

// ─── Helpers de conversão banco → app ────────────────────────────────────────

function dbLeadToApp(row: Record<string, unknown>): Lead {
  return {
    id: row.id as string,
    empresa: row.nome_empresa as string,
    cidade: (row.cidade as string) || '',
    estado: (row.estado as string) || 'SP',
    comprador: (row.nome_comprador as string) || '',
    telefone: (row.telefone as string) || '',
    email: (row.email as string) || '',
    cnpj: (row.cnpj as string) || '',
    materiais: ((row.materiais as string[]) || []) as import('@/types').Material[],
    condicaoPagamento: (row.condicao_pagamento as string) || '',
    volumeEstimado: Number(row.volume_estimado) || 0,
    clienteNovo: Boolean(row.cliente_novo),
    analiseCredito: (row.analise_credito as Lead['analiseCredito']) || 'nao',
    observacoes: (row.observacao as string) || '',
    proximaAcao: (row.proxima_acao as string) || '',
    dataRetorno: (row.data_retorno as string) || '',
    ultimoContato: (row.ultimo_contato as string) || '',
    responsavelId: (row.vendedor_responsavel as string) || '',
    status: (row.status as LeadStatus) || 'identificado',
    emailEnviado: Boolean(row.email_enviado),
    qualificado: Boolean(row.qualificado),
    vendaFechada: Boolean(row.venda_fechada),
    motivoPerda: (row.motivo_perda as string) || '',
    marcadoX: Boolean(row.marcado_x),
    motivoMarcacaoX: (row.motivo_marcacao_x as string) || '',
    solto: Boolean(row.solto),
    tentativasContato: Number(row.tentativas_contato) || 0,
    criadoEm: row.criado_em ? (row.criado_em as string).split('T')[0] : '',
    atualizadoEm: row.atualizado_em ? (row.atualizado_em as string).split('T')[0] : '',
  };
}

// Normaliza a lista de itens da negociação. Se vier vazia do banco, tenta
// reconstruir um único item a partir das colunas legadas (negociacao_material,
// negociacao_quantidade, negociacao_preco) para manter compatibilidade com
// negociações abertas antes dessa mudança.
function normalizarNegociacaoItens(raw: unknown, row: Record<string, unknown>): NegociacaoItem[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return (raw as NegociacaoItem[])
      .filter((it) => it && typeof it === 'object' && (it as NegociacaoItem).material)
      .map((it) => ({
        material: (it as NegociacaoItem).material,
        quantidade: Number((it as NegociacaoItem).quantidade) || 0,
        precoPassado: Number((it as NegociacaoItem).precoPassado) || 0,
        precoCliente:
          (it as NegociacaoItem).precoCliente == null
            ? null
            : Number((it as NegociacaoItem).precoCliente) || null,
        origem: (it as NegociacaoItem).origem || '',
        icms: (it as NegociacaoItem).icms == null ? null : Number((it as NegociacaoItem).icms) || null,
      }));
  }
  const material = (row.negociacao_material as string) || '';
  const quantidade = Number(row.negociacao_quantidade) || 0;
  const preco = Number(row.negociacao_preco) || 0;
  if (material) {
    return [{ material: material as NegociacaoItem['material'], quantidade, precoPassado: preco, precoCliente: null }];
  }
  return [];
}

function dbNegociacaoHistToApp(row: Record<string, unknown>): NegociacaoHist {
  const rawItens = row.itens as unknown;
  let itens: NegociacaoItem[] = [];
  if (Array.isArray(rawItens) && rawItens.length > 0) {
    itens = (rawItens as NegociacaoItem[])
      .filter((it) => it && typeof it === 'object' && (it as NegociacaoItem).material)
      .map((it) => ({
        material: (it as NegociacaoItem).material,
        quantidade: Number((it as NegociacaoItem).quantidade) || 0,
        precoPassado: Number((it as NegociacaoItem).precoPassado) || 0,
        precoCliente: (it as NegociacaoItem).precoCliente == null ? null : Number((it as NegociacaoItem).precoCliente) || null,
      }));
  }
  return {
    id: row.id as string,
    clienteId: (row.cliente_id as string) || '',
    empresa: (row.empresa as string) || '',
    vendedorId: (row.vendedor_id as string) || '',
    data: row.data ? String(row.data).split('T')[0] : '',
    status: ((row.status as string) === 'perdida' ? 'perdida' : 'aprovada'),
    material: (row.material as string) || '',
    quantidade: Number(row.quantidade) || 0,
    preco: Number(row.preco) || 0,
    motivo: (row.motivo as string) || '',
    itens,
  };
}

function dbClienteToApp(row: Record<string, unknown>): Cliente {
  return {
    id: row.id as string,
    empresa: row.nome_empresa as string,
    comprador: (row.nome_comprador as string) || '',
    telefone: (row.telefone as string) || '',
    email: (row.email as string) || '',
    cnpj: (row.cnpj as string) || '',
    cidade: (row.cidade as string) || '',
    estado: (row.estado as string) || '',
    materiais: ((row.materiais as string[]) || []) as import('@/types').Material[],
    condicaoPagamento: (row.condicao_pagamento as string) || '',
    volumeMensal: Number(row.volume_mensal) || 0,
    ultimoPedido: (row.ultimo_pedido as string) || '',
    ultimoContato: (row.ultimo_contato as string) || '',
    status: (row.status as Cliente['status']) || 'ativo',
    analiseCredito: (row.analise_credito as Cliente['analiseCredito']) || 'nao',
    observacoes: (row.observacoes as string) || '',
    responsavelId: (row.vendedor_responsavel as string) || '',
    recebeBag: Boolean(row.recebe_bag),
    recebeSacariaLisa: Boolean(row.recebe_sacaria_lisa),
    dataUltimaVisita: (row.data_ultima_visita as string) || '',
    negociacaoAberta: Boolean(row.negociacao_aberta),
    negociacaoMaterial: (row.negociacao_material as string) || '',
    negociacaoQuantidade: Number(row.negociacao_quantidade) || 0,
    negociacaoPreco: Number(row.negociacao_preco) || 0,
    negociacaoMotivoPerda: (row.negociacao_motivo_perda as string) || '',
    negociacaoItens: normalizarNegociacaoItens(row.negociacao_itens as unknown, row),
    criadoEm: row.data_criacao
      ? (row.data_criacao as string).split('T')[0]
      : row.created_at
        ? (row.created_at as string).split('T')[0]
        : '',
  };
}

function dbVendaToApp(row: Record<string, unknown>): Venda {
  return {
    id: row.id as string,
    clienteId: (row.cliente_id as string) || '',
    clienteNome: row.empresa as string,
    empresaVendida: (row.empresa_vendida as Venda['empresaVendida']) || 'Lord',
    valorTotal: Number(row.valor_total) || 0,
    dataEmissao: (row.data_emissao as string) || '',
    dataEntrega: (row.data_entrega as string) || '',
    prazoPagamento: (row.prazo_pagamento as string) || '',
    materiais: (row.materiais as Venda['materiais']) || [],
    totalKg: Number(row.quantidade_kg) || 0,
    observacoes: (row.observacoes as string) || '',
    arquivo: (row.arquivo_pedido as string) || undefined,
    vendedorId: (row.vendedor as string) || '',
    criadoEm: row.criado_em ? (row.criado_em as string).split('T')[0] : '',
  };
}

function dbVisitaToApp(row: Record<string, unknown>): Visita {
  return {
    id: row.id as string,
    empresa: row.empresa as string,
    diaSemana: (row.dia_semana as string) || '',
    data: (row.data_visita as string) || '',
    horario: (row.horario as string) || '',
    endereco: (row.endereco as string) || '',
    cidade: (row.cidade as string) || '',
    contatoRecebimento: (row.nome_contato as string) || '',
    realizada: row.status_visita === 'realizada',
    responsavelId: (row.vendedor as string) || '',
    leadId: (row.lead_id as string) || undefined,
    criadoEm: row.criado_em ? (row.criado_em as string).split('T')[0] : '',
  };
}

function dbMetaToApp(row: Record<string, unknown>): Meta {
  return {
    userId: row.vendedor as string,
    month: Number(row.mes),
    year: Number(row.ano),
    metaReais: Number(row.meta_valor) || 0,
    metaKg: Number(row.meta_kg) || 0,
    metaClientes: Number(row.meta_clientes) || 0,
    metaLeads: Number(row.meta_leads) || 0,
    metaVisitas: Number(row.meta_visitas) || 0,
    metaCotacoes: Number(row.meta_cotacoes) || 0,
  };
}

function dbMetaEscToApp(row: Record<string, unknown>): MetaEscritorio {
  return {
    month: Number(row.mes),
    year: Number(row.ano),
    metaReais: Number(row.meta_valor) || 0,
    metaKg: Number(row.meta_kg) || 0,
    metaClientes: Number(row.meta_clientes) || 0,
    metaLeads: Number(row.meta_leads) || 0,
    metaVisitas: Number(row.meta_visitas) || 0,
    metaCotacoes: Number(row.meta_cotacoes) || 0,
  };
}

function dbFeriasToApp(row: Record<string, unknown>): Ferias {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    tipo: row.tipo as 'fixas' | 'livre',
    dataInicio: (row.data_inicio as string) || '',
    dataFim: (row.data_fim as string) || '',
    periodoNum: Number(row.periodo_num) || 1,
    criadoEm: row.criado_em ? (row.criado_em as string).split('T')[0] : '',
  };
}

const PIPELINE_VAZIO = { identificado: 0, aLigar: 0, tentativaContato: 0, emContato: 0, informacoesRegistradas: 0, vendasFechadas: 0, clientesNovos: 0 };
const CONVERSAO_VAZIA = { identificadoParaALigar: 0, aLigarParaTentativa: 0, tentativaParaEmContato: 0, emContatoParaInformacoes: 0, informacoesParaVenda: 0 };
const METAS_VAZIAS = { metaReais: 0, metaKg: 0, metaVisitas: 0, metaLeads: 0, realizadoReais: 0, realizadoKg: 0, realizadoVisitas: 0, realizadoLeads: 0 };

function dbRelatorioToApp(row: Record<string, unknown>): Relatorio {
  return {
    id: row.id as string,
    mes: row.mes as number,
    ano: row.ano as number,
    geradoEm: (row.gerado_em as string) || '',
    faturamentoTotal: Number(row.faturamento_total) || 0,
    kgTotal: Number(row.kg_total) || 0,
    vendedores: (row.vendedores as Relatorio['vendedores']) || [],
    topClientes: (row.top_clientes as Relatorio['topClientes']) || [],
    pipeline: (row.pipeline as Relatorio['pipeline']) || PIPELINE_VAZIO,
    conversao: (row.conversao as Relatorio['conversao']) || CONVERSAO_VAZIA,
    metas: (row.metas as Relatorio['metas']) || METAS_VAZIAS,
    metasPorVendedor: (row.metas_por_vendedor as Relatorio['metasPorVendedor']) || undefined,
    gastosVendedores: (row.gastos_vendedores as Relatorio['gastosVendedores']) || undefined,
    anexoUrl: (row.anexo_url as string) || undefined,
    anexoNome: (row.anexo_nome as string) || undefined,
  };
}

// ─── Context types ────────────────────────────────────────────────────────────

interface AppContextType {
  data: AppData;
  currentUser: User | null;
  loading: boolean;
  loadError: string | null;
  tableErrors: Record<string, string>;
  reload: () => Promise<void>;
  metaQualificadosSemana: number;
  updateMetaQualificadosSemana: (valor: number) => Promise<void>;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  addLead: (lead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>) => Promise<Lead | null>;
  updateLead: (id: string, lead: Partial<Lead>, atualizarData?: boolean) => Promise<void>;
  deleteLead: (id: string) => Promise<void>;
  addCliente: (cliente: Omit<Cliente, 'id' | 'criadoEm'>) => Promise<void>;
  updateCliente: (id: string, cliente: Partial<Cliente>) => Promise<void>;
  deleteCliente: (id: string) => Promise<void>;
  promoverLeadParaCliente: (lead: Lead) => Promise<void>;
  rebaixarClienteParaLead: (cliente: Cliente) => Promise<void>;
  addVenda: (venda: Omit<Venda, 'id' | 'criadoEm'>, arquivo?: File) => Promise<void>;
  deleteVenda: (id: string) => Promise<void>;
  updateVenda: (id: string, venda: Partial<Omit<Venda, 'id' | 'criadoEm'>>, arquivo?: File) => Promise<void>;
  updateMeta: (meta: Meta) => Promise<void>;
  updateMetaEscritorio: (meta: MetaEscritorio) => Promise<void>;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (id: string, user: Partial<User>) => void;
  deleteUser: (id: string) => void;
  getVendasByUser: (userId: string) => Venda[];
  getMetaByUser: (userId: string, month: number, year: number) => Meta | undefined;
  getTotalVendidoReais: (userId: string, month: number, year: number) => number;
  getTotalVendidoKg: (userId: string, month: number, year: number) => number;
  addVisita: (visita: Omit<Visita, 'id' | 'criadoEm'>) => Promise<void>;
  updateVisita: (id: string, visita: Partial<Visita>) => Promise<void>;
  deleteVisita: (id: string) => Promise<void>;
  gerarRelatorio: (mes: number, ano: number) => Promise<void>;
  setAnexoRelatorio: (relId: string, anexoUrl: string | null, anexoNome: string | null) => Promise<boolean>;
  forcarResetMes: (mes: number, ano: number) => Promise<void>;
  saveFerias: (userId: string, periodos: { inicio: string; fim: string }[]) => Promise<void>;
  registrarNegociacao: (entry: Omit<NegociacaoHist, 'id'>) => Promise<void>;
  updateNegociacaoHist: (id: string, entry: Partial<Omit<NegociacaoHist, 'id'>>) => Promise<void>;
  deleteNegociacaoHist: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | null>(null);

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(emptyAppData());
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tableErrors, setTableErrors] = useState<Record<string, string>>({});
  const [metaQualificadosSemana, setMetaQualificadosSemana] = useState(25);

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('blueresin_user');
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  });

  // ── Carrega todos os dados do banco ──────────────────────────────────────
  const loadAll = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    setTableErrors({});
    try {
      // Busca todas as tabelas. Cada chamada resolve (com .error em caso de
      // falha por tabela), então o app carrega o que conseguir e só falha
      // totalmente se a rede cair por completo.
      const buscarTudo = async () => {
        const r = {
          leads:        await supabase.from('leads').select('*').order('criado_em', { ascending: false }),
          clientes:     await supabase.from('clientes').select('*').order('data_criacao', { ascending: false }),
          vendas:       await supabase.from('vendas').select('*').order('criado_em', { ascending: false }),
          visitas:      await supabase.from('visitas').select('*').order('data_visita', { ascending: true }),
          metas:        await supabase.from('metas').select('*'),
          metaEsc:      await supabase.from('meta_escritorio').select('*'),
          relatorios:   await supabase.from('relatorios').select('*').order('ano', { ascending: false }),
          configs:      await supabase.from('configuracoes').select('*'),
          feriasRes:    await supabase.from('ferias').select('*').order('data_inicio', { ascending: true }),
          negHist:      await supabase.from('negociacoes_hist').select('*').order('data', { ascending: true }),
        };
        const todasFalharam = Object.values(r)
          .every(x => x.error && /Load failed|Failed to fetch|NetworkError|fetch|Network request failed/i.test(x.error.message));
        if (todasFalharam) throw new Error('NETWORK');
        return r;
      };

      let resultado;
      let ultimoErro: unknown;
      for (let tentativa = 0; tentativa < 3; tentativa++) {
        try { resultado = await buscarTudo(); break; }
        catch (e) {
          ultimoErro = e;
          if (tentativa < 2) await new Promise(r => setTimeout(r, 1200 * (tentativa + 1)));
        }
      }
      if (!resultado) throw ultimoErro;
      const { leads, clientes, vendas, visitas, metas, metaEsc, relatorios, configs, feriasRes, negHist } = resultado;

      // Mapa de erros por tabela (para o painel de diagnóstico)
      const errs: Record<string, string> = {};
      const map: Record<string, { error: { message: string } | null; data: unknown[] | null }> = {
        leads, clientes, vendas, visitas, metas, metaEsc, relatorios, configs, feriasRes, negHist,
      };
      const nomes: Record<keyof typeof map, string> = {
        leads: 'leads', clientes: 'clientes', vendas: 'vendas', visitas: 'visitas',
        metas: 'metas', metaEsc: 'meta_escritorio', relatorios: 'relatorios', configs: 'configuracoes',
        feriasRes: 'ferias', negHist: 'negociacoes_hist',
      };
      for (const k of Object.keys(map) as (keyof typeof map)[]) {
        if (map[k].error) errs[nomes[k]] = map[k].error!.message;
      }

      if (Object.keys(errs).length > 0) {
        console.error('Erros ao carregar tabelas:', errs);
        setTableErrors(errs);
        setLoadError(Object.entries(errs).map(([t, m]) => `${t}: ${m}`).join(' | '));
        // Só dispara toast de rede se TODAS as tabelas falharam por rede.
        const todasRede = Object.values(errs).every(m =>
          /Load failed|Failed to fetch|NetworkError|Network request failed/i.test(m));
        if (todasRede) {
          toast.error('Sem conexão com o banco de dados (falha de rede).');
        } else {
          // Algumas tabelas falharam (ex.: tabela inexistente). Não assusta o
          // usuário com toast — o painel de diagnóstico mostra o detalhe.
          console.warn('Tabelas com erro (parcial):', errs);
        }
      } else {
        setLoadError(null);
        setTableErrors({});
      }

      // Carrega configurações
      if (configs.data) {
        const cfgMeta = configs.data.find((c: Record<string, unknown>) => c.chave === 'meta_qualificados_semana');
        if (cfgMeta) setMetaQualificadosSemana(Number(cfgMeta.valor) || 25);
      }

      // Sincroniza usuários padrão no banco (sem sobrescrever existentes)
      await syncDefaultUsers();

      // Marcar automaticamente como realizadas visitas cuja data/hora já passou
      const hoje = new Date();
      const visitasCarregadas = (visitas.data || []).map(r => dbVisitaToApp(r as Record<string, unknown>));
      const visitasPendentesPassadas = visitasCarregadas.filter(v => {
        if (v.realizada) return false;
        const dataHoraVisita = new Date(v.data + 'T' + (v.horario || '23:59') + ':59');
        return dataHoraVisita < hoje;
      });

      if (visitasPendentesPassadas.length > 0) {
        const ids = visitasPendentesPassadas.map(v => v.id);
        await supabase
          .from('visitas')
          .update({ status_visita: 'realizada' })
          .in('id', ids);
        visitasPendentesPassadas.forEach(v => { v.realizada = true; });
      }

      setData(prev => ({
        ...prev,
        leads:          (leads.data || []).map(r => dbLeadToApp(r as Record<string, unknown>)),
        clientes:       (clientes.data || []).map(r => dbClienteToApp(r as Record<string, unknown>)),
        vendas:         (vendas.data || []).map(r => dbVendaToApp(r as Record<string, unknown>)),
        visitas:        visitasCarregadas,
        metas:          (metas.data || []).map(r => dbMetaToApp(r as Record<string, unknown>)),
        metaEscritorio: (metaEsc.data || []).map(r => dbMetaEscToApp(r as Record<string, unknown>)),
        relatorios:     (relatorios.data || []).map(r => dbRelatorioToApp(r as Record<string, unknown>)),
        ferias:         (feriasRes.data || []).map(r => dbFeriasToApp(r as Record<string, unknown>)),
        negociacoesHist: (negHist.data || []).map(r => dbNegociacaoHistToApp(r as Record<string, unknown>)),
      }));
    } catch (err) {
      console.error('Erro ao carregar dados:', err);
      const msg = err instanceof Error ? err.message : String(err);
      const amigavel = /NETWORK|Load failed|Failed to fetch|NetworkError/i.test(msg)
        ? 'Não foi possível conectar ao banco de dados (falha de rede). Verifique sua internet e tente novamente — o servidor do banco pode estar reiniciando.'
        : msg;
      setLoadError(amigavel);
      toast.error('Erro ao carregar dados do servidor');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // ── Reset mensal automático (executa para qualquer mês anterior sem reset registrado) ──
  // Reinicia (apaga): visitas realizadas/passadas do mês anterior, metas do mês anterior,
  //                   meta do escritório e gastos do mês anterior.
  // PRESERVA SEMPRE: vendas (histórico permanente da empresa — NUNCA apagadas),
  //                  leads, relatórios e visitas com data futura.
  // Gera relatório automaticamente antes de reiniciar, se ainda não foi gerado.
  useEffect(() => {
    if (loading) return; // aguarda dados carregarem

    async function executarReset(mesAlvo: number, anoAlvo: number) {
      const agora = new Date();
      const hojeISO = agora.toISOString().split('T')[0];

      console.log(`[Reset Mensal] Iniciando reset de ${mesAlvo}/${anoAlvo}...`);

      // 0. Gerar relatório DEFINITIVO do mês alvo. Regenera sempre (sobrescreve
      //    o preview do dia 28) para incluir TODAS as vendas do mês, inclusive
      //    as registradas nos dias 29 a 31. As vendas não são apagadas, então
      //    o recálculo aqui é completo e correto.
      await gerarRelatorio(mesAlvo, anoAlvo);
      console.log(`[Reset Mensal] Relatório definitivo de ${mesAlvo}/${anoAlvo} gerado.`);

      // 0.5. Enviar relatórios individuais do mês alvo ANTES de limpar os dados
      // (cada vendedor receberá o snapshot do seu desempenho do mês que está fechando)
      await enviarRelatoriosIndividuais(mesAlvo, anoAlvo);

      // 1. VENDAS — NÃO apagamos mais os pedidos. Eles são o histórico permanente da empresa
      //    (a aba Empresas e os relatórios precisam de todos os meses). O histórico é preservado.

      // 2. Apagar VISITAS do mês alvo que já passaram (data_visita <= hoje)
      await supabase
        .from('visitas')
        .delete()
        .lte('data_visita', hojeISO)
        .gte('data_visita', `${anoAlvo}-${String(mesAlvo).padStart(2, '0')}-01`)
        .lt('data_visita',
          mesAlvo === 12
            ? `${anoAlvo + 1}-01-01`
            : `${anoAlvo}-${String(mesAlvo + 1).padStart(2, '0')}-01`
        );

      // 3. Apagar METAS individuais do mês alvo
      await supabase
        .from('metas')
        .delete()
        .eq('mes', mesAlvo)
        .eq('ano', anoAlvo);

      // 4. Apagar META DO ESCRITÓRIO do mês alvo
      await supabase
        .from('meta_escritorio')
        .delete()
        .eq('mes', mesAlvo)
        .eq('ano', anoAlvo);

      // 5. Apagar GASTOS DOS VENDEDORES do mês alvo
      await supabase
        .from('gastos_vendedor')
        .delete()
        .gte('data', `${anoAlvo}-${String(mesAlvo).padStart(2, '0')}-01`)
        .lt('data',
          mesAlvo === 12
            ? `${anoAlvo + 1}-01-01`
            : `${anoAlvo}-${String(mesAlvo + 1).padStart(2, '0')}-01`
        );

      // 7. Registrar no log (idempotência — UNIQUE impede duplicatas)
      await supabase
        .from('reset_log')
        .insert({ mes: mesAlvo, ano: anoAlvo });

      console.log(`[Reset Mensal] Reset de ${mesAlvo}/${anoAlvo} concluído.`);
      toast.success(`Relatório de ${mesAlvo}/${anoAlvo} gerado. Metas e visitas do mês foram reiniciadas — suas vendas e todo o histórico continuam salvos.`);

      // Recarrega todos os dados após o reset
      await loadAll();
    }

    async function verificarResetMensal() {
      // Horário atual em Brasília (UTC-3)
      const agora = new Date();
      const brasiliaOffset = -3 * 60;
      const utcMs = agora.getTime() + agora.getTimezoneOffset() * 60000;
      const brasiliaDate = new Date(utcMs + brasiliaOffset * 60000);

      const diaBR  = brasiliaDate.getDate();
      const mesBR  = brasiliaDate.getMonth() + 1;
      const anoBR  = brasiliaDate.getFullYear();

      // ── Preview do mês corrente (nos últimos dias do mês) ───────────────────
      // Gera a prévia do relatório do mês corrente bem no final do mês, calculando
      // o último dia de forma dinâmica (meses têm 28, 30 ou 31 dias). Assim todos
      // os pedidos registrados nos dias 29, 30 e 31 entram no relatório pessoal.
      // Inicia 3 dias antes do último dia para garantir a regeneração mesmo que
      // o app não seja aberto exatamente no último dia.
      const ultimoDiaDoMes = new Date(anoBR, mesBR, 0).getDate(); // ex.: fev→28, abr→30, jan→31
      const inicioPreview = Math.max(1, ultimoDiaDoMes - 2);
      if (diaBR >= inicioPreview) {
        console.log(`[Relatório Final do Mês] Atualizando preview de ${mesBR}/${anoBR} (dia ${diaBR}, último dia ${ultimoDiaDoMes})...`);
        await gerarRelatorio(mesBR, anoBR);
        // Atualiza também os relatórios individuais do mês corrente (preview)
        await enviarRelatoriosIndividuais(mesBR, anoBR);
      }

      // ── Reset do mês anterior (acontece a partir do dia 1 do mês seguinte) ──
      const mesAlvo = mesBR === 1 ? 12 : mesBR - 1;
      const anoAlvo = mesBR === 1 ? anoBR - 1 : anoBR;

      const { data: logRow } = await supabase
        .from('reset_log')
        .select('id')
        .eq('mes', mesAlvo)
        .eq('ano', anoAlvo)
        .maybeSingle();

      if (logRow) return; // já executado este ciclo

      await executarReset(mesAlvo, anoAlvo);
    }

    verificarResetMensal().catch(err => console.error('[Reset Mensal] Erro:', err));
  }, [loading, loadAll]);

  // ── Sync usuários padrão ─────────────────────────────────────────────────
  async function syncDefaultUsers() {
    // Garante que os usuários padrão existam no banco
    for (const u of defaultUsers) {
      await supabase.from('users').upsert(
        { id: u.id, name: u.name, username: u.username, role: u.role },
        { onConflict: 'id' }
      );
    }
    // Carrega todos os usuários do banco
    const { data: dbUsers } = await supabase.from('users').select('*');
    if (dbUsers && dbUsers.length > 0) {
      const appUsers: User[] = dbUsers.map(u => ({
        id: u.id,
        name: u.name,
        username: u.username,
        password: defaultUsers.find(d => d.id === u.id)?.password || 'senha123',
        role: u.role as User['role'],
        avatar: u.avatar || undefined,
      }));
      setData(prev => ({ ...prev, users: appUsers }));
    }
  }


  // ─── Auth ─────────────────────────────────────────────────────────────────
  const login = (username: string, password: string): boolean => {
    const user = data.users.find(u => u.username === username && u.password === password);
    if (user) {
      setCurrentUser(user);
      localStorage.setItem('blueresin_user', JSON.stringify(user));
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem('blueresin_user');
  };

  // ─── Users (locais — sem tabela de auth por ora) ──────────────────────────
  const addUser = (user: Omit<User, 'id'>) => {
    const newUser: User = { ...user, id: Math.random().toString(36).substr(2, 9) };
    setData(d => ({ ...d, users: [...d.users, newUser] }));
    supabase.from('users').insert({ id: newUser.id, name: newUser.name, username: newUser.username, role: newUser.role });
  };

  const updateUser = (id: string, user: Partial<User>) => {
    setData(d => {
      const updated = { ...d, users: d.users.map(u => u.id === id ? { ...u, ...user } : u) };
      if (currentUser?.id === id) {
        const u = updated.users.find(u => u.id === id);
        if (u) { setCurrentUser(u); localStorage.setItem('blueresin_user', JSON.stringify(u)); }
      }
      return updated;
    });
    supabase.from('users').update({ name: user.name, role: user.role, avatar: user.avatar ?? null }).eq('id', id);
  };

  const deleteUser = (id: string) => {
    setData(d => ({ ...d, users: d.users.filter(u => u.id !== id) }));
    supabase.from('users').delete().eq('id', id);
  };

  // ─── Leads ────────────────────────────────────────────────────────────────
  const addLead = async (lead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>) => {
    const { data: row, error } = await supabase.from('leads').insert({
      nome_empresa: lead.empresa,
      status: lead.status,
      cidade: lead.cidade,
      estado: lead.estado,
      nome_comprador: lead.comprador,
      telefone: lead.telefone,
      email: lead.email,
      cnpj: lead.cnpj || null,
      materiais: lead.materiais,
      condicao_pagamento: lead.condicaoPagamento,
      volume_estimado: lead.volumeEstimado,
      cliente_novo: lead.clienteNovo,
      analise_credito: lead.analiseCredito,
      observacao: lead.observacoes,
      proxima_acao: lead.proximaAcao,
      data_retorno: lead.dataRetorno || null,
      ultimo_contato: lead.ultimoContato || null,
      vendedor_responsavel: lead.responsavelId || null,
      email_enviado: lead.emailEnviado ?? false,
      qualificado: lead.qualificado ?? false,
      venda_fechada: lead.vendaFechada ?? false,
      marcado_x: lead.marcadoX ?? false,
      motivo_marcacao_x: lead.motivoMarcacaoX || null,
      solto: lead.solto ?? false,
      tentativas_contato: lead.tentativasContato ?? 0,
    }).select().single();
    if (error) { console.error('Erro addLead:', error); toast.error('Erro ao criar lead: ' + error.message); return null; }
    const novoLead = dbLeadToApp(row as Record<string, unknown>);
    setData(d => ({ ...d, leads: [novoLead, ...d.leads] }));
    // Registrar criação no histórico
    await supabase.from('lead_history').insert({
      lead_id: novoLead.id,
      status_de: null,
      status_para: novoLead.status,
      vendedor: novoLead.responsavelId || null,
      empresa: novoLead.empresa,
    });
    return novoLead;
  };

  const updateLead = async (id: string, lead: Partial<Lead>, atualizarData: boolean = true) => {
    const update: Record<string, unknown> = {};
    if (lead.empresa !== undefined)         update.nome_empresa = lead.empresa;
    if (lead.status !== undefined)          update.status = lead.status;
    if (lead.cidade !== undefined)          update.cidade = lead.cidade;
    if (lead.estado !== undefined)          update.estado = lead.estado;
    if (lead.comprador !== undefined)       update.nome_comprador = lead.comprador;
    if (lead.telefone !== undefined)        update.telefone = lead.telefone;
    if (lead.email !== undefined)           update.email = lead.email;
    if (lead.cnpj !== undefined)            update.cnpj = lead.cnpj || null;
    if (lead.materiais !== undefined)       update.materiais = lead.materiais;
    if (lead.condicaoPagamento !== undefined) update.condicao_pagamento = lead.condicaoPagamento;
    if (lead.volumeEstimado !== undefined)  update.volume_estimado = lead.volumeEstimado;
    if (lead.clienteNovo !== undefined)     update.cliente_novo = lead.clienteNovo;
    if (lead.analiseCredito !== undefined)  update.analise_credito = lead.analiseCredito;
    if (lead.observacoes !== undefined)     update.observacao = lead.observacoes;
    if (lead.proximaAcao !== undefined)     update.proxima_acao = lead.proximaAcao;
    if (lead.dataRetorno !== undefined)     update.data_retorno = lead.dataRetorno || null;
    if (lead.ultimoContato !== undefined)   update.ultimo_contato = lead.ultimoContato || null;
    if (lead.responsavelId !== undefined)   update.vendedor_responsavel = lead.responsavelId || null;
    if (lead.emailEnviado !== undefined)    update.email_enviado = lead.emailEnviado;
    if (lead.qualificado !== undefined)     update.qualificado = lead.qualificado;
    if (lead.vendaFechada !== undefined)    update.venda_fechada = lead.vendaFechada;
    if (lead.motivoPerda !== undefined)     update.motivo_perda = lead.motivoPerda || null;
    if (lead.marcadoX !== undefined)       update.marcado_x = lead.marcadoX;
    if (lead.motivoMarcacaoX !== undefined) update.motivo_marcacao_x = lead.motivoMarcacaoX || null;
    if (lead.solto !== undefined)          update.solto = lead.solto;
    if (lead.tentativasContato !== undefined) update.tentativas_contato = lead.tentativasContato;

    // Se mudou de status, registrar no histórico ANTES de atualizar localmente
    if (lead.status !== undefined) {
      const leadAtual = data.leads.find(l => l.id === id);
      if (leadAtual && leadAtual.status !== lead.status) {
        await supabase.from('lead_history').insert({
          lead_id: id,
          status_de: leadAtual.status,
          status_para: lead.status,
          vendedor: lead.responsavelId ?? leadAtual.responsavelId ?? null,
          empresa: lead.empresa ?? leadAtual.empresa,
        });
      }
    }

    // Otimista: atualiza local imediatamente
    // Só atualiza atualizadoEm quando atualizarData=true (primeira vez na coluna qualificado ou outros movimentos)
    const hoje = new Date().toISOString().split('T')[0];
    setData(d => ({
      ...d,
      leads: d.leads.map(l =>
        l.id === id
          ? { ...l, ...lead, ...(atualizarData ? { atualizadoEm: hoje } : {}) }
          : l
      ),
    }));

    if (atualizarData) update.atualizado_em = hoje;

    const { error } = await supabase.from('leads').update(update).eq('id', id);
    if (error) { toast.error('Erro ao atualizar lead'); loadAll(); }
  };

  const deleteLead = async (id: string) => {
    setData(d => ({ ...d, leads: d.leads.filter(l => l.id !== id) }));
    const { error } = await supabase.from('leads').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir lead'); loadAll(); }
  };

  // ─── Clientes ─────────────────────────────────────────────────────────────
  const addCliente = async (cliente: Omit<Cliente, 'id' | 'criadoEm'>) => {
    const { data: row, error } = await supabase.from('clientes').insert({
      nome_empresa: cliente.empresa,
      cidade: cliente.cidade,
      estado: cliente.estado,
      nome_comprador: cliente.comprador,
      telefone: cliente.telefone,
      email: cliente.email,
      cnpj: cliente.cnpj || null,
      materiais: cliente.materiais,
      condicao_pagamento: cliente.condicaoPagamento,
      volume_mensal: cliente.volumeMensal,
      ultimo_pedido: cliente.ultimoPedido || null,
      ultimo_contato: cliente.ultimoContato || null,
      status: cliente.status,
      analise_credito: cliente.analiseCredito,
      observacoes: cliente.observacoes,
      data_criacao: new Date().toISOString(),
      vendedor_responsavel: cliente.responsavelId || null,
      recebe_bag: cliente.recebeBag ?? false,
      recebe_sacaria_lisa: cliente.recebeSacariaLisa ?? false,
      data_ultima_visita: cliente.dataUltimaVisita || null,
      negociacao_aberta: cliente.negociacaoAberta ?? false,
      negociacao_material: cliente.negociacaoMaterial || null,
      negociacao_quantidade: cliente.negociacaoQuantidade ?? 0,
      negociacao_preco: cliente.negociacaoPreco ?? 0,
      negociacao_motivo_perda: cliente.negociacaoMotivoPerda || null,
      negociacao_itens: cliente.negociacaoItens || [],
    }).select().single();
    if (error) { console.error('Erro addCliente:', error); toast.error('Erro ao criar cliente: ' + error.message); return; }
    setData(d => ({ ...d, clientes: [dbClienteToApp(row as Record<string, unknown>), ...d.clientes] }));
  };

  const updateCliente = async (id: string, cliente: Partial<Cliente>) => {
    const update: Record<string, unknown> = {};
    if (cliente.empresa !== undefined)          update.nome_empresa = cliente.empresa;
    if (cliente.cidade !== undefined)            update.cidade = cliente.cidade;
    if (cliente.estado !== undefined)            update.estado = cliente.estado;
    if (cliente.comprador !== undefined)         update.nome_comprador = cliente.comprador;
    if (cliente.telefone !== undefined)          update.telefone = cliente.telefone;
    if (cliente.email !== undefined)             update.email = cliente.email;
    if (cliente.cnpj !== undefined)               update.cnpj = cliente.cnpj || null;
    if (cliente.materiais !== undefined)         update.materiais = cliente.materiais;
    if (cliente.condicaoPagamento !== undefined) update.condicao_pagamento = cliente.condicaoPagamento;
    if (cliente.volumeMensal !== undefined)      update.volume_mensal = cliente.volumeMensal;
    if (cliente.ultimoPedido !== undefined)      update.ultimo_pedido = cliente.ultimoPedido || null;
    if (cliente.ultimoContato !== undefined)     update.ultimo_contato = cliente.ultimoContato || null;
    if (cliente.status !== undefined)            update.status = cliente.status;
    if (cliente.analiseCredito !== undefined)    update.analise_credito = cliente.analiseCredito;
    if (cliente.observacoes !== undefined)       update.observacoes = cliente.observacoes;
    if (cliente.responsavelId !== undefined)     update.vendedor_responsavel = cliente.responsavelId || null;
    if (cliente.recebeBag !== undefined)          update.recebe_bag = cliente.recebeBag;
    if (cliente.recebeSacariaLisa !== undefined)  update.recebe_sacaria_lisa = cliente.recebeSacariaLisa;
    if (cliente.dataUltimaVisita !== undefined)   update.data_ultima_visita = cliente.dataUltimaVisita || null;
    if (cliente.negociacaoAberta !== undefined)          update.negociacao_aberta = cliente.negociacaoAberta;
    if (cliente.negociacaoMaterial !== undefined)         update.negociacao_material = cliente.negociacaoMaterial || null;
    if (cliente.negociacaoQuantidade !== undefined)      update.negociacao_quantidade = cliente.negociacaoQuantidade;
    if (cliente.negociacaoPreco !== undefined)            update.negociacao_preco = cliente.negociacaoPreco;
    if (cliente.negociacaoMotivoPerda !== undefined)      update.negociacao_motivo_perda = cliente.negociacaoMotivoPerda || null;
    if (cliente.negociacaoItens !== undefined)            update.negociacao_itens = cliente.negociacaoItens || [];

    setData(d => ({ ...d, clientes: d.clientes.map(c => c.id === id ? { ...c, ...cliente } : c) }));
    const { error } = await supabase.from('clientes').update(update).eq('id', id);
    if (error) { toast.error('Erro ao atualizar cliente'); loadAll(); }
  };

  // Promove um lead para a base de clientes (quando chega em "Informações registradas"
  // ou quando registra uma venda). Não duplica: se já existe um cliente com o mesmo
  // nome de empresa, apenas atualiza o responsável e o último pedido.
  const promoverLeadParaCliente = async (lead: Lead) => {
    const nome = (lead.empresa || '').trim();
    if (!nome) return;
    const existente = data.clientes.find(c => c.empresa.toLowerCase().trim() === nome.toLowerCase());
    if (existente) {
      const patch: Partial<Cliente> = {
        responsavelId: lead.responsavelId || existente.responsavelId,
        ultimoPedido: lead.ultimoContato || existente.ultimoPedido,
        observacoes: lead.observacoes || existente.observacoes,
      };
      const update: Record<string, unknown> = {
        vendedor_responsavel: lead.responsavelId || existente.responsavelId || null,
        ultimo_pedido: lead.ultimoContato || existente.ultimoPedido || null,
        observacoes: lead.observacoes || existente.observacoes || '',
      };
      setData(d => ({ ...d, clientes: d.clientes.map(c => c.id === existente.id ? { ...c, ...patch } : c) }));
      await supabase.from('clientes').update(update).eq('id', existente.id);
      return;
    }
    const { data: row, error } = await supabase.from('clientes').insert({
      nome_empresa: lead.empresa,
      cidade: lead.cidade || '',
      estado: lead.estado || '',
      nome_comprador: lead.comprador || '',
      telefone: lead.telefone || '',
      email: lead.email || '',
      cnpj: lead.cnpj || '',
      materiais: lead.materiais || [],
      condicao_pagamento: lead.condicaoPagamento || '',
      volume_mensal: lead.volumeEstimado || 0,
      ultimo_pedido: lead.ultimoContato || null,
      ultimo_contato: lead.ultimoContato || null,
      status: 'ativo',
      analise_credito: lead.analiseCredito || 'nao',
      observacoes: lead.observacoes || '',
      vendedor_responsavel: lead.responsavelId || null,
      data_criacao: new Date().toISOString(),
    }).select().single();
    if (error) { console.error('Erro promoverLeadParaCliente:', error); return; }
    setData(d => ({ ...d, clientes: [dbClienteToApp(row as Record<string, unknown>), ...d.clientes] }));
  };

  // Exclui um cliente (remove do quadro de Clientes).
  const deleteCliente = async (id: string) => {
    setData(d => ({ ...d, clientes: d.clientes.filter(c => c.id !== id) }));
    const { error } = await supabase.from('clientes').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir cliente'); loadAll(); }
  };

  // Rebaixa um cliente de volta para o quadro de Leads, direto na coluna "Em contato".
  // Recria um lead com os dados do cliente e exclui o cliente.
  const rebaixarClienteParaLead = async (cliente: Cliente) => {
    const nome = (cliente.empresa || '').trim();
    if (!nome) return;
    const hoje = new Date().toISOString().split('T')[0];
    const novoLeadBody = {
      nome_empresa: cliente.empresa,
      status: 'em_contato' as LeadStatus,
      cidade: cliente.cidade || '',
      estado: cliente.estado || '',
      nome_comprador: cliente.comprador || '',
      telefone: cliente.telefone || '',
      email: cliente.email || '',
      cnpj: cliente.cnpj || '',
      materiais: cliente.materiais || [],
      condicao_pagamento: cliente.condicaoPagamento || '',
      volume_estimado: cliente.volumeMensal || 0,
      cliente_novo: false,
      analise_credito: cliente.analiseCredito || 'nao',
      observacao: cliente.observacoes || '',
      vendedor_responsavel: cliente.responsavelId || null,
      qualificado: false,
      venda_fechada: false,
      ultimo_contato: cliente.ultimoContato || null,
      atualizado_em: hoje,
      tentativas_contato: 0,
    };
    const { data: leadRow, error: errLead } = await supabase.from('leads').insert(novoLeadBody).select().single();
    if (errLead) { toast.error('Erro ao voltar cliente para Leads'); return; }
    const novoLead = dbLeadToApp(leadRow as Record<string, unknown>);
    await supabase.from('lead_history').insert({
      lead_id: novoLead.id, status_de: null, status_para: 'em_contato',
      vendedor: cliente.responsavelId || null, empresa: cliente.empresa,
    });
    setData(d => ({ ...d, leads: [novoLead, ...d.leads], clientes: d.clientes.filter(c => c.id !== cliente.id) }));
    const { error: errDel } = await supabase.from('clientes').delete().eq('id', cliente.id);
    if (errDel) { toast.error('Erro ao remover cliente'); loadAll(); }
  };

  // ─── Vendas ───────────────────────────────────────────────────────────────
  const addVenda = async (venda: Omit<Venda, 'id' | 'criadoEm'>, arquivo?: File) => {
    // 1. Upload de arquivo (se houver)
    let arquivoUrl: string | undefined;
    if (arquivo) {
      const ext = arquivo.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('pedidos')
        .upload(fileName, arquivo, { contentType: arquivo.type, upsert: false });
      if (uploadError) {
        toast.error('Erro ao enviar arquivo: ' + uploadError.message);
        return;
      }
      const { data: urlData } = supabase.storage.from('pedidos').getPublicUrl(fileName);
      arquivoUrl = urlData.publicUrl;
    }

    // 2. Promover lead para cliente automaticamente (se ainda não for cliente)
    if (venda.clienteNome) {
      const lead = data.leads.find(l => l.empresa.toLowerCase().trim() === venda.clienteNome.toLowerCase().trim());
      if (lead) {
        await promoverLeadParaCliente(lead);
      } else {
        const jaECliente = data.clientes.some(
          c => c.empresa.toLowerCase().trim() === venda.clienteNome.toLowerCase().trim()
        );
        if (!jaECliente) {
          const { data: novoCliente, error: errCliente } = await supabase.from('clientes').insert({
            nome_empresa: venda.clienteNome,
            cidade: '',
            estado: '',
            nome_comprador: '',
            telefone: '',
            email: '',
            materiais: venda.materiais.map(m => m.material),
            condicao_pagamento: venda.prazoPagamento || '',
            volume_mensal: 0,
            ultimo_pedido: venda.dataEmissao || null,
            ultimo_contato: null,
            status: 'ativo',
            analise_credito: 'nao',
            observacoes: '',
            vendedor_responsavel: venda.vendedorId || null,
          }).select().single();
          if (!errCliente && novoCliente) {
            setData(d => ({ ...d, clientes: [dbClienteToApp(novoCliente as Record<string, unknown>), ...d.clientes] }));
          }
        }
      }
    }

    // 3. Inserir venda
    const { data: row, error } = await supabase.from('vendas').insert({
      empresa: venda.clienteNome,
      empresa_vendida: venda.empresaVendida || 'Lord',
      cliente_id: venda.clienteId || null,
      vendedor: venda.vendedorId || null,
      valor_total: venda.valorTotal,
      quantidade_kg: venda.totalKg,
      materiais: venda.materiais,
      data_emissao: venda.dataEmissao,
      data_entrega: venda.dataEntrega || null,
      prazo_pagamento: venda.prazoPagamento,
      observacoes: venda.observacoes,
      arquivo_pedido: arquivoUrl || null,
    }).select().single();
    if (error) { toast.error('Erro ao registrar venda'); return; }
    setData(d => ({ ...d, vendas: [dbVendaToApp(row as Record<string, unknown>), ...d.vendas] }));

    // 4. Se o leadId foi informado e o lead já estava em contato/informações, marcar venda fechada
    if (venda.leadId) {
      const leadNeg = data.leads.find(l => l.id === venda.leadId && (l.status === 'em_contato' || l.status === 'informacoes_registradas'));
      if (leadNeg) {
        await supabase.from('leads').update({ status: 'informacoes_registradas', qualificado: true, venda_fechada: true }).eq('id', venda.leadId);
        const hoje = new Date().toISOString().split('T')[0];
        setData(d => ({
          ...d,
          leads: d.leads.map(l =>
            l.id === venda.leadId
              ? { ...l, status: 'informacoes_registradas' as LeadStatus, qualificado: true, vendaFechada: true, atualizadoEm: hoje }
              : l
          ),
        }));
      }
    }

    toast.success('Venda registrada com sucesso!');
  };

  const deleteVenda = async (id: string) => {
    setData(d => ({ ...d, vendas: d.vendas.filter(v => v.id !== id) }));
    const { error } = await supabase.from('vendas').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir venda'); loadAll(); }
  };

  const updateVenda = async (id: string, venda: Partial<Omit<Venda, 'id' | 'criadoEm'>>, arquivo?: File) => {
    let arquivoUrl: string | undefined;
    if (arquivo) {
      const ext = arquivo.name.split('.').pop();
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('pedidos')
        .upload(fileName, arquivo, { contentType: arquivo.type, upsert: false });
      if (uploadError) { toast.error('Erro ao enviar arquivo: ' + uploadError.message); return; }
      const { data: urlData } = supabase.storage.from('pedidos').getPublicUrl(fileName);
      arquivoUrl = urlData.publicUrl;
    }

    const update: Record<string, unknown> = {};
    if (venda.clienteNome !== undefined) update.empresa = venda.clienteNome;
    if (venda.empresaVendida !== undefined) update.empresa_vendida = venda.empresaVendida;
    if (venda.vendedorId !== undefined) update.vendedor = venda.vendedorId;
    if (venda.valorTotal !== undefined) update.valor_total = venda.valorTotal;
    if (venda.totalKg !== undefined) update.quantidade_kg = venda.totalKg;
    if (venda.materiais !== undefined) update.materiais = venda.materiais;
    if (venda.dataEmissao !== undefined) update.data_emissao = venda.dataEmissao;
    if (venda.dataEntrega !== undefined) update.data_entrega = venda.dataEntrega || null;
    if (venda.prazoPagamento !== undefined) update.prazo_pagamento = venda.prazoPagamento;
    if (venda.observacoes !== undefined) update.observacoes = venda.observacoes;
    if (arquivoUrl) update.arquivo_pedido = arquivoUrl;

    setData(d => ({ ...d, vendas: d.vendas.map(v => v.id === id ? { ...v, ...venda, ...(arquivoUrl ? { arquivo: arquivoUrl } : {}) } : v) }));
    const { error } = await supabase.from('vendas').update(update).eq('id', id);
    if (error) { toast.error('Erro ao atualizar venda'); loadAll(); return; }
    toast.success('Venda atualizada com sucesso!');
  };

  // ─── Metas ────────────────────────────────────────────────────────────────
  const updateMeta = async (meta: Meta) => {
    const { error } = await supabase.from('metas').upsert({
      vendedor: meta.userId,
      mes: meta.month,
      ano: meta.year,
      meta_valor: meta.metaReais,
      meta_kg: meta.metaKg,
      meta_clientes: meta.metaClientes,
      meta_leads: meta.metaLeads,
      meta_visitas: meta.metaVisitas,
      meta_cotacoes: meta.metaCotacoes,
    }, { onConflict: 'vendedor,mes,ano' });
    if (error) { toast.error('Erro ao salvar meta'); return; }
    setData(d => {
      const exists = d.metas.find(m => m.userId === meta.userId && m.month === meta.month && m.year === meta.year);
      return {
        ...d,
        metas: exists
          ? d.metas.map(m => m.userId === meta.userId && m.month === meta.month && m.year === meta.year ? meta : m)
          : [...d.metas, meta],
      };
    });
    toast.success('Meta salva!');
  };

  const updateMetaEscritorio = async (meta: MetaEscritorio) => {
    const { error } = await supabase.from('meta_escritorio').upsert({
      mes: meta.month,
      ano: meta.year,
      meta_valor: meta.metaReais,
      meta_kg: meta.metaKg,
      meta_clientes: meta.metaClientes,
      meta_leads: meta.metaLeads,
      meta_visitas: meta.metaVisitas,
      meta_cotacoes: meta.metaCotacoes,
    }, { onConflict: 'mes,ano' });
    if (error) { toast.error('Erro ao salvar meta do escritório'); return; }
    setData(d => {
      const exists = d.metaEscritorio.find(m => m.month === meta.month && m.year === meta.year);
      return {
        ...d,
        metaEscritorio: exists
          ? d.metaEscritorio.map(m => m.month === meta.month && m.year === meta.year ? meta : m)
          : [...d.metaEscritorio, meta],
      };
    });
    toast.success('Meta do escritório salva!');
  };

  // ─── Visitas ──────────────────────────────────────────────────────────────
  const addVisita = async (visita: Omit<Visita, 'id' | 'criadoEm'>) => {
    const { data: row, error } = await supabase.from('visitas').insert({
      empresa: visita.empresa,
      lead_id: visita.leadId || null,
      vendedor: visita.responsavelId || null,
      data_visita: visita.data,
      dia_semana: visita.diaSemana,
      horario: visita.horario,
      endereco: visita.endereco,
      cidade: visita.cidade,
      nome_contato: visita.contatoRecebimento,
      status_visita: visita.realizada ? 'realizada' : 'pendente',
    }).select().single();
    if (error) { toast.error('Erro ao criar visita'); return; }
    setData(d => ({ ...d, visitas: [...d.visitas, dbVisitaToApp(row as Record<string, unknown>)] }));
  };

  const updateVisita = async (id: string, visita: Partial<Visita>) => {
    const update: Record<string, unknown> = {};
    if (visita.empresa !== undefined)             update.empresa = visita.empresa;
    if (visita.data !== undefined)                update.data_visita = visita.data;
    if (visita.diaSemana !== undefined)           update.dia_semana = visita.diaSemana;
    if (visita.horario !== undefined)             update.horario = visita.horario;
    if (visita.endereco !== undefined)            update.endereco = visita.endereco;
    if (visita.cidade !== undefined)              update.cidade = visita.cidade;
    if (visita.contatoRecebimento !== undefined)  update.nome_contato = visita.contatoRecebimento;
    if (visita.realizada !== undefined)           update.status_visita = visita.realizada ? 'realizada' : 'pendente';

    setData(d => ({ ...d, visitas: d.visitas.map(v => v.id === id ? { ...v, ...visita } : v) }));
    const { error } = await supabase.from('visitas').update(update).eq('id', id);
    if (error) { toast.error('Erro ao atualizar visita'); loadAll(); }
  };

  const deleteVisita = async (id: string) => {
    setData(d => ({ ...d, visitas: d.visitas.filter(v => v.id !== id) }));
    const { error } = await supabase.from('visitas').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir visita'); loadAll(); }
  };

  // ─── Relatórios ───────────────────────────────────────────────────────────

  // Envia automaticamente os relatórios individuais de todos os vendedores para o
  // mês/ano informados, SOBSCREVENDO versões anteriores. Usado no fim do mês
  // (preview dia 28+, que precisa acompanhar as vendas dos dias 28-31) e na
  // virada do mês (relatório final, com TODAS as vendas do mês). Antes o
  // snapshot era gerado só no dia 28 e congelava, ignorando vendas dos dias
  // 29-31; agora ele é sempre regravado com os dados mais recentes.
  const enviarRelatoriosIndividuais = async (mes: number, ano: number): Promise<void> => {
    const mesChave = `${ano}-${String(mes).padStart(2, '0')}`;
    const vendedores = data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor');
    if (vendedores.length === 0) return;

    let enviados = 0;
    for (const v of vendedores) {
      try {
        const payload = await montarRelatorioPessoal(
          v.id, v.name, v.username, mes, ano,
          data.vendas, data.clientes, data.visitas, data.leads, data.negociacoesHist,
        );
        const { error } = await supabase.from('relatorios_pessoais').upsert({
          user_id: v.id,
          nome_vendedor: v.name,
          mes_chave: mesChave,
          mes,
          ano,
          payload,
          gerado_por: currentUser?.id || null,
          enviado_em: new Date().toISOString(),
        }, { onConflict: 'user_id,mes_chave' });
        if (!error) enviados++;
      } catch (err) {
        console.error('[Relatórios Individuais Auto] Erro para', v.name, err);
      }
    }
    if (enviados > 0) {
      console.log(`[Relatórios Individuais Auto] ${enviados} relatório(s) atualizado(s) para ${mesChave}.`);
    }
  };

  const gerarRelatorio = async (mes: number, ano: number) => {
    // Sempre recalcula a partir das vendas reais do mês (que não são apagadas
    // no reset mensal), sobrescrevendo qualquer versão anterior. Isso garante
    // que o relatório inclua TODAS as vendas do mês (dias 1 a 31), corrigindo
    // o problema em que o preview gerado no dia 28 ignorava as vendas
    // registradas nos dias 29, 30 e 31.
    const vendasMes = data.vendas.filter(v => isDoMes(v.dataEmissao, mes, ano));
    const faturamentoTotal = vendasMes.reduce((s, v) => s + v.valorTotal, 0);
    const kgTotal = vendasMes.reduce((s, v) => s + v.totalKg, 0);

    // ── Buscar histórico do pipeline para o mês ──────────────────────────────
    const inicioPeriodo = `${ano}-${String(mes).padStart(2, '0')}-01T00:00:00.000Z`;
    const fimPeriodo = mes === 12
      ? `${ano + 1}-01-01T00:00:00.000Z`
      : `${ano}-${String(mes + 1).padStart(2, '0')}-01T00:00:00.000Z`;

    const inicioData = `${ano}-${String(mes).padStart(2, '0')}-01`;
    const fimData = mes === 12
      ? `${ano + 1}-01-01`
      : `${ano}-${String(mes + 1).padStart(2, '0')}-01`;

    const { data: histRows } = await supabase
      .from('lead_history')
      .select('*')
      .gte('registrado_em', inicioPeriodo)
      .lt('registrado_em', fimPeriodo);

    // ── Buscar gastos dos vendedores do mês ───────────────────────────────────
    const { data: gastosRows } = await supabase
      .from('gastos_vendedor')
      .select('*')
      .gte('data', inicioData)
      .lt('data', fimData)
      .order('data', { ascending: true });

    const hist = (histRows || []) as Array<{
      lead_id: string; status_de: string | null; status_para: string;
      vendedor: string | null; empresa: string | null; registrado_em: string;
    }>;

    // Contagem de entradas em cada coluna (baseada em movimentações)
    const countStatus = (s: string) => hist.filter(h => h.status_para === s).length;
    const identificadoCount      = countStatus('identificado');
    const aLigarCount            = countStatus('a_ligar');
    const tentativaContatoCount  = countStatus('tentativa_contato');
    const emContatoCount         = countStatus('em_contato');
    const informacoesCount       = countStatus('informacoes_registradas');
    const vendasFechadasCount = vendasMes.length;
    const clientesNovosCount = data.clientes.filter(c => isDoMes(c.criadoEm, mes, ano)).length;

    // ── Pipeline ────────────────────────────────────────────────────────────
    const pipeline: Relatorio['pipeline'] = {
      identificado: identificadoCount,
      aLigar: aLigarCount,
      tentativaContato: tentativaContatoCount,
      emContato: emContatoCount,
      informacoesRegistradas: informacoesCount,
      vendasFechadas: vendasFechadasCount,
      clientesNovos: clientesNovosCount,
    };

    // ── Conversão ──────────────────────────────────────────────────────────
    const pct = (num: number, den: number) => den > 0 ? Math.round((num / den) * 1000) / 10 : 0;
    const conversao: Relatorio['conversao'] = {
      identificadoParaALigar: pct(aLigarCount, identificadoCount),
      aLigarParaTentativa:    pct(tentativaContatoCount, aLigarCount),
      tentativaParaEmContato: pct(emContatoCount, tentativaContatoCount),
      emContatoParaInformacoes: pct(informacoesCount, emContatoCount),
      informacoesParaVenda:   pct(vendasFechadasCount, informacoesCount),
    };

    // ── Metas do escritório para o mês ──────────────────────────────────────
    const metaEsc = data.metaEscritorio.find(m => m.month === mes && m.year === ano);
    const realizadoVisitas = data.visitas.filter(v => isDoMes(v.data, mes, ano)).length;
    const realizadoLeads   = hist.filter(h => h.status_de === null).length; // leads criados no mês
    const metas: Relatorio['metas'] = {
      metaReais:    metaEsc?.metaReais    ?? 0,
      metaKg:       metaEsc?.metaKg       ?? 0,
      metaVisitas:  metaEsc?.metaVisitas  ?? 0,
      metaLeads:    metaEsc?.metaLeads    ?? 0,
      realizadoReais:   faturamentoTotal,
      realizadoKg:      kgTotal,
      realizadoVisitas: realizadoVisitas,
      realizadoLeads:   realizadoLeads,
    };

    // ── Vendedores ──────────────────────────────────────────────────────────
    const vendedores = data.users.map(u => {
      const histVend = hist.filter(h => h.vendedor === u.id);
      return {
        userId: u.id, nome: u.name,
        reais: vendasMes.filter(v => v.vendedorId === u.id).reduce((s, v) => s + v.valorTotal, 0),
        kg:    vendasMes.filter(v => v.vendedorId === u.id).reduce((s, v) => s + v.totalKg, 0),
        leads: histVend.filter(h => h.status_de === null).length,
        clientes: data.clientes.filter(c => c.responsavelId === u.id && isDoMes(c.criadoEm, mes, ano)).length,
        visitas: data.visitas.filter(v => v.responsavelId === u.id && isDoMes(v.data, mes, ano)).length,
        identificado:          histVend.filter(h => h.status_para === 'identificado').length,
        aLigar:                histVend.filter(h => h.status_para === 'a_ligar').length,
        tentativaContato:      histVend.filter(h => h.status_para === 'tentativa_contato').length,
        emContato:             histVend.filter(h => h.status_para === 'em_contato').length,
        informacoesRegistradas: histVend.filter(h => h.status_para === 'informacoes_registradas').length,
        vendasFechadas:    vendasMes.filter(v => v.vendedorId === u.id).length,
      };
    }).filter(u => u.reais > 0 || u.leads > 0 || u.visitas > 0 || u.identificado > 0);

    // ── Metas por vendedor ──────────────────────────────────────────────────
    const metasPorVendedor: RelatorioMetaVendedor[] = data.users
      .map(u => {
        const metaUser = data.metas.find(m => m.userId === u.id && m.month === mes && m.year === ano);
        if (!metaUser) return null;

        const histVend = hist.filter(h => h.vendedor === u.id);
        const realizadoReais = vendasMes.filter(v => v.vendedorId === u.id).reduce((s, v) => s + v.valorTotal, 0);
        const realizadoKg = vendasMes.filter(v => v.vendedorId === u.id).reduce((s, v) => s + v.totalKg, 0);
        const realizadoClientes = data.clientes.filter(c => c.responsavelId === u.id && isDoMes(c.criadoEm, mes, ano)).length;
        const realizadoLeads = histVend.filter(h => h.status_para === 'informacoes_registradas').length;
        const realizadoVisitas = data.visitas.filter(v => v.responsavelId === u.id && isDoMes(v.data, mes, ano) && v.realizada).length;
        const realizadoCotacoes = data.leads.filter(l => l.responsavelId === u.id && l.status === 'informacoes_registradas').length;

        return {
          userId: u.id,
          nome: u.name,
          metaReais: metaUser.metaReais ?? 0,
          metaKg: metaUser.metaKg ?? 0,
          metaClientes: metaUser.metaClientes ?? 0,
          metaLeads: metaUser.metaLeads ?? 0,
          metaVisitas: metaUser.metaVisitas ?? 0,
          metaCotacoes: metaUser.metaCotacoes ?? 0,
          realizadoReais,
          realizadoKg,
          realizadoClientes,
          realizadoLeads,
          realizadoVisitas,
          realizadoCotacoes,
        } as RelatorioMetaVendedor;
      })
      .filter((m): m is RelatorioMetaVendedor => m !== null);

    // ── Top clientes ────────────────────────────────────────────────────────
    const clienteMap: Record<string, { empresa: string; total: number; kg: number; vendedorId: string }> = {};
    vendasMes.forEach(v => {
      if (!clienteMap[v.clienteNome]) clienteMap[v.clienteNome] = { empresa: v.clienteNome, total: 0, kg: 0, vendedorId: v.vendedorId };
      clienteMap[v.clienteNome].total += v.valorTotal;
      clienteMap[v.clienteNome].kg    += v.totalKg;
    });
    const topClientes = Object.values(clienteMap).sort((a, b) => b.total - a.total).slice(0, 3)
      .map(c => ({ empresa: c.empresa, total: c.total, kg: c.kg, vendedorNome: data.users.find(u => u.id === c.vendedorId)?.name || '—' }));

    // ── Gastos por vendedor agrupados ───────────────────────────────────────
    const gastosArray = (gastosRows || []) as Array<{
      id: string; user_id: string; user_name: string; data: string;
      tipo_gasto: string; valor: number; observacao: string | null;
      comprovante_url: string | null; comprovante_nome: string | null;
    }>;

    const gastosMap: Record<string, { userId: string; nome: string; totalGastos: number; gastos: typeof gastosArray }> = {};
    gastosArray.forEach(g => {
      if (!gastosMap[g.user_id]) {
        gastosMap[g.user_id] = { userId: g.user_id, nome: g.user_name, totalGastos: 0, gastos: [] };
      }
      gastosMap[g.user_id].totalGastos += Number(g.valor);
      gastosMap[g.user_id].gastos.push(g);
    });
    const gastosVendedores = Object.values(gastosMap).sort((a, b) => b.totalGastos - a.totalGastos);

    // Tenta primeiro o upsert completo. Se alguma coluna opcional ainda não
    // existir no banco (ex.: gastos_vendedores), refaz sem essas colunas para
    // que o relatório seja gerado mesmo em schema parcialmente migrado.
    const payloadCompleto = {
      mes, ano,
      gerado_em: new Date().toISOString(),
      faturamento_total: faturamentoTotal, kg_total: kgTotal,
      vendedores, top_clientes: topClientes,
      pipeline, conversao, metas,
      metas_por_vendedor: metasPorVendedor.length > 0 ? metasPorVendedor : null,
      gastos_vendedores: gastosVendedores.length > 0 ? gastosVendedores : null,
    };
    let upsertRes = await supabase.from('relatorios')
      .upsert(payloadCompleto, { onConflict: 'mes,ano' }).select().single();

    if (upsertRes.error) {
      const payloadReduzido = {
        mes, ano,
        gerado_em: new Date().toISOString(),
        faturamento_total: faturamentoTotal, kg_total: kgTotal,
        vendedores, top_clientes: topClientes,
        pipeline, conversao, metas,
        metas_por_vendedor: metasPorVendedor.length > 0 ? metasPorVendedor : null,
      };
      upsertRes = await supabase.from('relatorios')
        .upsert(payloadReduzido, { onConflict: 'mes,ano' }).select().single();
    }

    if (upsertRes.error) { console.error('Erro ao gerar relatório:', upsertRes.error); toast.error('Erro ao gerar relatório'); return; }
    setData(d => {
      const sem = d.relatorios.filter(r => !(r.mes === mes && r.ano === ano));
      return { ...d, relatorios: [dbRelatorioToApp(upsertRes.data as Record<string, unknown>), ...sem] };
    });
    toast.success('Relatório gerado com sucesso!');
  };

  // ─── Anexar/remover arquivo de um relatório mensal ──────────────────────────
  const setAnexoRelatorio = async (relId: string, anexoUrl: string | null, anexoNome: string | null): Promise<boolean> => {
    const { error } = await supabase
      .from('relatorios')
      .update({ anexo_url: anexoUrl, anexo_nome: anexoNome })
      .eq('id', relId);
    if (error) {
      toast.error('Erro ao salvar anexo do relatório');
      return false;
    }
    setData(d => ({
      ...d,
      relatorios: d.relatorios.map(r =>
        r.id === relId
          ? { ...r, anexoUrl: anexoUrl ?? undefined, anexoNome: anexoNome ?? undefined }
          : r
      ),
    }));
    return true;
  };

  // ─── Forçar reset de um mês específico (apaga log e re-executa) ─────────────
  const forcarResetMes = async (mes: number, ano: number) => {
    const agora = new Date();
    const hojeISO = agora.toISOString().split('T')[0];

    toast.loading('Executando limpeza do mês...');

    // Remove o registro do log para permitir re-execução
    await supabase.from('reset_log').delete().eq('mes', mes).eq('ano', ano);

    // 1. Apagar VENDAS
    await supabase
      .from('vendas')
      .delete()
      .gte('data_emissao', `${ano}-${String(mes).padStart(2, '0')}-01`)
      .lt('data_emissao',
        mes === 12
          ? `${ano + 1}-01-01`
          : `${ano}-${String(mes + 1).padStart(2, '0')}-01`
      );

    // 2. Apagar VISITAS passadas do mês
    await supabase
      .from('visitas')
      .delete()
      .lte('data_visita', hojeISO)
      .gte('data_visita', `${ano}-${String(mes).padStart(2, '0')}-01`)
      .lt('data_visita',
        mes === 12
          ? `${ano + 1}-01-01`
          : `${ano}-${String(mes + 1).padStart(2, '0')}-01`
      );

    // 3. Apagar METAS individuais
    await supabase.from('metas').delete().eq('mes', mes).eq('ano', ano);

    // 4. Apagar META DO ESCRITÓRIO
    await supabase.from('meta_escritorio').delete().eq('mes', mes).eq('ano', ano);

    // 5. Apagar GASTOS DOS VENDEDORES do mês
    await supabase
      .from('gastos_vendedor')
      .delete()
      .gte('data', `${ano}-${String(mes).padStart(2, '0')}-01`)
      .lt('data',
        mes === 12
          ? `${ano + 1}-01-01`
          : `${ano}-${String(mes + 1).padStart(2, '0')}-01`
      );

    // 6. Re-registrar no log
    await supabase.from('reset_log').insert({ mes, ano });

    toast.dismiss();
    toast.success(`Limpeza de ${mes}/${ano} concluída! Metas e visitas removidas.`);
    await loadAll();
  };

  // ─── Configurações ────────────────────────────────────────────────────────
  const updateMetaQualificadosSemana = async (valor: number) => {
    setMetaQualificadosSemana(valor);
    const { error } = await supabase.from('configuracoes').upsert(
      { chave: 'meta_qualificados_semana', valor: String(valor), atualizado_em: new Date().toISOString() },
      { onConflict: 'chave' }
    );
    if (error) { toast.error('Erro ao salvar meta'); }
    else { toast.success('Meta mensal atualizada!'); }
  };

  // ─── Férias ───────────────────────────────────────────────────────────────
  const saveFerias = async (userId: string, periodos: { inicio: string; fim: string }[]) => {
    // Remove todos os períodos livres do usuário e re-insere
    const { error: delError } = await supabase.from('ferias').delete().eq('user_id', userId).eq('tipo', 'livre');
    if (delError) { toast.error('Erro ao salvar férias'); return; }

    if (periodos.length > 0) {
      const rows = periodos.map((p, i) => ({
        user_id: userId,
        tipo: 'livre',
        data_inicio: p.inicio,
        data_fim: p.fim,
        periodo_num: i + 1,
      }));
      const { error: insError } = await supabase.from('ferias').insert(rows);
      if (insError) { toast.error('Erro ao salvar férias'); return; }
    }

    // Atualiza estado local
    const { data: feriasRes } = await supabase.from('ferias').select('*').eq('user_id', userId).order('data_inicio', { ascending: true });
    setData(d => ({
      ...d,
      ferias: [
        ...d.ferias.filter(f => f.userId !== userId),
        ...(feriasRes || []).map(r => dbFeriasToApp(r as Record<string, unknown>)),
      ],
    }));
    toast.success('Férias salvas com sucesso!');
  };

  // Registra uma negociação resolvida (aprovada / perdida) no banco, de forma
  // compartilhada entre todos os usuários e dispositivos. Antes vivia só no
  // localStorage do navegador, o que fazia a exportação mostrar só o que foi
  // registrado naquele computador.
  const registrarNegociacao = async (entry: Omit<NegociacaoHist, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const novo: NegociacaoHist = { ...entry, id };
    // Atualiza o estado local imediatamente para a UI refletir.
    setData(d => ({ ...d, negociacoesHist: [...d.negociacoesHist, novo] }));
    const { error } = await supabase.from('negociacoes_hist').insert({
      id,
      cliente_id: entry.clienteId || null,
      empresa: entry.empresa || null,
      vendedor_id: entry.vendedorId || null,
      data: entry.data || null,
      status: entry.status,
      material: entry.material || null,
      quantidade: entry.quantidade || 0,
      preco: entry.preco || 0,
      motivo: entry.motivo || null,
      itens: entry.itens || [],
    });
    if (error) {
      console.error('Erro registrarNegociacao:', error);
      toast.error('Erro ao registrar negociação no histórico');
    }
  };

  // Atualiza uma negociação resolvida (aprovada/perdida) do histórico.
  const updateNegociacaoHist = async (id: string, entry: Partial<Omit<NegociacaoHist, 'id'>>) => {
    const update: Record<string, unknown> = {};
    if (entry.clienteId !== undefined) update.cliente_id = entry.clienteId || null;
    if (entry.empresa !== undefined) update.empresa = entry.empresa || null;
    if (entry.vendedorId !== undefined) update.vendedor_id = entry.vendedorId || null;
    if (entry.data !== undefined) update.data = entry.data || null;
    if (entry.status !== undefined) update.status = entry.status;
    if (entry.material !== undefined) update.material = entry.material || null;
    if (entry.quantidade !== undefined) update.quantidade = entry.quantidade || 0;
    if (entry.preco !== undefined) update.preco = entry.preco || 0;
    if (entry.motivo !== undefined) update.motivo = entry.motivo || null;
    if (entry.itens !== undefined) update.itens = entry.itens || [];
    setData(d => ({ ...d, negociacoesHist: d.negociacoesHist.map(n => n.id === id ? { ...n, ...entry } : n) }));
    const { error } = await supabase.from('negociacoes_hist').update(update).eq('id', id);
    if (error) { toast.error('Erro ao atualizar negociação'); loadAll(); return; }
    toast.success('Negociação atualizada!');
  };

  // Exclui uma negociação resolvida (aprovada/perdida) do histórico.
  const deleteNegociacaoHist = async (id: string) => {
    setData(d => ({ ...d, negociacoesHist: d.negociacoesHist.filter(n => n.id !== id) }));
    const { error } = await supabase.from('negociacoes_hist').delete().eq('id', id);
    if (error) { toast.error('Erro ao excluir negociação'); loadAll(); return; }
    toast.success('Negociação excluída.');
  };

    // ─── Helpers ──────────────────────────────────────────────────────────────
  const getVendasByUser = (userId: string) => {
    const user = data.users.find(u => u.id === userId);
    if (user?.role === 'gestor') return data.vendas;
    return data.vendas.filter(v => v.vendedorId === userId);
  };

  const getMetaByUser = (userId: string, month: number, year: number) =>
    data.metas.find(m => m.userId === userId && m.month === month && m.year === year);

  const getTotalVendidoReais = (userId: string, month: number, year: number) =>
    data.vendas
      .filter(v => v.vendedorId === userId && isDoMes(v.dataEmissao, month, year))
      .reduce((s, v) => s + v.valorTotal, 0);

  const getTotalVendidoKg = (userId: string, month: number, year: number) =>
    data.vendas
      .filter(v => v.vendedorId === userId && isDoMes(v.dataEmissao, month, year))
      .reduce((s, v) => s + v.totalKg, 0);

  return (
    <AppContext.Provider value={{
      data, currentUser, loading,
      loadError, tableErrors, reload: loadAll,
      metaQualificadosSemana, updateMetaQualificadosSemana,
      login, logout,
      addLead, updateLead, deleteLead,
      addCliente, updateCliente, deleteCliente, promoverLeadParaCliente, rebaixarClienteParaLead,
      addVenda, deleteVenda, updateVenda,
      updateMeta, updateMetaEscritorio,
      addUser, updateUser, deleteUser,
      getVendasByUser, getMetaByUser,
      getTotalVendidoReais, getTotalVendidoKg,
      addVisita, updateVisita, deleteVisita,
      gerarRelatorio,
      setAnexoRelatorio,
      forcarResetMes,
      saveFerias,
      registrarNegociacao,
      updateNegociacaoHist,
      deleteNegociacaoHist,
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
