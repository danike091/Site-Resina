import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { Cliente, Material, NegociacaoItem, NegociacaoHist as ImportNegociacaoHist } from '@/types';
import { exportarNegociacoesPlanilha, NegociacaoResolvida } from '@/lib/export-negociacoes-xlsx';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '@/components/ui/dropdown-menu';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus, Search, Phone, Mail, Pencil,
  Building2, CheckCircle, AlertCircle, Clock, AlertTriangle, MapPin, Trophy, Check, X,
  Handshake, FileText, CheckCircle2, XCircle, Undo2, Trash2, Pin, PinOff, DoorOpen,
  Download, ArrowLeftRight, CheckSquare, Square,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];
const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

// ── Fixar cards de cliente (preferência pessoal, salva no navegador) ──────────
// Cada usuário tem sua própria lista de cards fixados. O valor guardado pode ser:
//  - 'sempre'           → fixado para sempre
//  - timestamp ISO      → fixado até essa data/hora (24h ou 7 dias)
type PinMap = Record<string, string>; // clienteId -> 'sempre' | ISO
type PinDuracao = '24h' | '7d' | 'sempre';

const pinsKey = (userId: string) => `blueresin_pins_${userId}`;

function carregarPins(userId: string): PinMap {
  if (!userId) return {};
  try {
    const raw = localStorage.getItem(pinsKey(userId));
    if (!raw) return {};
    const obj = JSON.parse(raw) as PinMap;
    const agora = Date.now();
    const limpo: PinMap = {};
    for (const [id, until] of Object.entries(obj)) {
      // Descarta pinos já expirados ao carregar.
      if (until === 'sempre' || new Date(until).getTime() > agora) limpo[id] = until;
    }
    return limpo;
  } catch {
    return {};
  }
}

// ── Histórico de negociações (status: aprovada/perdida) por cliente ──────────
// Guarda cada negociação resolvida com data, status e, se perdida, o motivo.
// O relatório mensal filtra por mês/ano atuais → zera sozinho na virada de mês.
export interface NegociacaoHist {
  id: string;
  clienteId: string;
  data: string; // YYYY-MM-DD
  status: 'aprovada' | 'perdida';
  material: string;
  quantidade: number;
  preco: number;
  motivo: string;
}
const histKey = () => 'blueresin_negociacoes_hist';

export function carregarNegociacoes(): NegociacaoHist[] {
  try {
    const raw = localStorage.getItem(histKey());
    return raw ? (JSON.parse(raw) as NegociacaoHist[]) : [];
  } catch {
    return [];
  }
}

function salvarNegociacoes(lista: NegociacaoHist[]) {
  try {
    localStorage.setItem(histKey(), JSON.stringify(lista));
  } catch {}
}

// Migrar registros antigos do navegador (localStorage) para o banco, uma única
// vez, para que fiquem compartilhados entre todos os usuários/dispositivos.
// Em silêncio — não interrompe o uso normal do app.
async function migrarNegociacoesLocaisParaBanco(registrar: (e: Omit<ImportNegociacaoHist, 'id'>) => Promise<void>) {
  try {
    const chave = 'blueresin_negociacoes_hist_migrado';
    if (localStorage.getItem(chave) === '1') return;
    const locais = carregarNegociacoes();
    if (locais.length === 0) { localStorage.setItem(chave, '1'); return; }
    for (const n of locais) {
      await registrar({
        clienteId: n.clienteId, empresa: '', vendedorId: '',
        data: n.data, status: n.status, material: n.material,
        quantidade: n.quantidade, preco: n.preco, motivo: n.motivo,
        itens: [],
      });
    }
    localStorage.setItem(chave, '1');
  } catch { /* migração é best-effort */ }
}

const emptyCliente: Omit<Cliente, 'id' | 'criadoEm'> = {
  empresa: '', comprador: '', telefone: '', email: '', cnpj: '', cidade: '', estado: 'SP',
  materiais: [], condicaoPagamento: '30 DDL', volumeMensal: 0, ultimoPedido: '',
  ultimoContato: '', status: 'ativo', analiseCredito: 'sim', observacoes: '', responsavelId: '',
  recebeBag: false, recebeSacariaLisa: false, dataUltimaVisita: '',
  negociacaoAberta: false, negociacaoMaterial: '', negociacaoQuantidade: 0, negociacaoPreco: 0, negociacaoMotivoPerda: '',
  negociacaoItens: [],
};

const statusInfo: Record<Cliente['status'], { label: string; icon: React.ReactNode; className: string }> = {
  ativo: { label: 'Ativo', icon: <CheckCircle className="w-3.5 h-3.5" />, className: 'bg-chart-3/15 text-chart-3' },
  inativo: { label: 'Inativo', icon: <Clock className="w-3.5 h-3.5" />, className: 'bg-muted text-muted-foreground' },
  em_risco: { label: 'Em risco', icon: <AlertCircle className="w-3.5 h-3.5" />, className: 'bg-destructive/15 text-destructive' },
};

