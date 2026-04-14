import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, AppData, Meta, MetaEscritorio, Lead, Cliente, Venda, Visita, Relatorio } from '@/types';

const STORAGE_KEY = 'blueresin_data';

const defaultUsers: User[] = [
  { id: '1', name: 'Juan Hurtado', username: 'juan.hurtado', password: 'JHp2532009', role: 'gestor' },
  { id: '2', name: 'Carlos Gestor', username: 'carlos', password: 'gestor123', role: 'gestor' },
  { id: '3', name: 'Ana Vendedora', username: 'ana', password: 'venda123', role: 'vendedor' },
  { id: '4', name: 'Rafael Vendedor', username: 'rafael', password: 'venda123', role: 'vendedor' },
];

const defaultData: AppData = {
  users: defaultUsers,
  metas: [
    { userId: '3', month: 4, year: 2026, metaReais: 150000, metaKg: 50000, metaClientes: 1, metaLeads: 5, metaVisitas: 3, metaCotacoes: 10 },
    { userId: '4', month: 4, year: 2026, metaReais: 120000, metaKg: 40000, metaClientes: 1, metaLeads: 5, metaVisitas: 3, metaCotacoes: 8 },
  ],
  metaEscritorio: [
    { month: 4, year: 2026, metaReais: 400000, metaKg: 130000, metaClientes: 4, metaLeads: 20, metaVisitas: 12 },
  ],
  leads: [
    {
      id: 'l1', empresa: 'Embalagens SP Ltda', cidade: 'São Paulo', estado: 'SP', comprador: 'Roberto Silva',
      telefone: '(11) 99999-0001', email: 'roberto@embalagemsp.com', condicaoPagamento: '30/60/90',
      materiais: ['LINEAR', 'CONVENCIONAL'], volumeEstimado: 5000, clienteNovo: true, analiseCredito: 'em_andamento',
      observacoes: 'Cliente interessado em LINEAR para sacos', ultimoContato: '2026-04-10', proximaAcao: 'Enviar cotação',
      dataRetorno: '2026-04-15', responsavelId: '3', status: 'cotacao_enviada', criadoEm: '2026-04-01', atualizadoEm: '2026-04-10',
    },
    {
      id: 'l2', empresa: 'FlexPack Nordeste', cidade: 'Fortaleza', estado: 'CE', comprador: 'Mariana Costa',
      telefone: '(85) 98888-0002', email: 'mariana@flexpack.com', condicaoPagamento: '28 DDL',
      materiais: ['METALOCENO', 'LINEAR'], volumeEstimado: 8000, clienteNovo: false, analiseCredito: 'sim',
      observacoes: 'Grande cliente de filmes stretch', ultimoContato: '2026-04-08', proximaAcao: 'Visita técnica',
      dataRetorno: '2026-04-18', responsavelId: '4', status: 'ligar_novamente', criadoEm: '2026-03-15', atualizadoEm: '2026-04-08',
    },
    {
      id: 'l3', empresa: 'Plastimar Sul', cidade: 'Porto Alegre', estado: 'RS', comprador: 'Fernanda Lima',
      telefone: '(51) 97777-0003', email: 'fernanda@plastimar.com', condicaoPagamento: '30 DDL',
      materiais: ['INDUSTRIAL', 'CRISTAL'], volumeEstimado: 3000, clienteNovo: true, analiseCredito: 'nao',
      observacoes: 'Empresa pequena, compra pontual', ultimoContato: '2026-04-05', proximaAcao: 'Aguardar retorno',
      dataRetorno: '2026-04-20', responsavelId: '3', status: 'em_contato_comprador', criadoEm: '2026-04-02', atualizadoEm: '2026-04-05',
    },
  ],
  clientes: [
    {
      id: 'c1', empresa: 'BrasilFlex Embalagens', comprador: 'Paulo Mendes', telefone: '(11) 3333-0010',
      email: 'paulo@brasilflex.com', cidade: 'Campinas', estado: 'SP', materiais: ['LINEAR', 'METALOCENO'],
      condicaoPagamento: '30/60', volumeMensal: 15000, ultimoPedido: '2026-04-05', ultimoContato: '2026-04-08',
      status: 'ativo', analiseCredito: 'sim', observacoes: 'Cliente fidelizado, compra mensal regular',
      responsavelId: '3', criadoEm: '2025-01-15',
    },
    {
      id: 'c2', empresa: 'Nordpack Indústria', comprador: 'Silvana Ramos', telefone: '(81) 4444-0020',
      email: 'silvana@nordpack.com', cidade: 'Recife', estado: 'PE', materiais: ['CONVENCIONAL', 'ALTA'],
      condicaoPagamento: '28 DDL', volumeMensal: 10000, ultimoPedido: '2026-03-28', ultimoContato: '2026-04-02',
      status: 'ativo', analiseCredito: 'sim', observacoes: 'Prefere entrega programada',
      responsavelId: '4', criadoEm: '2025-03-10',
    },
  ],
  vendas: [
    {
      id: 'v1', clienteId: 'c1', clienteNome: 'BrasilFlex Embalagens', valorTotal: 45000,
      dataEmissao: '2026-04-05', dataEntrega: '2026-04-12', prazoPagamento: '30/60',
      materiais: [{ material: 'LINEAR', quantidade: 8000 }, { material: 'METALOCENO', quantidade: 7000 }],
      totalKg: 15000, observacoes: 'Pedido urgente', vendedorId: '3', criadoEm: '2026-04-05',
    },
    {
      id: 'v2', clienteId: 'c2', clienteNome: 'Nordpack Indústria', valorTotal: 32000,
      dataEmissao: '2026-04-03', dataEntrega: '2026-04-10', prazoPagamento: '28 DDL',
      materiais: [{ material: 'CONVENCIONAL', quantidade: 6000 }, { material: 'ALTA', quantidade: 4000 }],
      totalKg: 10000, observacoes: '', vendedorId: '4', criadoEm: '2026-04-03',
    },
  ],
  visitas: [
    { id: 'vis1', empresa: 'BrasilFlex Embalagens', diaSemana: 'Terça-feira', data: '2026-04-22', horario: '10:00', endereco: 'Av. Paulista, 1000', cidade: 'Campinas', contatoRecebimento: 'Paulo Mendes', realizada: false, responsavelId: '3', criadoEm: '2026-04-14' },
    { id: 'vis2', empresa: 'FlexPack Nordeste', diaSemana: 'Quarta-feira', data: '2026-04-16', horario: '14:30', endereco: 'Rua das Flores, 200', cidade: 'Fortaleza', contatoRecebimento: 'Mariana Costa', realizada: true, responsavelId: '4', criadoEm: '2026-04-10' },
    { id: 'vis3', empresa: 'Plastimar Sul', diaSemana: 'Quinta-feira', data: '2026-04-24', horario: '09:00', endereco: 'Rua XV de Novembro, 500', cidade: 'Porto Alegre', contatoRecebimento: 'Fernanda Lima', realizada: false, responsavelId: '3', criadoEm: '2026-04-14' },
    { id: 'vis4', empresa: 'Nordpack Indústria', diaSemana: 'Segunda-feira', data: '2026-04-28', horario: '11:00', endereco: 'Av. Boa Viagem, 3000', cidade: 'Recife', contatoRecebimento: 'Silvana Ramos', realizada: false, responsavelId: '4', criadoEm: '2026-04-14' },
  ],
  relatorios: [
    {
      id: 'rel-marco-2026',
      mes: 3,
      ano: 2026,
      geradoEm: '2026-03-31T23:59:00',
      faturamentoTotal: 487500,
      kgTotal: 162000,
      vendedores: [
        { userId: '3', nome: 'Ana Vendedora',   reais: 198000, kg: 66000, leads: 12, clientes: 3, visitas: 4 },
        { userId: '4', nome: 'Rafael Vendedor', reais: 175000, kg: 58000, leads: 9,  clientes: 2, visitas: 3 },
        { userId: '1', nome: 'Juan Hurtado',    reais: 114500, kg: 38000, leads: 6,  clientes: 1, visitas: 2 },
      ],
      topClientes: [
        { empresa: 'BrasilFlex Embalagens',  total: 145000, kg: 48000, vendedorNome: 'Ana Vendedora'   },
        { empresa: 'Nordpack Indústria',      total: 98000,  kg: 32000, vendedorNome: 'Rafael Vendedor' },
        { empresa: 'FlexPack Nordeste',       total: 87500,  kg: 29000, vendedorNome: 'Rafael Vendedor' },
      ],
    },
  ],
};