export default function Clientes() {
  const { currentUser, data, addCliente, updateCliente, deleteCliente, rebaixarClienteParaLead, registrarNegociacao: registrarNegociacaoCtx, updateNegociacaoHist, deleteNegociacaoHist, deleteVenda, updateVenda } = useApp();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [filterMaterial, setFilterMaterial] = useState<Material | ''>('');
  const [filterStatus, setFilterStatus] = useState('');
  // Botão "Negociações em aberto" — quando ativo, coloca os clientes com
  // negociação em andamento no topo da lista (logo após os fixados).
  const [ordenarNegAberta, setOrdenarNegAberta] = useState(false);
  // Gestor começa já com o filtro no próprio nome (e não em "Todos").
  const [filtroVendedorId, setFiltroVendedorId] = useState(
    currentUser?.role === 'gestor' ? currentUser.id : ''
  );

  // ── Cards fixados (por usuário) ─────────────────────────────────────────────
  const [pins, setPins] = useState<PinMap>(() => carregarPins(currentUser?.id || ''));
  // Relógio para reavaliar pinos que expiram enquanto a tela está aberta.
  const [, setTick] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [selectedId, setSelectedId] = useState('');
  const [form, setForm] = useState<Omit<Cliente, 'id' | 'criadoEm'>>(emptyCliente);

  // ── Negociação ──────────────────────────────────────────────────────────────
  // Cada item da negociação: material (escrito livremente) + origem (nacional/
  // importado) + ICMS + quantidade + preço que você passou + preço que o cliente
  // tem (opcional).
  type NegFormItem = {
    material: string;
    origem: 'nacional' | 'importado' | '';
    icms: string;
    ipi: string;
    quantidade: string;
    precoPassado: string;
    precoCliente: string;
  };
  const itemVazio = (): NegFormItem => ({
    material: '', origem: '', icms: '', ipi: '5', quantidade: '', precoPassado: '', precoCliente: '',
  });

  const [negCriarOpen, setNegCriarOpen] = useState(false);
  const [negCliente, setNegCliente] = useState<Cliente | null>(null);
  const [negEditando, setNegEditando] = useState(false); // true = editando negociação existente
  const [negForm, setNegForm] = useState<{ itens: NegFormItem[] }>({ itens: [itemVazio()] });
  const [negVerOpen, setNegVerOpen] = useState(false);
  const [negVerCliente, setNegVerCliente] = useState<Cliente | null>(null);
  const [perdaOpen, setPerdaOpen] = useState(false);
  const [textoMotivoPerda, setTextoMotivoPerda] = useState('');

  // Seleção de materiais aprovados — usada quando a negociação em aberto tem mais de
  // um material e o cliente aprovou só alguns (ex.: 3 cotados, 2 aprovados). O vendedor
  // marca com check os aprovados e deixa desmarcado (X) os que seguem em aberto.
  const [aprovarSelOpen, setAprovarSelOpen] = useState(false);
  const [aprovarSelecao, setAprovarSelecao] = useState<Record<number, boolean>>({});

  // Excluir cliente
  const [excluirOpen, setExcluirOpen] = useState(false);
  const [excluirCliente, setExcluirCliente] = useState<Cliente | null>(null);

  // Excluir negociação (com confirmação)
  const [excluirNegOpen, setExcluirNegOpen] = useState(false);
  const [excluirNegCliente, setExcluirNegCliente] = useState<Cliente | null>(null);

  // Estúdio do cliente (modal de detalhes completo)
  const [estudioOpen, setEstudioOpen] = useState(false);
  const [estudioCliente, setEstudioCliente] = useState<Cliente | null>(null);

  // Editar / excluir uma linha do relatório mensal de negociações do estúdio.
  // Cada linha vem de uma fonte: 'venda' (aprovada) ou 'negociacao' (perdida).
  type EditNegForm = {
    id: string;
    origem: 'venda' | 'negociacao';
    data: string;
    material: string;
    quantidade: string; // kg
    valor: string;     // R$ total
    motivo: string;
  };
  const [editNegOpen, setEditNegOpen] = useState(false);
  const [editNegForm, setEditNegForm] = useState<EditNegForm | null>(null);
  // Confirmação de exclusão de uma linha do relatório mensal.
  const [excRelOpen, setExcRelOpen] = useState(false);
  const [excRelLinha, setExcRelLinha] = useState<{ id: string; origem: 'venda' | 'negociacao' } | null>(null);
  // Força re-render quando uma negociação legada (localStorage) é alterada.
  const [negHistTick, setNegHistTick] = useState(0);

  // ── Modo de transferência de clientes entre vendedores ───────────────────────
  // Igual ao de Leads: entra num modo de seleção, marca os cards, escolhe o
  // vendedor de destino e transfere (atualiza o responsável).
  const [transferMode, setTransferMode] = useState(false);
  const [selectedClienteIds, setSelectedClienteIds] = useState<Set<string>>(new Set());
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);

  const isAdmin = currentUser?.role === 'gestor';

  // Vendedores que aparecem como abas (gestor + vendedores)
  const vendedores = data.users
    .filter(u => u.role === 'vendedor' || u.role === 'gestor')
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  // Vendedores disponíveis como destino da transferência (todos exceto o
  // usuário atual) — mesmas regras usadas na tela de Leads.
  const vendedoresTransfer = data.users.filter(
    u => (u.role === 'vendedor' || u.role === 'gestor' || u.role === 'representante_externo') && u.id !== currentUser?.id
  );

  const myClientes = data.clientes.filter(c => {
    // Quem o gestor vê: todos (padrão) ou só do vendedor selecionado na aba.
    // Cada vendedor vê apenas os seus.
    if (isAdmin) {
      if (filtroVendedorId && c.responsavelId !== filtroVendedorId) return false;
    } else {
      if (c.responsavelId !== currentUser?.id) return false;
    }
    return true;
  }).filter(c => {
    const q = search.toLowerCase();
    const matchSearch = !search || c.empresa.toLowerCase().includes(q) || c.comprador.toLowerCase().includes(q) || c.cidade.toLowerCase().includes(q);
    const matchEstado = !filterEstado || c.estado === filterEstado;
    const matchMaterial = !filterMaterial || c.materiais.includes(filterMaterial as Material);
    const matchStatus = !filterStatus || c.status === filterStatus;
    return matchSearch && matchEstado && matchMaterial && matchStatus;
  });

  // Contagem de clientes por vendedor (para as abas) — ignora busca/filtros
  const countPorVendedor = (vendedorId: string) =>
    data.clientes.filter(c => c.responsavelId === vendedorId).length;

  // Empresas que tiveram venda registrada no mês atual — ganham card verde + troféu
  const agora = new Date();
  const mesAtual = agora.getMonth() + 1;
  const anoAtual = agora.getFullYear();
  const empresasComVendaMes = new Set(
    data.vendas
      .filter(v => {
        if (!v.dataEmissao) return false;
        const partes = v.dataEmissao.split('T')[0].split('-').map(Number);
        return partes[0] === anoAtual && partes[1] === mesAtual;
      })
      .map(v => v.clienteNome?.toLowerCase().trim())
      .filter(Boolean)
  );
  const vendasNoMes = (empresa: string) =>
    !!empresa && empresasComVendaMes.has(empresa.toLowerCase().trim());

  // Recarrega os pinos sempre que o usuário logado muda.
  useEffect(() => {
    setPins(carregarPins(currentUser?.id || ''));
  }, [currentUser?.id]);

  // Migra registros antigos do navegador para o banco (uma única vez).
  useEffect(() => {
    migrarNegociacoesLocaisParaBanco(registrarNegociacaoCtx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A cada 1 minuto, reavalia pinos expirados (24h/7d) para reorganizar a lista.
  useEffect(() => {
    const i = setInterval(() => {
      setTick(t => t + 1);
      if (currentUser?.id) setPins(carregarPins(currentUser.id));
    }, 60000);
    return () => clearInterval(i);
  }, [currentUser?.id]);

  // Retorna 'sempre', um ISO (ainda válido) ou null (não fixado / expirado).
  const fixadoAte = (clienteId: string): string | null => {
    const until = pins[clienteId];
    if (!until) return null;
    if (until === 'sempre') return 'sempre';
    return new Date(until).getTime() > Date.now() ? until : null;
  };

  const fixarCliente = (clienteId: string, duracao: PinDuracao) => {
    if (!currentUser) return;
    let until: string;
    if (duracao === 'sempre') {
      until = 'sempre';
    } else {
      const ms = duracao === '24h' ? 24 * 3600 * 1000 : 7 * 24 * 3600 * 1000;
      until = new Date(Date.now() + ms).toISOString();
    }
    setPins(prev => {
      const next = { ...prev, [clienteId]: until };
      localStorage.setItem(pinsKey(currentUser.id), JSON.stringify(next));
      return next;
    });
    toast.success('Card fixado', {
      description: duracao === 'sempre'
        ? 'Este cliente vai aparecer antes dos outros até você desfixar.'
        : duracao === '24h'
        ? 'Fixado por 24 horas.'
        : 'Fixado por 7 dias.',
    });
  };

  const desfixarCliente = (clienteId: string) => {
    if (!currentUser) return;
    setPins(prev => {
      const next = { ...prev };
      delete next[clienteId];
      localStorage.setItem(pinsKey(currentUser.id), JSON.stringify(next));
      return next;
    });
    toast('Card desfixado');
  };

  // Ordena colocando os cards fixados (ativos) primeiro e, logo depois,
  // os clientes com venda registrada no mês atual. Quando o botão
  // "Negociações em aberto" está ativo, os clientes com negociação em
  // andamento aparecem logo após os fixados (antes dos demais).
  const myClientesOrdenados = [...myClientes].sort((a, b) => {
    const pa = fixadoAte(a.id) ? 3 : 0;
    const pb = fixadoAte(b.id) ? 3 : 0;
    if (pa !== pb) return pb - pa;
    if (ordenarNegAberta) {
      const na = a.negociacaoAberta ? 2 : 0;
      const nb = b.negociacaoAberta ? 2 : 0;
      if (na !== nb) return nb - na;
    }
    const va = vendasNoMes(a.empresa) ? 1 : 0;
    const vb = vendasNoMes(b.empresa) ? 1 : 0;
    return vb - va;
  });

  // NOTA: negociação aprovada/perdida e o registro da venda (em Vendas) já
  // fecham a negociação sozinhos (negociacaoAberta = false). Removemos o
  // encerramento automático de clientes com venda no mês — ele impedia abrir
  // uma nova negociação para um cliente que já tem venda registrada.

  const openNew = () => {
    setForm({ ...emptyCliente, responsavelId: currentUser?.id || '' });
    setIsEditing(false);
    setErro('');
    setFormOpen(true);
  };

  const openEdit = (c: Cliente) => {
    setForm({ ...c });
    setSelectedId(c.id);
    setIsEditing(true);
    setErro('');
    setFormOpen(true);
  };

  function detectarDuplicado(nomeEmpresa: string, ignorarClienteId?: string): { tipo: 'lead' | 'cliente'; empresa: string; responsavel: string } | null {
    if (!nomeEmpresa.trim() || nomeEmpresa.trim().length < 3) return null;
    const q = nomeEmpresa.toLowerCase().trim();

    // Ao editar um cliente, ignoramos os leads que correspondem à empresa que está
    // sendo editada — afinal, esse lead foi a origem do próprio cliente e não é
    // um duplicado real (pode ser o mesmo nome e até o mesmo vendedor).
    const ignorarNomeClienteEditado = ignorarClienteId
      ? data.clientes.find(c => c.id === ignorarClienteId)?.empresa?.toLowerCase().trim()
      : undefined;

    const clienteDup = data.clientes.find(c => {
      if (ignorarClienteId && c.id === ignorarClienteId) return false;
      return c.empresa?.toLowerCase().includes(q) || q.includes(c.empresa?.toLowerCase().trim());
    });
    if (clienteDup) {
      const responsavel = data.users.find(u => u.id === clienteDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'cliente', empresa: clienteDup.empresa, responsavel };
    }

    const leadDup = data.leads.find(l => {
      // Ignora o lead que é a origem do cliente sendo editado (mesmo nome de empresa).
      if (ignorarNomeClienteEditado && l.empresa?.toLowerCase().trim() === ignorarNomeClienteEditado) return false;
      return l.empresa?.toLowerCase().includes(q) || q.includes(l.empresa?.toLowerCase().trim());
    });
    if (leadDup) {
      const responsavel = data.users.find(u => u.id === leadDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'lead', empresa: leadDup.empresa, responsavel };
    }

    return null;
  }

  const duplicadoCliente = !isEditing
    ? detectarDuplicado(form.empresa)
    : detectarDuplicado(form.empresa, selectedId);

  const [erro, setErro] = useState('');

  const camposObrigatorios = [
    { campo: 'empresa',            valor: form.empresa,            rotulo: 'Empresa' },
    { campo: 'comprador',           valor: form.comprador,           rotulo: 'Comprador' },
    { campo: 'telefone',            valor: form.telefone,            rotulo: 'Telefone' },
    { campo: 'email',               valor: form.email,               rotulo: 'Email' },
    { campo: 'cnpj',                valor: form.cnpj,                 rotulo: 'CNPJ' },
    { campo: 'cidade',              valor: form.cidade,               rotulo: 'Cidade' },
    { campo: 'estado',              valor: form.estado,               rotulo: 'Estado' },
    { campo: 'condicaoPagamento',   valor: form.condicaoPagamento,    rotulo: 'Condição de Pagamento' },
    { campo: 'volumeMensal',        valor: form.volumeMensal > 0 ? String(form.volumeMensal) : '', rotulo: 'Volume Mensal' },
    { campo: 'ultimoContato',       valor: form.ultimoContato,        rotulo: 'Último Contato' },
    { campo: 'ultimoPedido',       valor: form.ultimoPedido,          rotulo: 'Último Pedido' },
    { campo: 'dataUltimaVisita',    valor: form.dataUltimaVisita,     rotulo: 'Data da última visita' },
    { campo: 'observacoes',         valor: form.observacoes,         rotulo: 'Observações' },
    { campo: 'materiais',           valor: form.materiais.length > 0 ? 'ok' : '', rotulo: 'Materiais Comprados' },
  ];

  // Ao editar, não exigimos que todos os campos estejam preenchidos — só o nome
  // da empresa. A exigência completa só vale ao criar um cliente novo.
  const camposFaltando = isEditing
    ? camposObrigatorios.filter(c => c.campo === 'empresa' && !String(c.valor ?? '').trim())
    : camposObrigatorios.filter(c => !String(c.valor ?? '').trim());

  const podeSalvar = camposFaltando.length === 0 && !duplicadoCliente;

  const handleSave = () => {
    if (camposFaltando.length > 0) {
      const lista = camposFaltando.map(c => c.rotulo).join(', ');
      setErro(`Preencha: ${lista}.`);
      return;
    }
    setErro('');
    if (isEditing) {
      updateCliente(selectedId, form);
    } else {
      addCliente(form);
    }
    setFormOpen(false);
  };

  const toggleMaterial = (m: Material) => {
    setForm(f => ({
      ...f,
      materiais: f.materiais.includes(m) ? f.materiais.filter(x => x !== m) : [...f.materiais, m],
    }));
  };

  // ── Abrir negociação (modal de criação) ──────────────────────────────────────
  const abrirNegCriar = (c: Cliente) => {
    setNegCliente(c);
    setNegEditando(false);
    setNegForm({ itens: [itemVazio()] });
    setNegCriarOpen(true);
  };

  // ── Editar negociação em aberto ─────────────────────────────────────────────
  // Pré-preenche o formulário com os itens já cadastrados e abre o mesmo modal
  // em modo edição (salvar sobrescreve os itens sem re-abrir a negociação).
  const abrirNegEditar = (c: Cliente) => {
    const itens = itensDoCliente(c);
    const formItens: NegFormItem[] = itens.length > 0
      ? itens.map(it => ({
          material: it.material,
          origem: it.origem || '',
          icms: it.icms != null ? String(it.icms) : '',
          ipi: it.ipi != null ? String(it.ipi) : '5',
          quantidade: String(it.quantidade || ''),
          precoPassado: String(it.precoPassado || ''),
          precoCliente: it.precoCliente != null ? String(it.precoCliente) : '',
        }))
      : [itemVazio()];
    setNegCliente(c);
    setNegEditando(true);
    setNegForm({ itens: formItens });
    setNegVerOpen(false);
    setNegCriarOpen(true);
  };

  // Helpers para manipular a lista de itens no formulário.
  const setItem = (idx: number, patch: Partial<NegFormItem>) =>
    setNegForm(f => ({ itens: f.itens.map((it, i) => (i === idx ? { ...it, ...patch } : it)) }));
  const removerItem = (idx: number) =>
    setNegForm(f => ({ itens: f.itens.length > 1 ? f.itens.filter((_, i) => i !== idx) : f.itens }));
  const adicionarItem = () => setNegForm(f => ({ itens: [...f.itens, itemVazio()] }));

  // Soma o valor total estimado de todos os itens (quantidade × preço que você
  // passou) já COM o IPI de cada item — o mesmo IPI que entra na venda final.
  const totalNegForm = negForm.itens.reduce(
    (s, it) => {
      const sub = (Number(it.quantidade) || 0) * (Number(it.precoPassado) || 0);
      const ipi = (Number(it.ipi) || 0) / 100;
      return s + sub * (1 + ipi);
    },
    0,
  );
  const baseNegForm = negForm.itens.reduce(
    (s, it) => s + (Number(it.quantidade) || 0) * (Number(it.precoPassado) || 0),
    0,
  );

  // Lista de itens para exibição: prefere negociacaoItens; se vazio, monta um item
  // único a partir dos campos legados (compatibilidade com negociações antigas).
  const itensDoCliente = (c: Cliente | null): NegociacaoItem[] => {
    if (!c) return [];
    if (c.negociacaoItens && c.negociacaoItens.length > 0) return c.negociacaoItens;
    if (c.negociacaoMaterial) {
      return [{
        material: c.negociacaoMaterial.split(', ').slice(-1)[0] as Material,
        quantidade: c.negociacaoQuantidade || 0,
        precoPassado: c.negociacaoPreco || 0,
        precoCliente: null,
      }];
    }
    return [];
  };
  const totalNegCliente = (c: Cliente | null) =>
    itensDoCliente(c).reduce((s, i) => {
      const sub = i.quantidade * i.precoPassado;
      const ipi = (i.ipi || 0) / 100;
      return s + sub * (1 + ipi);
    }, 0);

  // Excluir cliente (com confirmação)
  const abrirExcluir = (c: Cliente) => {
    setExcluirCliente(c);
    setExcluirOpen(true);
  };

  // ── Transferência de clientes entre vendedores ──────────────────────────────
  const toggleSelectCliente = (id: string) => {
    setSelectedClienteIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };
  const entrarTransferMode = () => {
    setTransferMode(true);
    setSelectedClienteIds(new Set());
    setTransferTargetId('');
  };
  const sairTransferMode = () => {
    setTransferMode(false);
    setSelectedClienteIds(new Set());
    setTransferTargetId('');
    setTransferConfirmOpen(false);
  };
  const destinoTransfer = data.users.find(u => u.id === transferTargetId);
  const abrirConfirmTransfer = () => {
    if (selectedClienteIds.size === 0) {
      toast.error('Selecione ao menos um cliente para transferir.');
      return;
    }
    if (!transferTargetId) {
      toast.error('Escolha o vendedor que vai receber os clientes.');
      return;
    }
    setTransferConfirmOpen(true);
  };
  const confirmarTransferencia = () => {
    if (!transferTargetId || selectedClienteIds.size === 0) return;
    const ids = Array.from(selectedClienteIds);
    ids.forEach(id => updateCliente(id, { responsavelId: transferTargetId }));
    toast.success(
      `${ids.length} cliente${ids.length !== 1 ? 's' : ''} transferido${ids.length !== 1 ? 's' : ''} para ${destinoTransfer?.name || 'o vendedor'}.`,
      { description: 'Eles saíram da sua lista e agora aparecem só para quem recebeu.' },
    );
    sairTransferMode();
  };

  // Abrir o "Estúdio" do cliente — tela com todas as informações e ações.
  const abrirEstudio = (c: Cliente) => {
    setEstudioCliente(c);
    setEstudioOpen(true);
  };

  // Atualiza o cliente do estúdio quando há mudança externa (ex.: aprovar negociação).
  useEffect(() => {
    if (estudioOpen && estudioCliente) {
      const atual = data.clientes.find(c => c.id === estudioCliente.id);
      if (atual && atual !== estudioCliente) setEstudioCliente(atual);
    }
  }, [data.clientes, estudioOpen, estudioCliente]);

  const confirmarExcluir = () => {
    if (!excluirCliente) return;
    const nome = excluirCliente.empresa;
    deleteCliente(excluirCliente.id).then(() => {
      toast.success('Cliente excluído', { description: `${nome} foi removido da aba Clientes.` });
    });
    setExcluirOpen(false);
    setExcluirCliente(null);
  };

  // Voltar cliente para Leads (coluna "Em contato")
  const voltarParaLeads = (c: Cliente) => {
    rebaixarClienteParaLead(c).then(() => {
      toast.success('Cliente voltou para Leads', {
        description: `${c.empresa} agora está na coluna "Em contato" do quadro de Leads.`,
      });
    });
  };

  const salvarNegociacao = () => {
    if (!negCliente) return;
    // Valida cada item: material, quantidade e preço que você passou são obrigatórios.
    // O preço que o cliente tem é opcional.
    const itensValidos = negForm.itens.filter(
      it => it.material && it.quantidade && it.precoPassado,
    );
    if (itensValidos.length === 0) {
      toast.error('Adicione ao menos um material com quantidade e preço que você passou.');
      return;
    }
    const itens: NegociacaoItem[] = itensValidos.map(it => ({
      material: it.material.trim(),
      quantidade: Number(it.quantidade) || 0,
      precoPassado: Number(it.precoPassado) || 0,
      precoCliente: it.precoCliente ? (Number(it.precoCliente) || null) : null,
      origem: it.origem || '',
      icms: it.icms ? (Number(it.icms) || null) : null,
      ipi: it.ipi ? (Number(it.ipi) || null) : null,
    }));
    // Mantém os campos antigos em sincronia com o primeiro item (compatibilidade).
    const primeiro = itens[0];
    updateCliente(negCliente.id, {
      negociacaoAberta: true,
      negociacaoMaterial: itens.map(i => i.material).join(', '),
      negociacaoQuantidade: itens.reduce((s, i) => s + i.quantidade, 0),
      negociacaoPreco: primeiro.precoPassado,
      negociacaoItens: itens,
      negociacaoMotivoPerda: '',
    });
    if (negEditando) {
      toast.success('Negociação atualizada!', {
        description: `Os dados da negociação de ${negCliente.empresa} foram salvos.`,
      });
    } else {
      toast.success('Negociação aberta!', {
        description: `${negCliente.empresa} ficou laranja enquanto a negociação estiver em andamento.`,
      });
    }
    setNegCriarOpen(false);
    setNegCliente(null);
    setNegEditando(false);
  };

  // ── Excluir negociação em aberto ─────────────────────────────────────────────
  const iniciarExcluirNeg = (c: Cliente) => {
    setExcluirNegCliente(c);
    setExcluirNegOpen(true);
  };

  const confirmarExcluirNeg = () => {
    if (!excluirNegCliente) return;
    const nome = excluirNegCliente.empresa;
    updateCliente(excluirNegCliente.id, {
      negociacaoAberta: false,
      negociacaoMaterial: '',
      negociacaoQuantidade: 0,
      negociacaoPreco: 0,
      negociacaoItens: [],
      negociacaoMotivoPerda: '',
    });
    toast.success('Negociação excluída', {
      description: `A negociação em aberto de ${nome} foi removida.`,
    });
    setExcluirNegOpen(false);
    setExcluirNegCliente(null);
    setNegVerOpen(false);
    setNegVerCliente(null);
  };

  // ── Exportar planilha de negociações ────────────────────────────────────────
  // Junta as negociações em aberto (clientes com negociação ativa) com o histórico
  // de negociações resolvidas (aprovadas + perdidas) e gera um arquivo .xlsx.
  const exportarNegociacoes = () => {
    const nomeVendedor = (id: string) => data.users.find(u => u.id === id)?.name || '—';

    // Negociações em aberto — um por cliente com negociação ativa.
    const abertas = data.clientes
      .filter(c => c.negociacaoAberta)
      .map(c => {
        const itens: NegociacaoItem[] = c.negociacaoItens && c.negociacaoItens.length > 0
          ? c.negociacaoItens
          : c.negociacaoMaterial
            ? [{ material: c.negociacaoMaterial.split(', ').slice(-1)[0], quantidade: c.negociacaoQuantidade || 0, precoPassado: c.negociacaoPreco || 0, precoCliente: null }]
            : [];
        return {
          cliente: { id: c.id, empresa: c.empresa, responsavelId: c.responsavelId },
          vendedor: nomeVendedor(c.responsavelId),
          vendedorId: c.responsavelId,
          itens,
        };
      });

    // Histórico resolvido — vem do banco (compartilhado entre todos os usuários
    // e dispositivos). Também inclui eventuais registros antigos do navegador
    // (localStorage) que ainda não foram migrados, sem duplicar por id.
    const doBanco: NegociacaoResolvida[] = data.negociacoesHist.map(n => ({
      id: n.id,
      clienteId: n.clienteId,
      empresa: n.empresa || data.clientes.find(c => c.id === n.clienteId)?.empresa || '(cliente removido)',
      vendedor: n.vendedorId ? nomeVendedor(n.vendedorId) : '—',
      vendedorId: n.vendedorId || '',
      data: n.data,
      status: n.status,
      material: n.material,
      quantidade: n.quantidade,
      preco: n.preco,
      motivo: n.motivo,
      itens: n.itens || [],
    }));
    const idsVistos = new Set(doBanco.map(n => n.id));
    const doLocal: NegociacaoResolvida[] = carregarNegociacoes()
      .filter(n => !idsVistos.has(n.id))
      .map(n => {
        const cli = data.clientes.find(c => c.id === n.clienteId);
        return {
          id: n.id,
          clienteId: n.clienteId,
          empresa: cli?.empresa || '(cliente removido)',
          vendedor: cli ? nomeVendedor(cli.responsavelId) : '—',
          vendedorId: cli?.responsavelId || '',
          data: n.data,
          status: n.status,
          material: n.material,
          quantidade: n.quantidade,
          preco: n.preco,
          motivo: n.motivo,
          itens: [],
        };
      });
    const resolvidas: NegociacaoResolvida[] = [...doBanco, ...doLocal];

    if (abertas.length === 0 && resolvidas.length === 0) {
      toast.info('Nada para exportar', {
        description: 'Ainda não há negociações registradas (em aberto, aprovadas ou perdidas).',
      });
      return;
    }

    try {
      const res = exportarNegociacoesPlanilha(abertas, resolvidas);
      if (res.linhas === 0) {
        toast.info('Nada para exportar', {
          description: 'Ainda não há negociações registradas (em aberto, aprovadas ou perdidas).',
        });
        return;
      }
      toast.success('Planilha de negociações gerada!', {
        description: `${res.linhas} linha(s) em ${res.abas} aba(s) (uma por vendedor + aba "Todas"). O arquivo foi salvo no seu computador.`,
      });
    } catch (err) {
      toast.error('Não foi possível gerar a planilha.', {
        description: err instanceof Error ? err.message : 'Tente novamente.',
      });
    }
  };

  // ── Ver negociação aberta (modal) ───────────────────────────────────────────
  const abrirNegVer = (c: Cliente) => {
    setNegVerCliente(c);
    setNegVerOpen(true);
  };

  // Monta a lista de itens de uma negociação a partir do cliente (preferindo
  // negociacaoItens; em seguida os campos legados, para negociações antigas).
  const itensDoClienteParaHist = (c: Cliente): NegociacaoItem[] => {
    if (c.negociacaoItens && c.negociacaoItens.length > 0) return c.negociacaoItens;
    if (c.negociacaoMaterial) {
      return [{
        material: c.negociacaoMaterial.split(', ').slice(-1)[0] as Material,
        quantidade: c.negociacaoQuantidade || 0,
        precoPassado: c.negociacaoPreco || 0,
        precoCliente: null,
      }];
    }
    return [];
  };

  // Data de hoje no formato YYYY-MM-DD (usada ao registrar a aprovação no histórico).
  const hojeStr = () => {
    const hoje = new Date();
    return `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
  };

  // Registra a aprovação no histórico, atualiza o cliente e leva para a tela de Vendas.
  // `itensAprovados` são os materiais que o cliente aceitou; `itensRestantes` são os que
  // não foram aprovados agora e seguem em aberto para uma próxima negociação.
  const finalizarAprovacao = (c: Cliente, itensAprovados: NegociacaoItem[], itensRestantes: NegociacaoItem[]) => {
    const data = hojeStr();
    registrarNegociacaoCtx({
      clienteId: c.id,
      empresa: c.empresa,
      vendedorId: c.responsavelId,
      data,
      status: 'aprovada',
      material: itensAprovados.length > 0 ? itensAprovados.map(i => i.material).join(', ') : (c.negociacaoMaterial || ''),
      quantidade: itensAprovados.length > 0 ? itensAprovados.reduce((s, i) => s + i.quantidade, 0) : (c.negociacaoQuantidade || 0),
      preco: itensAprovados.length > 0
        ? itensAprovados.reduce((s, i) => s + i.quantidade * i.precoPassado * (1 + (i.ipi || 0) / 100), 0)
        : (c.negociacaoPreco || 0),
      itens: itensAprovados,
      motivo: '',
    });
    if (itensRestantes.length > 0) {
      // Sobrou material não aprovado: mantém a negociação aberta só com o que restou,
      // para o vendedor renegociar ou registrar perda depois.
      updateCliente(c.id, {
        negociacaoAberta: true,
        negociacaoMaterial: itensRestantes.map(i => i.material).join(', '),
        negociacaoQuantidade: itensRestantes.reduce((s, i) => s + i.quantidade, 0),
        negociacaoPreco: itensRestantes[0]?.precoPassado ?? 0,
        negociacaoItens: itensRestantes,
        negociacaoMotivoPerda: '',
      });
      const total = itensAprovados.length + itensRestantes.length;
      toast.success(`${itensAprovados.length} de ${total} materiais aprovados`, {
        description: `${c.empresa}: ${itensRestantes.length} material(is) segue(m) em aberto para renegociar. Vá para Vendas registrar o pedido.`,
      });
    } else {
      // Todos os materiais aprovados: encerra a negociação e o card volta ao normal.
      updateCliente(c.id, { negociacaoAberta: false });
      toast.success('Negociação aprovada e encerrada', {
        description: `${c.empresa} voltou ao normal. Vá para Vendas para registrar o pedido.`,
      });
    }
    setAprovarSelOpen(false);
    setAprovarSelecao({});
    setNegVerOpen(false);
    setNegVerCliente(null);
    navigate('/vendas', {
      state: {
        openForm: true,
        clienteId: c.id,
        empresa: c.empresa,
        condicaoPagamento: c.condicaoPagamento,
      },
    });
  };

  // Inicia a aprovação: com 1 material aprova tudo direto; com mais de 1, abre a
  // seleção para o vendedor marcar quais materiais o cliente aprovou de fato.
  const iniciarAprovacao = (c: Cliente) => {
    const itens = itensDoCliente(c);
    if (itens.length <= 1) {
      finalizarAprovacao(c, itens, []);
      return;
    }
    const tudo: Record<number, boolean> = {};
    itens.forEach((_, i) => { tudo[i] = true; });
    setAprovarSelecao(tudo);
    setAprovarSelOpen(true);
  };

  // Confirma a aprovação parcial após o vendedor marcar os materiais na tela.
  const confirmarAprovacaoParcial = () => {
    if (!negVerCliente) return;
    const itens = itensDoCliente(negVerCliente);
    const aprovados = itens.filter((_, i) => aprovarSelecao[i]);
    if (aprovados.length === 0) {
      toast.error('Selecione ao menos um material aprovado.');
      return;
    }
    const restantes = itens.filter((_, i) => !aprovarSelecao[i]);
    finalizarAprovacao(negVerCliente, aprovados, restantes);
  };

  // Perder → abrir modal do motivo
  const iniciarPerda = () => {
    setTextoMotivoPerda('');
    setPerdaOpen(true);
  };

  const confirmarPerda = () => {
    if (!negVerCliente) return;
    if (!textoMotivoPerda.trim()) {
      toast.error('Escreva o motivo da perda.');
      return;
    }
    updateCliente(negVerCliente.id, {
      negociacaoAberta: false,
      negociacaoMotivoPerda: textoMotivoPerda.trim(),
    });
    // Registra no histórico mensal como perdida (com o motivo e os itens).
    const itens = itensDoClienteParaHist(negVerCliente);
    const hoje = new Date();
    const data = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
    registrarNegociacaoCtx({
      clienteId: negVerCliente.id,
      empresa: negVerCliente.empresa,
      vendedorId: negVerCliente.responsavelId,
      data,
      status: 'perdida',
      material: itens.length > 0 ? itens.map(i => i.material).join(', ') : (negVerCliente.negociacaoMaterial || ''),
      quantidade: itens.length > 0 ? itens.reduce((s, i) => s + i.quantidade, 0) : (negVerCliente.negociacaoQuantidade || 0),
      preco: itens.length > 0
        ? itens.reduce((s, i) => s + i.quantidade * i.precoPassado * (1 + (i.ipi || 0) / 100), 0)
        : (negVerCliente.negociacaoPreco || 0),
      itens,
      motivo: textoMotivoPerda.trim(),
    });
    toast.error('Negociação registrada como perdida.', {
      description: `Motivo: ${textoMotivoPerda.trim()}`,
    });
    setPerdaOpen(false);
    setNegVerOpen(false);
    setNegVerCliente(null);
  };

  // ── Editar / excluir linhas do relatório mensal de negociações ──────────────
  const abrirEdicaoRel = (l: { id: string; origem: 'venda' | 'negociacao'; data: string; material: string; quantidade: number; valor: number; status: string; motivo: string }) => {
    setEditNegForm({
      id: l.id,
      origem: l.origem,
      data: l.data,
      material: l.material === '—' ? '' : l.material,
      quantidade: String(l.quantidade || ''),
      valor: String(l.valor || ''),
      motivo: l.motivo || '',
    });
    setEditNegOpen(true);
  };

  // Aceita valores digitados no formato pt-BR (1.234,56) ou simples (1234.56).
  const parseNumeroBR = (s: string): number => {
    if (!s) return 0;
    const limpo = s.replace(/\s/g, '').replace(/\./g, '').replace(',', '.');
    const n = Number(limpo);
    return isNaN(n) ? 0 : n;
  };

  const salvarEdicaoRel = async () => {
    if (!editNegForm) return;
    const { id, origem, data: dataStr, material, quantidade, valor, motivo } = editNegForm;
    const qtd = parseNumeroBR(quantidade);
    const val = parseNumeroBR(valor);

    if (origem === 'venda') {
      const update: { dataEmissao?: string; totalKg: number; valorTotal: number } = {
        totalKg: qtd,
        valorTotal: val,
      };
      if (dataStr) update.dataEmissao = dataStr + 'T12:00:00';
      await updateVenda(id, update);
    } else {
      const dbReg = data.negociacoesHist.find(n => n.id === id);
      if (dbReg) {
        await updateNegociacaoHist(id, {
          data: dataStr,
          material,
          quantidade: qtd,
          preco: val,
          motivo,
        });
      } else {
        // Registro legado (ainda no localStorage): atualiza localmente.
        const locais = carregarNegociacoes();
        const idx = locais.findIndex(n => n.id === id);
        if (idx >= 0) {
          locais[idx] = { ...locais[idx], data: dataStr, material, quantidade: qtd, preco: val, motivo };
          salvarNegociacoes(locais);
        }
        setNegHistTick(t => t + 1);
        toast.success('Negociação atualizada!');
      }
    }
    setEditNegOpen(false);
    setEditNegForm(null);
  };

  const confirmarExcluirRel = async () => {
    if (!excRelLinha) return;
    const { id, origem } = excRelLinha;
    if (origem === 'venda') {
      await deleteVenda(id);
    } else {
      const dbReg = data.negociacoesHist.find(n => n.id === id);
      if (dbReg) {
        await deleteNegociacaoHist(id);
      } else {
        const locais = carregarNegociacoes().filter(n => n.id !== id);
        salvarNegociacoes(locais);
        setNegHistTick(t => t + 1);
        toast.success('Negociação excluída.');
      }
    }
    setExcRelOpen(false);
    setExcRelLinha(null);
  };

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Clientes</h1>
          <p className="text-muted-foreground text-sm mt-0.5">
            {myClientes.length} {myClientes.length === 1 ? 'cliente' : 'clientes'} cadastrados
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Button variant="outline" onClick={exportarNegociacoes}>
            <Download className="w-4 h-4 mr-1.5" /> Exportar Negociações
          </Button>
          <Button
            size="sm"
            variant={transferMode ? 'default' : 'outline'}
            onClick={() => (transferMode ? sairTransferMode() : entrarTransferMode())}
            title="Transferir clientes para outro vendedor"
          >
            <ArrowLeftRight className="w-4 h-4 mr-1.5" /> Transferir
          </Button>
          <Button onClick={openNew}>
            <Plus className="w-4 h-4 mr-1.5" /> Novo Cliente
          </Button>
        </div>
      </div>

      {/* Abas por vendedor (só gestor) */}
      {isAdmin && (
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium text-muted-foreground hidden sm:inline">Vendedor:</span>
          <div className="flex gap-1.5 flex-wrap">
            <button
              onClick={() => setFiltroVendedorId('')}
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                filtroVendedorId === ''
                  ? "bg-primary text-primary-foreground border-primary shadow-sm"
                  : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
              )}
            >
              Todos
              <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", filtroVendedorId === '' ? "bg-primary-foreground/20" : "bg-muted")}>{data.clientes.length}</span>
            </button>
            {vendedores.map(v => {
              const n = countPorVendedor(v.id);
              const ativo = filtroVendedorId === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => setFiltroVendedorId(v.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-all",
                    ativo
                      ? "bg-primary text-primary-foreground border-primary shadow-sm"
                      : "bg-card text-muted-foreground border-border hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  {v.avatar ? (
                    <img src={v.avatar} alt={v.name} className="w-4 h-4 rounded-full object-cover" />
                  ) : (
                    <span className={cn("w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0", ativo ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-primary")}>
                      {v.name.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-28 truncate">{v.name.split(' ')[0]}</span>
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full", ativo ? "bg-primary-foreground/20" : "bg-muted")}>{n}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Buscar empresa, comprador, cidade..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Select value={filterEstado || 'all'} onValueChange={v => setFilterEstado(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-28"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterMaterial} onValueChange={v => setFilterMaterial(v === 'all' ? '' : v as Material)}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Material" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            {MATERIAIS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterStatus || 'all'} onValueChange={v => setFilterStatus(v === 'all' ? '' : v)}>
          <SelectTrigger className="w-36"><SelectValue placeholder="Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="ativo">Ativo</SelectItem>
            <SelectItem value="inativo">Inativo</SelectItem>
            <SelectItem value="em_risco">Em risco</SelectItem>
          </SelectContent>
        </Select>
        <Button
          type="button"
          variant={ordenarNegAberta ? 'default' : 'outline'}
          onClick={() => setOrdenarNegAberta(v => !v)}
          className="gap-1.5"
          title="Trazer os clientes com negociação em andamento para o topo"
        >
          <Handshake className="w-4 h-4" />
          Negociações em aberto
          <span className={cn(
            "ml-0.5 text-[10px] px-1.5 py-0.5 rounded-full",
            ordenarNegAberta ? "bg-primary-foreground/20" : "bg-muted text-muted-foreground"
          )}>
            {myClientes.filter(c => !!c.negociacaoAberta).length}
          </span>
        </Button>
      </div>

      {/* Cards de clientes */}
      {myClientes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-card/40 py-16 text-center">
          <Building2 className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-foreground font-medium">Nenhum cliente cadastrado ainda</p>
          <p className="text-sm text-muted-foreground mt-1">
            Clique em <span className="font-semibold text-foreground">Novo Cliente</span> para registrar o primeiro.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {myClientesOrdenados.map(c => {
            const si = statusInfo[c.status];
            const temVendaMes = vendasNoMes(c.empresa);
            const emNegociacao = !!c.negociacaoAberta;
            const fixado = fixadoAte(c.id);

            // Já teve venda algum dia, mas faz 60+ dias sem nenhuma venda nova → card vermelho.
            const vendasDoCliente = data.vendas
              .filter(v => (v.clienteId && v.clienteId === c.id) || (v.clienteNome && v.clienteNome.toLowerCase().trim() === c.empresa.toLowerCase().trim()))
              .filter(v => !!v.dataEmissao)
              .sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime());
            const semVenda60 = (() => {
              if (vendasDoCliente.length === 0) return false; // nunca vendeu → não marca
              if (temVendaMes) return false; // vendeu no mês atual → saudável
              const ultima = new Date(vendasDoCliente[0].dataEmissao).getTime();
              return (agora.getTime() - ultima) >= 60 * 24 * 3600 * 1000;
            })();

            return (
              <div
                key={c.id}
                className={cn(
                  "group rounded-xl border p-6 flex flex-col gap-4 hover:shadow-md transition-all relative",
                  fixado && "ring-2 ring-primary/70 shadow-sm",
                  emNegociacao
                    ? "bg-amber-50 dark:bg-amber-950/40 border-amber-400 dark:border-amber-600"
                    : temVendaMes
                    ? "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-400 dark:border-emerald-600"
                    : semVenda60
                    ? "bg-red-50 dark:bg-red-950/40 border-red-400 dark:border-red-600"
                    : "bg-card border-border hover:border-primary/40"
                )}
              >
                {/* topo: ícone + nome da empresa + status + pin */}
                {transferMode && (
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleSelectCliente(c.id); }}
                    className={cn(
                      "absolute top-2 left-2 z-10 rounded transition-colors",
                      selectedClienteIds.has(c.id)
                        ? "text-primary"
                        : "text-muted-foreground/60 hover:text-foreground"
                    )}
                    title={selectedClienteIds.has(c.id) ? 'Selecionado' : 'Selecionar'}
                  >
                    {selectedClienteIds.has(c.id)
                      ? <CheckSquare className="w-5 h-5" />
                      : <Square className="w-5 h-5" />}
                  </button>
                )}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={cn("w-11 h-11 rounded-lg flex items-center justify-center shrink-0", emNegociacao ? "bg-amber-500/15" : temVendaMes ? "bg-emerald-500/15" : semVenda60 ? "bg-red-500/15" : "bg-primary/10")}>
                      {emNegociacao
                        ? <Handshake className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                        : temVendaMes
                        ? <Trophy className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                        : semVenda60
                        ? <AlertCircle className="w-5 h-5 text-red-600 dark:text-red-400" />
                        : <Building2 className="w-5 h-5 text-primary" />}
                    </div>
                    <div className="min-w-0">
                      <p className={cn("font-semibold text-lg truncate leading-tight", emNegociacao ? "text-amber-800 dark:text-amber-200" : temVendaMes ? "text-emerald-800 dark:text-emerald-200" : semVenda60 ? "text-red-800 dark:text-red-200" : "text-foreground")}>{c.empresa || 'Sem nome'}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          title={fixado ? 'Gerenciar fixação' : 'Fixar card'}
                          className={cn(
                            "inline-flex items-center justify-center w-7 h-7 rounded-full border transition-all",
                            fixado
                              ? "bg-primary text-primary-foreground border-primary shadow-sm"
                              : "bg-card text-muted-foreground border-border opacity-0 group-hover:opacity-100 hover:border-primary/50 hover:text-primary"
                          )}
                        >
                          <Pin className={cn("w-3.5 h-3.5", fixado && "fill-current")} />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => fixarCliente(c.id, '24h')}>
                          <Pin className="w-3.5 h-3.5 mr-2" /> Fixar por 24 horas
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => fixarCliente(c.id, '7d')}>
                          <Pin className="w-3.5 h-3.5 mr-2" /> Fixar por 7 dias
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => fixarCliente(c.id, 'sempre')}>
                          <Pin className="w-3.5 h-3.5 mr-2" /> Fixar para sempre
                        </DropdownMenuItem>
                        {fixado && (
                          <DropdownMenuItem onClick={() => desfixarCliente(c.id)} className="text-destructive focus:text-destructive">
                            <PinOff className="w-3.5 h-3.5 mr-2" /> Desfixar
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <span className={cn("inline-flex items-center gap-1.5 text-[11px] px-2 py-1 rounded-full font-medium", si.className)}>
                      {si.icon}{si.label}
                    </span>
                  </div>
                </div>

                {/* aviso de inatividade de vendas */}
                {semVenda60 && (
                  <span className="inline-flex items-center gap-1 text-[11px] bg-red-500/15 text-red-700 dark:text-red-300 px-2 py-0.5 rounded-full font-semibold w-fit">
                    <AlertCircle className="w-3 h-3" /> Sem venda há +60 dias
                  </span>
                )}

                {/* botões: Estúdio Cliente + (se houver negociação em aberto) Abrir Negociação */}
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                  <Button
                    size="sm"
                    className="h-8 gap-1.5 px-4"
                    onClick={() => abrirEstudio(c)}
                  >
                    <DoorOpen className="w-3.5 h-3.5" /> Estúdio Cliente
                  </Button>
                  {emNegociacao && (
                    <Button
                      size="sm"
                      className="h-8 gap-1.5 px-4 bg-amber-500 text-white hover:bg-amber-600"
                      onClick={() => abrirNegVer(c)}
                    >
                      <Handshake className="w-3.5 h-3.5" /> Abrir Negociação
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Estúdio do Cliente — todas as informações + ações */}
      <Dialog open={estudioOpen} onOpenChange={setEstudioOpen}>
        <DialogContent className="max-w-6xl sm:max-w-6xl w-full">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              {estudioCliente?.empresa || 'Cliente'}
            </DialogTitle>
          </DialogHeader>
          {estudioCliente && (() => {
            const c = estudioCliente;
            const si = statusInfo[c.status];
            const resp = data.users.find(u => u.id === c.responsavelId)?.name || '—';
            const temVendaMes = vendasNoMes(c.empresa);
            const emNegociacao = !!c.negociacaoAberta;
            const analiseLabel = c.analiseCredito === 'sim' ? 'Aprovada'
              : c.analiseCredito === 'nao' ? 'Não solicitada'
              : c.analiseCredito === 'em_andamento' ? 'Em andamento'
              : c.analiseCredito === 'informacoes_solicitadas' ? 'Informações solicitadas'
              : 'Reprovada';
            const fmtData = (d: string) => d ? new Date(d + 'T12:00:00').toLocaleDateString('pt-BR') : '—';

            // Data do último pedido = data da venda mais recente deste cliente.
            // Procura do mês atual para trás; se não houver nenhuma venda, fica em branco.
            const vendasDoCliente = data.vendas
              .filter(v => (v.clienteId && v.clienteId === c.id) || (v.clienteNome && v.clienteNome.toLowerCase().trim() === c.empresa.toLowerCase().trim()))
              .filter(v => !!v.dataEmissao)
              .sort((a, b) => new Date(b.dataEmissao).getTime() - new Date(a.dataEmissao).getTime());
            const dataUltimoPedido = vendasDoCliente.length > 0 ? vendasDoCliente[0].dataEmissao.split('T')[0] : '';
            const fmtUltimoPedido = dataUltimoPedido ? new Date(dataUltimoPedido + 'T12:00:00').toLocaleDateString('pt-BR') : '';

            // ── Relatório de negociações do mês atual ─────────────────────────────
            // Combina vendas do mês (status "Aprovada") com negociações perdidas
            // registradas no mês (status "Perdida" + motivo). Filtra só o mês/ano
            // atuais → zera automaticamente a cada virada de mês.
            const negociacoesMes = vendasDoCliente.filter(v => {
              const partes = v.dataEmissao.split('T')[0].split('-').map(Number);
              return partes[0] === anoAtual && partes[1] === mesAtual;
            });
            const perdidasMes = [
              ...data.negociacoesHist,
              ...carregarNegociacoes().filter(ln => !data.negociacoesHist.some(db => db.id === ln.id)),
            ]
              .filter(n => n.clienteId === c.id && n.status === 'perdida')
              .filter(n => {
                const partes = n.data.split('-').map(Number);
                return partes[0] === anoAtual && partes[1] === mesAtual;
              });
            type LinhaRel = {
              id: string; origem: 'venda' | 'negociacao'; data: string;
              material: string; quantidade: number;
              valor: number; status: 'aprovada' | 'perdida'; motivo: string;
            };
            const linhasRelatorio: LinhaRel[] = [
              ...negociacoesMes.map<LinhaRel>(v => ({
                id: v.id, origem: 'venda', data: v.dataEmissao.split('T')[0],
                material: (v.materiais || []).map(m => m.material).join(', ') || '—',
                quantidade: v.totalKg || 0, valor: v.valorTotal || 0,
                status: 'aprovada', motivo: '',
              })),
              ...perdidasMes.map<LinhaRel>(n => ({
                id: n.id, origem: 'negociacao', data: n.data, material: n.material || '—',
                quantidade: n.quantidade || 0, valor: n.preco || 0,
                status: 'perdida', motivo: n.motivo,
              })),
            ].sort((a, b) => new Date(b.data + 'T12:00:00').getTime() - new Date(a.data + 'T12:00:00').getTime());

            const aprovadasCount = linhasRelatorio.filter(l => l.status === 'aprovada').length;
            const perdidasCount = linhasRelatorio.filter(l => l.status === 'perdida').length;
            const totalMesKg = linhasRelatorio.filter(l => l.status === 'aprovada').reduce((s, l) => s + l.quantidade, 0);
            const totalMesValor = linhasRelatorio.filter(l => l.status === 'aprovada').reduce((s, l) => s + l.valor, 0);
            const fmtMoeda = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
            const MESES_CURTO = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
            return (
              <ScrollArea className="max-h-[68vh]" key={c.id + '-' + negHistTick}>
                <div className="pr-4 space-y-4">
                  {/* resumo rápido */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={cn("inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded-full font-medium", si.className)}>{si.icon}{si.label}</span>
                    {emNegociacao && (
                      <span className="inline-flex items-center gap-1 text-xs bg-amber-500/15 text-amber-700 dark:text-amber-300 px-2 py-1 rounded-full font-semibold">
                        <Handshake className="w-3 h-3" /> Negociação em aberto
                      </span>
                    )}
                    {temVendaMes && (
                      <span className="inline-flex items-center gap-1 text-xs bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-1 rounded-full font-semibold">
                        <Trophy className="w-3 h-3" /> Venda este mês
                      </span>
                    )}
                  </div>

                  {/* contato */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="rounded-lg border border-border bg-card/50 p-3 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Contato</p>
                      <p className="text-sm text-foreground">{c.comprador || '—'}</p>
                      {c.telefone && <p className="text-xs flex items-center gap-1.5 text-muted-foreground"><Phone className="w-3 h-3" />{c.telefone}</p>}
                      {c.email && <p className="text-xs flex items-center gap-1.5 text-muted-foreground truncate"><Mail className="w-3 h-3" />{c.email}</p>}
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Localização</p>
                      <p className="text-sm text-foreground flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-primary" />{c.cidade || '—'}/{c.estado}</p>
                      <p className="text-xs text-muted-foreground">CNPJ: {c.cnpj || '—'}</p>
                    </div>
                  </div>

                  {/* comerciais */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Volume Mensal</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{c.volumeMensal ? c.volumeMensal.toLocaleString('pt-BR') : 0} kg</p>
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Cond. Pagamento</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{c.condicaoPagamento || '—'}</p>
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Análise de Crédito</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{analiseLabel}</p>
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Responsável</p>
                      <p className="text-sm font-semibold text-foreground mt-0.5">{resp}</p>
                    </div>
                  </div>

                  {/* materiais + embalagens */}
                  <div className="space-y-2">
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1.5">Materiais Comprados</p>
                      <div className="flex flex-wrap gap-1.5">
                        {(c.materiais || []).length === 0 ? (
                          <span className="text-xs text-muted-foreground/60">Sem materiais</span>
                        ) : (c.materiais || []).map(m => (
                          <span key={m} className="text-[11px] bg-primary/10 text-primary px-2 py-0.5 rounded font-medium">{m}</span>
                        ))}
                      </div>
                    </div>
                    {(c.recebeBag || c.recebeSacariaLisa) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {c.recebeBag && <span className="text-[11px] bg-chart-2/15 text-chart-2 px-2 py-0.5 rounded-full font-medium">Recebe em bag</span>}
                      {c.recebeSacariaLisa && <span className="text-[11px] bg-chart-3/15 text-chart-3 px-2 py-0.5 rounded-full font-medium">Recebe sacaria lisa</span>}
                    </div>
                    )}
                  </div>

                  {/* datas */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Último Contato</p>
                      <p className="text-sm text-foreground mt-0.5">{fmtData(c.ultimoContato)}</p>
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Último Pedido</p>
                      <p className="text-sm text-foreground mt-0.5">{fmtUltimoPedido || <span className="text-muted-foreground/50">—</span>}</p>
                    </div>
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-[10px] font-semibold text-muted-foreground uppercase">Última Visita</p>
                      <p className="text-sm text-foreground mt-0.5">{fmtData(c.dataUltimaVisita)}</p>
                    </div>
                  </div>

                  {/* observações */}
                  {c.observacoes && (
                    <div className="rounded-lg border border-border bg-card/50 p-3">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Observações</p>
                      <p className="text-sm text-foreground whitespace-pre-wrap">{c.observacoes}</p>
                    </div>
                  )}

                  {/* negociação em aberto (resumo) */}
                  {emNegociacao && (
                    <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-3 space-y-1.5">
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-300 uppercase tracking-wide">Negociação em aberto</p>
                      {itensDoCliente(c).length > 0 ? (
                        <div className="space-y-1">
                          {itensDoCliente(c).map((it, i) => (
                            <p key={i} className="text-sm text-foreground">
                              {it.material} · {it.quantidade.toLocaleString('pt-BR')} kg · {it.precoPassado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg
                              {it.origem && (
                                <span className="text-muted-foreground"> · {it.origem === 'importado' ? 'Importado' : 'Nacional'}</span>
                              )}
                              {it.icms != null && (
                                <span className="text-muted-foreground"> · ICMS {Number(it.icms).toLocaleString('pt-BR')}%</span>
                              )}
                              {it.precoCliente != null && (
                                <span className="text-muted-foreground"> (cliente: {it.precoCliente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg)</span>
                              )}
                            </p>
                          ))}
                          {totalNegCliente(c) > 0 && (
                            <p className="text-xs text-muted-foreground pt-1">
                              Total estimado: <span className="font-semibold text-foreground">
                                {totalNegCliente(c).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </span>
                            </p>
                          )}
                        </div>
                      ) : (
                        <p className="text-sm text-foreground">Em andamento</p>
                      )}
                    </div>
                  )}

                  {/* ── Relatório de negociações do mês ─────────────────────────── */}
                  <div className="rounded-lg border border-border bg-card/50 p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Handshake className="w-4 h-4 text-primary" />
                        <p className="text-sm font-semibold text-foreground">
                          Negociações de {MESES_CURTO[mesAtual - 1]}/{anoAtual}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {aprovadasCount} aprovada{aprovadasCount === 1 ? '' : 's'}
                        </span>
                        <span className="inline-flex items-center gap-1 text-red-600 dark:text-red-400">
                          <XCircle className="w-3.5 h-3.5" /> {perdidasCount} perdida{perdidasCount === 1 ? '' : 's'}
                        </span>
                      </div>
                    </div>

                    {linhasRelatorio.length === 0 ? (
                      <p className="text-sm text-muted-foreground/70 py-2 text-center">
                        Nenhuma negociação registrada para {c.empresa} em {MESES_CURTO[mesAtual - 1]}.
                      </p>
                    ) : (
                      <>
                        <div className="overflow-x-auto -mx-1">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="text-[11px] text-muted-foreground uppercase tracking-wide border-b border-border">
                                <th className="text-left font-medium py-1.5 px-2">Data</th>
                                <th className="text-left font-medium py-1.5 px-2">Material</th>
                                <th className="text-right font-medium py-1.5 px-2">Qtd.</th>
                                <th className="text-right font-medium py-1.5 px-2">Valor</th>
                                <th className="text-left font-medium py-1.5 px-2">Status</th>
                                <th className="text-right font-medium py-1.5 px-2">Ações</th>
                              </tr>
                            </thead>
                            <tbody>
                              {linhasRelatorio.map(l => (
                                <tr key={l.id} className="border-b border-border/60 last:border-0 align-top">
                                  <td className="py-1.5 px-2 text-muted-foreground whitespace-nowrap">{new Date(l.data + 'T12:00:00').toLocaleDateString('pt-BR')}</td>
                                  <td className="py-1.5 px-2 text-foreground truncate max-w-40">{l.material}</td>
                                  <td className="py-1.5 px-2 text-right text-foreground whitespace-nowrap">{l.quantidade.toLocaleString('pt-BR')} kg</td>
                                  <td className="py-1.5 px-2 text-right font-semibold text-foreground whitespace-nowrap">{l.valor > 0 ? fmtMoeda(l.valor) : '—'}</td>
                                  <td className="py-1.5 px-2">
                                    {l.status === 'aprovada' ? (
                                      <span className="inline-flex items-center gap-1 text-[11px] bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                                        <CheckCircle2 className="w-3 h-3" /> Aprovada
                                      </span>
                                    ) : (
                                      <div className="space-y-0.5">
                                        <span className="inline-flex items-center gap-1 text-[11px] bg-red-500/15 text-red-700 dark:text-red-300 px-2 py-0.5 rounded-full font-semibold">
                                          <XCircle className="w-3 h-3" /> Perdida
                                        </span>
                                        {l.motivo && (
                                          <p className="text-[11px] text-muted-foreground leading-tight">{l.motivo}</p>
                                        )}
                                      </div>
                                    )}
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <div className="flex items-center justify-end gap-1">
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0"
                                        title="Editar negociação"
                                        onClick={() => abrirEdicaoRel(l)}
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </Button>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        title="Excluir negociação"
                                        onClick={() => { setExcRelLinha(l); setExcRelOpen(true); }}
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        <div className="flex items-center justify-between gap-3 pt-2 border-t border-border">
                          <div className="text-xs text-muted-foreground">
                            Total aprovado: <span className="font-semibold text-foreground">{totalMesKg.toLocaleString('pt-BR')} kg</span>
                          </div>
                          <div className="text-sm">
                            <span className="text-muted-foreground">Faturado: </span>
                            <span className="font-bold text-primary">{fmtMoeda(totalMesValor)}</span>
                          </div>
                        </div>
                      </>
                    )}
                    <p className="text-[11px] text-muted-foreground/70">
                      Este relatório reinicia automaticamente a cada virada de mês.
                    </p>
                  </div>
                </div>
              </ScrollArea>
            );
          })()}

          <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              variant="outline"
              onClick={() => { setEstudioOpen(false); if (estudioCliente) voltarParaLeads(estudioCliente); }}
              className="gap-1.5"
            >
              <Undo2 className="w-4 h-4" /> Voltar p/ Leads
            </Button>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => { if (estudioCliente) abrirExcluir(estudioCliente); }}
                className="gap-1.5 border-destructive/40 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="w-4 h-4" /> Excluir
              </Button>
              <Button
                variant="outline"
                onClick={() => { setEstudioOpen(false); if (estudioCliente) openEdit(estudioCliente); }}
                className="gap-1.5"
              >
                <Pencil className="w-4 h-4" /> Editar
              </Button>
              {estudioCliente?.negociacaoAberta ? (
                <Button
                  className="gap-1.5 bg-amber-500 text-white hover:bg-amber-600"
                  onClick={() => { if (estudioCliente) { setEstudioOpen(false); abrirNegVer(estudioCliente); } }}
                >
                  <Handshake className="w-4 h-4" /> Abrir Negociação
                </Button>
              ) : (
                <Button
                  className="gap-1.5"
                  onClick={() => { if (estudioCliente) { setEstudioOpen(false); abrirNegCriar(estudioCliente); } }}
                >
                  <Handshake className="w-4 h-4" /> Abrir Negociação
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Cliente' : 'Novo Cliente'}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="grid grid-cols-2 gap-4 pr-4">
              <div className="space-y-1 col-span-2">
                <Label className="text-xs">Empresa *</Label>
                <Input
                  value={form.empresa}
                  onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}
                  className={duplicadoCliente ? 'border-amber-400 focus-visible:ring-amber-400' : ''}
                />
                {duplicadoCliente && (
                  <div className="flex items-start gap-2 mt-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Empresa já cadastrada como <span className="font-semibold">{duplicadoCliente.tipo === 'lead' ? 'lead' : 'cliente'}</span> pelo <span className="font-semibold">{duplicadoCliente.responsavel}</span>: &ldquo;{duplicadoCliente.empresa}&rdquo;
                    </p>
                  </div>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Comprador <span className="text-destructive">*</span></Label>
                <Input value={form.comprador} onChange={e => setForm(f => ({ ...f, comprador: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Telefone <span className="text-destructive">*</span></Label>
                <Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email <span className="text-destructive">*</span></Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">CNPJ <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))}
                  inputMode="numeric"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cidade <span className="text-destructive">*</span></Label>
                <Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estado <span className="text-destructive">*</span></Label>
                <Select value={form.estado} onValueChange={v => setForm(f => ({ ...f, estado: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cond. de Pagamento <span className="text-destructive">*</span></Label>
                <Input
                  placeholder="Ex: 30/60/90, 28 DDL, À vista..."
                  value={form.condicaoPagamento}
                  onChange={e => setForm(f => ({ ...f, condicaoPagamento: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Volume Mensal (kg) <span className="text-destructive">*</span></Label>
                <Input type="number" value={form.volumeMensal || ''} onChange={e => setForm(f => ({ ...f, volumeMensal: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Status <span className="text-destructive">*</span></Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as Cliente['status'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                    <SelectItem value="em_risco">Em risco</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Análise de Crédito <span className="text-destructive">*</span></Label>
                <Select value={form.analiseCredito} onValueChange={v => setForm(f => ({ ...f, analiseCredito: v as Cliente['analiseCredito'] }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sim">Aprovada</SelectItem>
                    <SelectItem value="nao">Não solicitada</SelectItem>
                    <SelectItem value="em_andamento">Em andamento</SelectItem>
                    <SelectItem value="informacoes_solicitadas">Informações solicitadas</SelectItem>
                    <SelectItem value="reprovada">Reprovada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Contato <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.ultimoContato} onChange={e => setForm(f => ({ ...f, ultimoContato: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Pedido <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.ultimoPedido} onChange={e => setForm(f => ({ ...f, ultimoPedido: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Recebe em bag <span className="text-destructive">*</span></Label>
                <Select value={form.recebeBag ? 'sim' : 'nao'} onValueChange={v => setForm(f => ({ ...f, recebeBag: v === 'sim' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nao">Não</SelectItem>
                    <SelectItem value="sim">Sim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Recebe sacaria lisa <span className="text-destructive">*</span></Label>
                <Select value={form.recebeSacariaLisa ? 'sim' : 'nao'} onValueChange={v => setForm(f => ({ ...f, recebeSacariaLisa: v === 'sim' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="nao">Não</SelectItem>
                    <SelectItem value="sim">Sim</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data da última visita <span className="text-destructive">*</span></Label>
                <Input type="date" value={form.dataUltimaVisita} onChange={e => setForm(f => ({ ...f, dataUltimaVisita: e.target.value }))} />
              </div>
              {isAdmin && (
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs">Responsável</Label>
                  <Select value={form.responsavelId} onValueChange={v => setForm(f => ({ ...f, responsavelId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecionar vendedor" /></SelectTrigger>
                    <SelectContent>
                      {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor').map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="col-span-2 space-y-1.5">
                <Label className="text-xs">Materiais Comprados <span className="text-destructive">*</span></Label>
                <div className="flex flex-wrap gap-2">
                  {MATERIAIS.map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => toggleMaterial(m)}
                      className={cn(
                        "text-xs px-3 py-1.5 rounded-full border transition-all",
                        form.materiais.includes(m)
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background text-muted-foreground border-border hover:border-primary"
                      )}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Observações <span className="text-destructive">*</span></Label>
                <Textarea rows={3} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>
            </div>
          </ScrollArea>
          {erro && (
            <div className="flex items-start gap-2 mt-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{erro}</span>
            </div>
          )}
          <DialogFooter className="flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground order-2 sm:order-1">
              {camposFaltando.length > 0
                ? <>Faltam <span className="font-semibold text-foreground">{camposFaltando.length}</span> {camposFaltando.length === 1 ? 'campo' : 'campos'} obrigatórios.</>
                : <span className="text-chart-3">Todos os campos preenchidos.</span>}
            </p>
            <div className="flex gap-2 order-1 sm:order-2 sm:ml-auto">
              <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
              <Button onClick={handleSave} disabled={!podeSalvar}>
                {isEditing ? 'Salvar' : 'Cadastrar Cliente'}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Abrir negociação (criar) */}
      <Dialog open={negCriarOpen} onOpenChange={setNegCriarOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Handshake className="w-5 h-5 text-amber-500" />
              {negEditando ? 'Editar negociação' : 'Abrir negociação'} — {negCliente?.empresa}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1 max-h-[60vh] overflow-y-auto pr-1">
            <p className="text-xs text-muted-foreground">
              Você pode negociar mais de um material na mesma negociação. Para cada um, informe a
              quantidade e o <span className="font-semibold text-foreground">preço que você passou</span>.
              O <span className="font-semibold text-foreground">preço que o cliente tem</span> é opcional.
            </p>
            {negForm.itens.map((it, idx) => (
              <div key={idx} className="rounded-lg border border-border bg-card p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-muted-foreground">Material {idx + 1}</span>
                  {negForm.itens.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-muted-foreground hover:text-destructive"
                      onClick={() => removerItem(idx)}
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Remover
                    </Button>
                  )}
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Material *</Label>
                  <Input
                    placeholder="Digite o material (ex: LINEAR, FILME STRETCH, RESINA...)"
                    value={it.material}
                    onChange={e => setItem(idx, { material: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Origem — opcional</Label>
                    <Select
                      value={it.origem}
                      onValueChange={v => setItem(idx, { origem: v as 'nacional' | 'importado' | '' })}
                    >
                      <SelectTrigger><SelectValue placeholder="Nac. / Imp." /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="nacional">Nacional</SelectItem>
                        <SelectItem value="importado">Importado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">ICMS (%) — opcional</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="Ex: 18"
                      value={it.icms}
                      onChange={e => setItem(idx, { icms: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">IPI (%)</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="Ex: 5"
                      value={it.ipi}
                      onChange={e => setItem(idx, { ipi: e.target.value })}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">Quantidade (kg) *</Label>
                    <Input
                      type="number"
                      inputMode="numeric"
                      placeholder="0"
                      value={it.quantidade}
                      onChange={e => setItem(idx, { quantidade: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Preço que você passou (R$/kg) *</Label>
                    <Input
                      type="number"
                      inputMode="decimal"
                      placeholder="0,00"
                      value={it.precoPassado}
                      onChange={e => setItem(idx, { precoPassado: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Preço que o cliente tem (R$/kg) — opcional</Label>
                  <Input
                    type="number"
                    inputMode="decimal"
                    placeholder="Deixe em branco se não souber"
                    value={it.precoCliente}
                    onChange={e => setItem(idx, { precoCliente: e.target.value })}
                  />
                </div>
                {it.quantidade && it.precoPassado && (() => {
                  const sub = (Number(it.quantidade) || 0) * (Number(it.precoPassado) || 0);
                  const ipiPct = Number(it.ipi) || 0;
                  const comIpi = sub * (1 + ipiPct / 100);
                  return (
                    <p className="text-xs text-muted-foreground rounded-md bg-muted/50 px-2.5 py-1.5">
                      Subtotal deste material: <span className="font-semibold text-foreground">
                        {sub.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                      </span>
                      {ipiPct > 0 && (
                        <>
                          {' '}• Com IPI ({ipiPct.toLocaleString('pt-BR')}%):{' '}
                          <span className="font-semibold text-foreground">
                            {comIpi.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </span>
                        </>
                      )}
                    </p>
                  );
                })()}
              </div>
            ))}
            <Button
              type="button"
              variant="outline"
              className="w-full gap-1.5 border-dashed"
              onClick={adicionarItem}
            >
              <Plus className="w-4 h-4" /> Adicionar outro material
            </Button>
            {totalNegForm > 0 && (
              <div className="text-sm text-muted-foreground rounded-lg bg-muted/50 px-3 py-2 space-y-0.5">
                <div className="flex justify-between">
                  <span>Subtotal (sem IPI)</span>
                  <span>{baseNegForm.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Valor total com IPI</span>
                  <span>{totalNegForm.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setNegCriarOpen(false); setNegEditando(false); }}>Cancelar</Button>
            <Button onClick={salvarNegociacao} className="bg-amber-500 text-white hover:bg-amber-600">
              {negEditando ? 'Salvar alterações' : 'Abrir negociação'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: Ver negociação em aberto (Aprovar / Perder) */}
      <Dialog open={negVerOpen} onOpenChange={setNegVerOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Handshake className="w-5 h-5 text-amber-500" />
              Negociação em aberto — {negVerCliente?.empresa}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1 max-h-[60vh] overflow-y-auto pr-1">
            {itensDoCliente(negVerCliente).length > 0 ? (
              itensDoCliente(negVerCliente).map((it, idx) => {
                const subtotal = it.quantidade * it.precoPassado;
                const ipiPct = it.ipi || 0;
                const valorIPI = subtotal * (ipiPct / 100);
                const totalComIPI = subtotal + valorIPI;
                const diferenca = it.precoCliente != null ? it.precoPassado - it.precoCliente : null;
                return (
                  <div
                    key={idx}
                    className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 space-y-2"
                  >
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Material</span>
                      <span className="font-semibold text-foreground text-right">{it.material}</span>
                    </div>
                    {it.origem && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Origem</span>
                        <span className="font-semibold text-foreground">
                          {it.origem === 'importado' ? 'Importado' : 'Nacional'}
                        </span>
                      </div>
                    )}
                    {it.icms != null && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">ICMS</span>
                        <span className="font-semibold text-foreground">{Number(it.icms).toLocaleString('pt-BR')}%</span>
                      </div>
                    )}
                    {ipiPct > 0 && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">IPI</span>
                        <span className="font-semibold text-foreground">{ipiPct.toLocaleString('pt-BR')}%</span>
                      </div>
                    )}
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Quantidade</span>
                      <span className="font-semibold text-foreground">
                        {it.quantidade.toLocaleString('pt-BR')} kg
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Preço que você passou</span>
                      <span className="font-semibold text-foreground">
                        {it.precoPassado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Preço que o cliente tem</span>
                      <span className="font-semibold text-foreground">
                        {it.precoCliente != null
                          ? `${it.precoCliente.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg`
                          : '— não informado'}
                      </span>
                    </div>
                    {diferenca != null && (
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Diferença</span>
                        <span className={`font-semibold ${diferenca > 0 ? 'text-red-600 dark:text-red-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
                          {diferenca > 0 ? '+' : ''}{diferenca.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg
                        </span>
                      </div>
                    )}
                    {subtotal > 0 && (
                      <div className="pt-2 border-t border-amber-300 dark:border-amber-700 space-y-1">
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Subtotal</span>
                          <span className="font-semibold text-foreground">
                            {subtotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </span>
                        </div>
                        {ipiPct > 0 && (
                          <>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">IPI ({ipiPct.toLocaleString('pt-BR')}%)</span>
                              <span className="font-semibold text-foreground">
                                {valorIPI.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </span>
                            </div>
                            <div className="flex justify-between text-sm">
                              <span className="text-muted-foreground">Total com IPI</span>
                              <span className="font-bold text-amber-700 dark:text-amber-300">
                                {totalComIPI.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                              </span>
                            </div>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 p-4 text-sm text-muted-foreground">
                Sem detalhes de negociação registrados.
              </div>
            )}
            {totalNegCliente(negVerCliente) > 0 && (
              <div className="flex justify-between text-sm rounded-lg bg-muted/50 px-3 py-2">
                <span className="text-muted-foreground">Total estimado da negociação (com IPI)</span>
                <span className="font-bold text-foreground">
                  {totalNegCliente(negVerCliente).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                </span>
              </div>
            )}
            <p className="text-xs text-muted-foreground">
              Marque o resultado desta negociação: se for <span className="font-semibold text-emerald-600">aprovada</span>, você será levado direto para a tela de Vendas para registrar o pedido. Se for <span className="font-semibold text-red-500">perdida</span>, registre o motivo.
            </p>
          </div>
          <DialogFooter className="gap-2 sm:justify-between flex-wrap">
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="gap-1.5"
                onClick={() => negVerCliente && abrirNegEditar(negVerCliente)}
              >
                <Pencil className="w-4 h-4" /> Editar
              </Button>
              <Button
                variant="outline"
                className="gap-1.5 border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                onClick={() => negVerCliente && iniciarExcluirNeg(negVerCliente)}
              >
                <Trash2 className="w-4 h-4" /> Excluir
              </Button>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="gap-1.5 border-red-300 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40"
                onClick={iniciarPerda}
              >
                <XCircle className="w-4 h-4" /> Perdida
              </Button>
              <Button
                className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
                onClick={() => negVerCliente && iniciarAprovacao(negVerCliente)}
              >
                <CheckCircle2 className="w-4 h-4" /> Aprovada
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: selecionar materiais aprovados (quando a negociação tem mais de um) */}
      <Dialog
        open={aprovarSelOpen}
        onOpenChange={v => { setAprovarSelOpen(v); if (!v) setAprovarSelecao({}); }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              Selecionar materiais aprovados — {negVerCliente?.empresa}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 py-1 max-h-[60vh] overflow-y-auto pr-1">
            <p className="text-xs text-muted-foreground">
              Marque com <Check className="inline w-3 h-3 text-emerald-600" /> os materiais que o cliente
              aprovou e deixe desmarcado com <X className="inline w-3 h-3 text-muted-foreground" /> os que
              não foram aprovados agora — eles seguem em aberto para renegociar depois.
            </p>
            {itensDoCliente(negVerCliente).map((it, idx) => {
              const marcado = !!aprovarSelecao[idx];
              const subtotal = it.quantidade * it.precoPassado;
              const ipiPct = it.ipi || 0;
              const totalComIPI = subtotal * (1 + ipiPct / 100);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setAprovarSelecao(s => ({ ...s, [idx]: !s[idx] }))}
                  className={cn(
                    'w-full text-left rounded-lg border p-4 space-y-2 transition-colors',
                    marcado
                      ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40'
                      : 'border-border bg-muted/40 opacity-70',
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-foreground truncate">{it.material}</div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {it.quantidade.toLocaleString('pt-BR')} kg •{' '}
                        {it.precoPassado.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}/kg
                      </div>
                    </div>
                    <span
                      className={cn(
                        'shrink-0 inline-flex items-center justify-center w-7 h-7 rounded-full border',
                        marcado
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-muted-foreground/30 bg-background text-muted-foreground',
                      )}
                    >
                      {marcado ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    </span>
                  </div>
                  {subtotal > 0 && (
                    <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-800/60 space-y-1">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">Subtotal</span>
                        <span className={cn('font-semibold', marcado ? 'text-foreground' : 'text-muted-foreground')}>
                          {subtotal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                        </span>
                      </div>
                      {ipiPct > 0 && (
                        <div className="flex justify-between text-sm">
                          <span className="text-muted-foreground">Com IPI ({ipiPct.toLocaleString('pt-BR')}%)</span>
                          <span className={cn('font-bold', marcado ? 'text-emerald-700 dark:text-emerald-300' : 'text-muted-foreground')}>
                            {totalComIPI.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
            {(() => {
              const itens = itensDoCliente(negVerCliente);
              const aprov = itens.filter((_, i) => aprovarSelecao[i]);
              const totalAprov = aprov.reduce((s, it) => {
                const sub = it.quantidade * it.precoPassado;
                return s + sub * (1 + (it.ipi || 0) / 100);
              }, 0);
              return (
                <div className="flex justify-between text-sm rounded-lg bg-muted/60 px-3 py-2">
                  <span className="text-muted-foreground">Total aprovado com IPI ({aprov.length} de {itens.length})</span>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300">
                    {totalAprov.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                  </span>
                </div>
              );
            })()}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setAprovarSelOpen(false); setAprovarSelecao({}); }}>
              Cancelar
            </Button>
            <Button
              className="gap-1.5 bg-emerald-600 text-white hover:bg-emerald-700"
              disabled={itensDoCliente(negVerCliente).filter((_, i) => aprovarSelecao[i]).length === 0}
              onClick={confirmarAprovacaoParcial}
            >
              <CheckCircle2 className="w-4 h-4" /> Confirmar aprovação
              ({itensDoCliente(negVerCliente).filter((_, i) => aprovarSelecao[i]).length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: motivo da perda */}
      <Dialog open={perdaOpen} onOpenChange={setPerdaOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-destructive" />
              Por que perdemos essa negociação?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Conta o que aconteceu com <strong className="text-foreground">{negVerCliente?.empresa}</strong>. Isso ajuda nas próximas.
            </p>
            <Textarea
              placeholder="Ex: Preço acima do concorrente, prazo de entrega, cliente escolheu outro fornecedor..."
              value={textoMotivoPerda}
              onChange={e => setTextoMotivoPerda(e.target.value)}
              rows={4}
              className="resize-none"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPerdaOpen(false)}>Cancelar</Button>
            <Button variant="destructive" disabled={!textoMotivoPerda.trim()} onClick={confirmarPerda} className="gap-1.5">
              <FileText className="w-4 h-4" /> Registrar perda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: confirmar exclusão de cliente */}
      <Dialog open={excluirOpen} onOpenChange={setExcluirOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Excluir cliente?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Tem certeza que quer excluir <strong className="text-foreground">{excluirCliente?.empresa}</strong> da aba Clientes?
            </p>
            <p className="text-xs text-muted-foreground/70">
              O histórico de vendas e relatórios não são apagados. Se só quiser tirar o cliente daqui mantendo o lead, use "Voltar p/ Leads".
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setExcluirOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={confirmarExcluir} className="gap-1.5">
              <Trash2 className="w-4 h-4" /> Excluir cliente
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: confirmar exclusão da negociação em aberto */}
      <Dialog open={excluirNegOpen} onOpenChange={setExcluirNegOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Excluir negociação?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Tem certeza que quer excluir a negociação em aberto de{' '}
              <strong className="text-foreground">{excluirNegCliente?.empresa}</strong>?
            </p>
            <p className="text-xs text-muted-foreground/70">
              O card do cliente volta ao normal. As negociações já aprovadas ou perdidas
              no histórico não são afetadas.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setExcluirNegOpen(false)}>Cancelar</Button>
            <Button variant="destructive" onClick={confirmarExcluirNeg} className="gap-1.5">
              <Trash2 className="w-4 h-4" /> Excluir negociação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: editar negociação do relatório mensal (aprovada/perdida) */}
      <Dialog open={editNegOpen} onOpenChange={(o) => { setEditNegOpen(o); if (!o) setEditNegForm(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="w-5 h-5 text-primary" />
              Editar negociação
            </DialogTitle>
          </DialogHeader>
          {editNegForm && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs">
                {editNegForm.origem === 'venda' ? (
                  <span className="inline-flex items-center gap-1 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
                    <CheckCircle2 className="w-3 h-3" /> Aprovada
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 bg-red-500/15 text-red-700 dark:text-red-300 px-2 py-0.5 rounded-full font-semibold">
                    <XCircle className="w-3 h-3" /> Perdida
                  </span>
                )}
              </div>

              <div className="space-y-1">
                <Label className="text-xs">Data</Label>
                <Input
                  type="date"
                  value={editNegForm.data}
                  onChange={(e) => setEditNegForm(f => f ? { ...f, data: e.target.value } : f)}
                />
              </div>

              {editNegForm.origem === 'negociacao' && (
                <div className="space-y-1">
                  <Label className="text-xs">Material</Label>
                  <Input
                    value={editNegForm.material}
                    placeholder="Material negociado"
                    onChange={(e) => setEditNegForm(f => f ? { ...f, material: e.target.value } : f)}
                  />
                </div>
              )}
              {editNegForm.origem === 'venda' && editNegForm.material && (
                <div className="space-y-1">
                  <Label className="text-xs">Material</Label>
                  <Input value={editNegForm.material} disabled className="bg-muted/40" />
                  <p className="text-[11px] text-muted-foreground/70">
                    Materiais da venda não são editáveis por aqui.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Quantidade (kg)</Label>
                  <Input
                    inputMode="decimal"
                    value={editNegForm.quantidade}
                    onChange={(e) => setEditNegForm(f => f ? { ...f, quantidade: e.target.value } : f)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">
                    {editNegForm.origem === 'venda' ? 'Valor total (R$)' : 'Valor total (R$)'}
                  </Label>
                  <Input
                    inputMode="decimal"
                    value={editNegForm.valor}
                    onChange={(e) => setEditNegForm(f => f ? { ...f, valor: e.target.value } : f)}
                  />
                </div>
              </div>

              {editNegForm.origem === 'negociacao' && (
                <div className="space-y-1">
                  <Label className="text-xs">Motivo da perda</Label>
                  <Textarea
                    rows={2}
                    value={editNegForm.motivo}
                    placeholder="Motivo (opcional)"
                    onChange={(e) => setEditNegForm(f => f ? { ...f, motivo: e.target.value } : f)}
                  />
                </div>
              )}
            </div>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setEditNegOpen(false); setEditNegForm(null); }}>Cancelar</Button>
            <Button onClick={salvarEdicaoRel} className="gap-1.5">
              <Pencil className="w-4 h-4" /> Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal: confirmar exclusão de negociação do relatório mensal */}
      <Dialog open={excRelOpen} onOpenChange={(o) => { setExcRelOpen(o); if (!o) setExcRelLinha(null); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Excluir negociação?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              {excRelLinha?.origem === 'venda'
                ? 'Esta negociação aprovada corresponde a uma venda registrada. Excluir vai remover a venda do histórico.'
                : 'Esta negociação será removida do histórico mensal.'}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setExcRelOpen(false); setExcRelLinha(null); }}>Cancelar</Button>
            <Button variant="destructive" onClick={confirmarExcluirRel} className="gap-1.5">
              <Trash2 className="w-4 h-4" /> Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Barra de transferência (modo seleção) */}
      {transferMode && (
        <div className="shrink-0 border-t border-border bg-card px-4 py-3 flex flex-wrap items-center gap-3 rounded-xl">
          <div className="flex items-center gap-2 text-sm">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span className="font-medium">
              {selectedClienteIds.size} cliente{selectedClienteIds.size !== 1 ? 's' : ''} selecionado{selectedClienteIds.size !== 1 ? 's' : ''}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 ml-auto">
            <span className="text-xs text-muted-foreground hidden sm:inline">Transferir para:</span>
            <Select value={transferTargetId || 'none'} onValueChange={v => setTransferTargetId(v === 'none' ? '' : v)}>
              <SelectTrigger className="h-9 w-56 text-sm">
                <SelectValue placeholder="Selecionar vendedor" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Selecionar vendedor</SelectItem>
                {vendedoresTransfer.map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button size="sm" onClick={abrirConfirmTransfer} disabled={selectedClienteIds.size === 0 || !transferTargetId}>
              <ArrowLeftRight className="w-4 h-4 mr-1.5" /> Transferir
            </Button>
            <Button size="sm" variant="outline" onClick={sairTransferMode}>Cancelar</Button>
          </div>
        </div>
      )}

      {/* Dialog de confirmação da transferência */}
      <Dialog open={transferConfirmOpen} onOpenChange={setTransferConfirmOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ArrowLeftRight className="w-5 h-5 text-primary" />
              Confirmar transferência
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Transferir <strong className="text-foreground">{selectedClienteIds.size}</strong> cliente{selectedClienteIds.size !== 1 ? 's' : ''} para{' '}
              <strong className="text-foreground">{destinoTransfer?.name || '—'}</strong>?
            </p>
            <p className="text-xs text-muted-foreground">
              Eles sairão da sua lista e passarão a aparecer apenas para o vendedor escolhido.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setTransferConfirmOpen(false)}>Cancelar</Button>
            <Button onClick={confirmarTransferencia}>
              <ArrowLeftRight className="w-4 h-4 mr-1.5" /> Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}