interface AppContextType {
  data: AppData;
  currentUser: User | null;
  login: (username: string, password: string) => boolean;
  logout: () => void;
  addLead: (lead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>) => void;
  updateLead: (id: string, lead: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  addCliente: (cliente: Omit<Cliente, 'id' | 'criadoEm'>) => void;
  updateCliente: (id: string, cliente: Partial<Cliente>) => void;
  addVenda: (venda: Omit<Venda, 'id' | 'criadoEm'>) => void;
  deleteVenda: (id: string) => void;
  updateMeta: (meta: Meta) => void;
  updateMetaEscritorio: (meta: MetaEscritorio) => void;
  addUser: (user: Omit<User, 'id'>) => void;
  updateUser: (id: string, user: Partial<User>) => void;
  deleteUser: (id: string) => void;
  getVendasByUser: (userId: string) => Venda[];
  getMetaByUser: (userId: string, month: number, year: number) => Meta | undefined;
  getTotalVendidoReais: (userId: string, month: number, year: number) => number;
  getTotalVendidoKg: (userId: string, month: number, year: number) => number;
  addVisita: (visita: Omit<Visita, 'id' | 'criadoEm'>) => void;
  updateVisita: (id: string, visita: Partial<Visita>) => void;
  deleteVisita: (id: string) => void;
  gerarRelatorio: (mes: number, ano: number) => void;
}

const AppContext = createContext<AppContextType | null>(null);

// Versão do schema — incrementar quando a estrutura de dados mudar
const SCHEMA_VERSION = 'v6';

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => {
    try {
      const schemaVersion = localStorage.getItem('blueresin_schema');
      // Se o schema estiver desatualizado, limpa tudo e começa do zero
      if (schemaVersion !== SCHEMA_VERSION) {
        localStorage.removeItem(STORAGE_KEY);
        localStorage.removeItem('blueresin_user');
        localStorage.setItem('blueresin_schema', SCHEMA_VERSION);
        return defaultData;
      }
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: AppData = JSON.parse(stored);
        // Mescla usuários padrão: garante que usuários do código sempre existam
        const mergedUsers = [...parsed.users];
        for (const defaultUser of defaultUsers) {
          const exists = mergedUsers.find(u => u.id === defaultUser.id || u.username === defaultUser.username);
          if (!exists) mergedUsers.push(defaultUser);
        }
        return { ...parsed, users: mergedUsers };
      }
    } catch {}
    return defaultData;
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem('blueresin_user');
      if (stored) return JSON.parse(stored);
    } catch {}
    return null;
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  // Reset mensal: no dia 1º de cada mês, zera vendas e metas do mês anterior
  useEffect(() => {
    const hoje = new Date();
    const mesAtual = hoje.getMonth() + 1;
    const anoAtual = hoje.getFullYear();
    const chaveReset = `blueresin_reset_${anoAtual}_${mesAtual}`;

    const jaResetou = localStorage.getItem(chaveReset);
    if (hoje.getDate() === 1 && !jaResetou) {
      setData(d => ({
        ...d,
        vendas: [],
        metas: d.metas.map(m => ({
          ...m,
          metaReais: 0,
          metaKg: 0,
          metaClientes: 0,
          metaLeads: 0,
          metaVisitas: 0,
          metaCotacoes: 0,
        })),
        metaEscritorio: d.metaEscritorio.map(m => ({
          ...m,
          metaReais: 0,
          metaKg: 0,
          metaClientes: 0,
          metaLeads: 0,
          metaVisitas: 0,
        })),
      }));
      localStorage.setItem(chaveReset, '1');
    }
  }, []);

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

  const genId = () => Math.random().toString(36).substr(2, 9);

  const addLead = (lead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>) => {
    const now = new Date().toISOString().split('T')[0];
    setData(d => ({ ...d, leads: [...d.leads, { ...lead, id: genId(), criadoEm: now, atualizadoEm: now }] }));
  };

  const updateLead = (id: string, lead: Partial<Lead>) => {
    const now = new Date().toISOString().split('T')[0];
    setData(d => ({ ...d, leads: d.leads.map(l => l.id === id ? { ...l, ...lead, atualizadoEm: now } : l) }));
  };

  const deleteLead = (id: string) => {
    setData(d => ({ ...d, leads: d.leads.filter(l => l.id !== id) }));
  };

  const addCliente = (cliente: Omit<Cliente, 'id' | 'criadoEm'>) => {
    setData(d => ({ ...d, clientes: [...d.clientes, { ...cliente, id: genId(), criadoEm: new Date().toISOString().split('T')[0] }] }));
  };

  const updateCliente = (id: string, cliente: Partial<Cliente>) => {
    setData(d => ({ ...d, clientes: d.clientes.map(c => c.id === id ? { ...c, ...cliente } : c) }));
  };

  const addVenda = (venda: Omit<Venda, 'id' | 'criadoEm'>) => {
    const newVenda = { ...venda, id: genId(), criadoEm: new Date().toISOString().split('T')[0] };
    setData(d => {
      const updated = { ...d, vendas: [...d.vendas, newVenda] };
      const cliente = d.clientes.find(c => c.id === venda.clienteId);
      if (cliente) {
        updated.clientes = d.clientes.map(c =>
          c.id === venda.clienteId ? { ...c, ultimoPedido: venda.dataEmissao } : c
        );
      }
      return updated;
    });
  };

  const deleteVenda = (id: string) => {
    setData(d => ({ ...d, vendas: d.vendas.filter(v => v.id !== id) }));
  };

  const updateMeta = (meta: Meta) => {
    setData(d => {
      const exists = d.metas.find(m => m.userId === meta.userId && m.month === meta.month && m.year === meta.year);
      if (exists) {
        return { ...d, metas: d.metas.map(m => m.userId === meta.userId && m.month === meta.month && m.year === meta.year ? meta : m) };
      }
      return { ...d, metas: [...d.metas, meta] };
    });
  };

  const updateMetaEscritorio = (meta: MetaEscritorio) => {
    setData(d => {
      const exists = d.metaEscritorio.find(m => m.month === meta.month && m.year === meta.year);
      if (exists) {
        return { ...d, metaEscritorio: d.metaEscritorio.map(m => m.month === meta.month && m.year === meta.year ? meta : m) };
      }
      return { ...d, metaEscritorio: [...d.metaEscritorio, meta] };
    });
  };

  const addUser = (user: Omit<User, 'id'>) => {
    setData(d => ({ ...d, users: [...d.users, { ...user, id: genId() }] }));
  };

  const updateUser = (id: string, user: Partial<User>) => {
    setData(d => {
      const updated = { ...d, users: d.users.map(u => u.id === id ? { ...u, ...user } : u) };
      if (currentUser?.id === id) {
        const updatedUser = updated.users.find(u => u.id === id);
        if (updatedUser) {
          setCurrentUser(updatedUser);
          localStorage.setItem('blueresin_user', JSON.stringify(updatedUser));
        }
      }
      return updated;
    });
  };

  const deleteUser = (id: string) => {
    setData(d => ({ ...d, users: d.users.filter(u => u.id !== id) }));
  };

  const getVendasByUser = (userId: string) => {
    const user = data.users.find(u => u.id === userId);
    if (user?.role === 'gestor') return data.vendas;
    return data.vendas.filter(v => v.vendedorId === userId);
  };

  const getMetaByUser = (userId: string, month: number, year: number) => {
    return data.metas.find(m => m.userId === userId && m.month === month && m.year === year);
  };

  const getTotalVendidoReais = (userId: string, month: number, year: number) => {
    return data.vendas
      .filter(v => {
        const date = new Date(v.dataEmissao);
        return v.vendedorId === userId && date.getMonth() + 1 === month && date.getFullYear() === year;
      })
      .reduce((sum, v) => sum + v.valorTotal, 0);
  };

  const getTotalVendidoKg = (userId: string, month: number, year: number) => {
    return data.vendas
      .filter(v => {
        const date = new Date(v.dataEmissao);
        return v.vendedorId === userId && date.getMonth() + 1 === month && date.getFullYear() === year;
      })
      .reduce((sum, v) => sum + v.totalKg, 0);
  };

  const addVisita = (visita: Omit<Visita, 'id' | 'criadoEm'>) => {
    setData(d => ({
      ...d,
      visitas: [...(d.visitas || []), { ...visita, id: genId(), criadoEm: new Date().toISOString().split('T')[0] }],
    }));
  };

  const updateVisita = (id: string, visita: Partial<Visita>) => {
    setData(d => ({ ...d, visitas: (d.visitas || []).map(v => v.id === id ? { ...v, ...visita } : v) }));
  };

  const deleteVisita = (id: string) => {
    setData(d => ({ ...d, visitas: (d.visitas || []).filter(v => v.id !== id) }));
  };

  const gerarRelatorio = (mes: number, ano: number) => {
    setData(d => {
      const jaExiste = (d.relatorios || []).find(r => r.mes === mes && r.ano === ano);
      if (jaExiste) return d;

      const vendasMes = d.vendas.filter(v => {
        const dt = new Date(v.dataEmissao);
        return dt.getMonth() + 1 === mes && dt.getFullYear() === ano;
      });

      const faturamentoTotal = vendasMes.reduce((s, v) => s + v.valorTotal, 0);
      const kgTotal = vendasMes.reduce((s, v) => s + v.totalKg, 0);

      const vendedores = d.users.map(u => {
        const uvs = vendasMes.filter(v => v.vendedorId === u.id);
        return {
          userId: u.id,
          nome: u.name,
          reais: uvs.reduce((s, v) => s + v.valorTotal, 0),
          kg: uvs.reduce((s, v) => s + v.totalKg, 0),
          leads: d.leads.filter(l => l.responsavelId === u.id).length,
          clientes: d.clientes.filter(c => {
            const dt = new Date(c.criadoEm);
            return c.responsavelId === u.id && dt.getMonth() + 1 === mes && dt.getFullYear() === ano;
          }).length,
          visitas: (d.visitas || []).filter(v => {
            const dt = new Date(v.data);
            return v.responsavelId === u.id && dt.getMonth() + 1 === mes && dt.getFullYear() === ano;
          }).length,
        };
      }).filter(u => u.reais > 0 || u.leads > 0 || u.visitas > 0);

      // Top 3 clientes do mês
      const clienteMap: Record<string, { empresa: string; total: number; kg: number; vendedorId: string }> = {};
      vendasMes.forEach(v => {
        if (!clienteMap[v.clienteNome]) {
          clienteMap[v.clienteNome] = { empresa: v.clienteNome, total: 0, kg: 0, vendedorId: v.vendedorId };
        }
        clienteMap[v.clienteNome].total += v.valorTotal;
        clienteMap[v.clienteNome].kg += v.totalKg;
      });
      const topClientes = Object.values(clienteMap)
        .sort((a, b) => b.total - a.total)
        .slice(0, 3)
        .map(c => ({
          empresa: c.empresa,
          total: c.total,
          kg: c.kg,
          vendedorNome: d.users.find(u => u.id === c.vendedorId)?.name || '—',
        }));

      const novoRelatorio: Relatorio = {
        id: `rel-${mes}-${ano}`,
        mes, ano,
        geradoEm: new Date().toISOString(),
        faturamentoTotal, kgTotal,
        vendedores, topClientes,
      };

      return { ...d, relatorios: [...(d.relatorios || []), novoRelatorio] };
    });
  };

  return (
    <AppContext.Provider value={{
      data, currentUser, login, logout,
      addLead, updateLead, deleteLead,
      addCliente, updateCliente,
      addVenda, deleteVenda,
      updateMeta, updateMetaEscritorio,
      addUser, updateUser, deleteUser,
      getVendasByUser, getMetaByUser,
      getTotalVendidoReais, getTotalVendidoKg,
      addVisita, updateVisita, deleteVisita,
      gerarRelatorio,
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
