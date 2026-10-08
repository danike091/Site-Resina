import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Lead, LeadStatus, Material } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus, MapPin, User, Trash2, Edit, Building2,
  Filter, X, Search, AlertTriangle,
  ShieldCheck, CheckCircle2, XCircle,
  ArrowLeftRight, CheckSquare, Square, Eye, EyeOff, ChevronRight,
  Loader2, ShieldBan, Award, Unlink,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  verificarDuplicidadeIA,
  formatarDataRegistro,
  type EmpresaRegistrada,
  type StatusDumping,
} from '@/lib/antiDumpingIA';

// ─── Campos obrigatórios por coluna ──────────────────────────────────────────

function camposFaltandoIdentificacao(lead: Lead): string[] {
  const faltando: string[] = [];
  const temNome = lead.comprador?.trim();
  const temTelefone = lead.telefone?.trim();
  const temEmail = lead.email?.trim();
  if (!temNome) faltando.push('Nome do comprador');
  if (!temTelefone && !temEmail) faltando.push('Telefone ou e-mail de contato');
  return faltando;
}

function camposFaltandoQualificado(lead: Lead): string[] {
  const faltando: string[] = [];
  if (!lead.comprador?.trim()) faltando.push('Nome do comprador');
  if (!lead.telefone?.trim()) faltando.push('Telefone');
  if (!lead.cidade?.trim()) faltando.push('Cidade');
  if (!lead.materiais || lead.materiais.length === 0) faltando.push('Materiais que compra');
  if (!lead.volumeEstimado || lead.volumeEstimado <= 0) faltando.push('Volume estimado por mês');
  if (!lead.condicaoPagamento?.trim()) faltando.push('Condição de pagamento');
  return faltando;
}

// ─── Colunas ──────────────────────────────────────────────────────────────────

interface ColumnDef {
  id: LeadStatus | 'ativo';
  label: string;
  color: string;
  bodyColor: string;
  desc: string;
  isAtivos?: boolean;
}

const COLUMNS: ColumnDef[] = [
  {
    id: 'identificacao',
    label: 'Identificação',
    color: 'bg-blue-200 dark:bg-blue-900',
    bodyColor: 'bg-blue-50 dark:bg-blue-950',
    desc: 'Comprador identificado com telefone ou e-mail',
  },
  {
    id: 'qualificado',
    label: 'Qualificado',
    color: 'bg-emerald-200 dark:bg-emerald-900',
    bodyColor: 'bg-emerald-50 dark:bg-emerald-950',
    desc: 'Todos os dados comerciais registrados',
  },
  {
    id: 'ativo',
    label: 'Ativos',
    color: 'bg-violet-300 dark:bg-violet-800',
    bodyColor: 'bg-violet-100 dark:bg-violet-950/60',
    desc: 'Arraste qualquer lead para cá',
    isAtivos: true,
  },
  {
    id: 'negociacao',
    label: 'Negociação',
    color: 'bg-amber-200 dark:bg-amber-900',
    bodyColor: 'bg-amber-50 dark:bg-amber-950',
    desc: 'Cotação enviada ou preço em discussão',
  },
  {
    id: 'negociacao_perdida',
    label: 'Negociação Perdida',
    color: 'bg-red-200 dark:bg-red-900',
    bodyColor: 'bg-red-50 dark:bg-red-950',
    desc: 'Volta para Qualificado automaticamente após 3 dias',
  },
];

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];
const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

const emptyLead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'> = {
  empresa: '', cidade: '', estado: 'SP', comprador: '', telefone: '', email: '',
  cnpj: '',
  condicaoPagamento: '', materiais: [], volumeEstimado: 0, clienteNovo: true,
  analiseCredito: 'nao', observacoes: '', ultimoContato: '', proximaAcao: '',
  dataRetorno: '', responsavelId: '', status: 'identificacao', emailEnviado: false,
  qualificado: false,
  vendaFechada: false,
  motivoPerda: '',
  marcadoX: false,
  motivoMarcacaoX: '',
  solto: false,
};

// ─── Componente principal ────────────────────────────────────────────────────

export default function Leads() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, data, addLead, updateLead, deleteLead } = useApp();

  // Guarda o id da empresa de prospecção que originou o lead em criação.
  // Só é removida do quadro de prospecção quando o lead for de fato salvo.
  const prospeccaoParaRemover = useRef<string | null>(null);

  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>>(emptyLead);
  // ── CNPJ editável direto no card de detalhes ─────────────────────────────────
  const [cnpjEdit, setCnpjEdit] = useState('');
  const [cnpjSalvando, setCnpjSalvando] = useState(false);
  const [dragId, setDragId] = useState<string | null>(null);
  const [filterVendedor, setFilterVendedor] = useState('');
  const [searchEmpresa, setSearchEmpresa] = useState('');
  const [filterMaterial, setFilterMaterial] = useState('');
  const [filterCidade, setFilterCidade] = useState('');

  // Modal de bloqueio
  const [bloqueioOpen, setBloqueioOpen] = useState(false);
  const [camposFaltando, setCamposFaltando] = useState<string[]>([]);
  const [leadBloqueado, setLeadBloqueado] = useState<Lead | null>(null);
  const [tituloBloqueio, setTituloBloqueio] = useState('');

  // Modal motivo da perda
  const [motivoPerdaOpen, setMotivoPerdaOpen] = useState(false);
  const [leadPerda, setLeadPerda] = useState<Lead | null>(null);
  const [textoMotivo, setTextoMotivo] = useState('');

  // ── Modo de transferência de leads ──────────────────────────────────────────
  const [transferMode, setTransferMode] = useState(false);
  const [selectedLeadIds, setSelectedLeadIds] = useState<Set<string>>(new Set());
  const [transferTargetId, setTransferTargetId] = useState('');
  const [transferConfirmOpen, setTransferConfirmOpen] = useState(false);

  // ── Marcação com X (card vermelho + motivo) ─────────────────────────────────
  const [marcacaoOpen, setMarcacaoOpen] = useState(false);
  const [leadMarcacao, setLeadMarcacao] = useState<Lead | null>(null);
  const [textoMarcacao, setTextoMarcacao] = useState('');
  const [visualizarMarcacaoOpen, setVisualizarMarcacaoOpen] = useState(false);

  // ── Soltar lead (enviar para a área de Leads Soltos) ─────────────────────────
  const [soltarOpen, setSoltarOpen] = useState(false);
  const [leadSoltar, setLeadSoltar] = useState<Lead | null>(null);
  // Painel "Marcados com X" pode ser ocultado para não ficar fixo na tela
  const [painelXOculto, setPainelXOculto] = useState(false);

  // ── Sistema Anti-Dumping com IA ─────────────────────────────────────────────
  // Empresas que estão no quadro de Prospecção (precisamos consultar direto no
  // banco, pois não vêm no contexto). Vira candidato do anti-dumping.
  const [prospeccaoEmpresas, setProspeccaoEmpresas] = useState<EmpresaRegistrada[]>([]);
  const [dumpStatus, setDumpStatus] = useState<StatusDumping>('idle');
  const [dumpEmpresa, setDumpEmpresa] = useState<EmpresaRegistrada | null>(null);
  const [dumpMetodo, setDumpMetodo] = useState<'ia' | 'deterministico' | 'nenhum'>('nenhum');

  const isAdmin = currentUser?.role === 'gestor';

  // ── Conjunto de empresas com venda fechada neste mês (para troféu) ───────────
  const empresasComVendaMes = (() => {
    const now = new Date();
    const mes = now.getMonth() + 1;
    const ano = now.getFullYear();
    const set = new Set<string>();
    data.vendas.forEach(v => {
      if (!v.dataEmissao) return;
      const partes = v.dataEmissao.split('T')[0].split('-').map(Number);
      if (partes[0] === ano && partes[1] === mes) {
        set.add(v.clienteNome.trim().toLowerCase());
      }
    });
    return set;
  })();

  // ── Retorno automático de negociação_perdida → qualificado após 3 dias ──────
  useEffect(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    data.leads.forEach(lead => {
      if (lead.status !== 'negociacao_perdida') return;
      if (!lead.atualizadoEm) return;
      const partes = lead.atualizadoEm.split('T')[0].split('-').map(Number);
      const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
      const dias = Math.floor((hoje.getTime() - atualizadoEm.getTime()) / (1000 * 60 * 60 * 24));
      if (dias >= 3) {
        updateLead(lead.id, { status: 'qualificado' });
      }
    });
  }, []);

  // ── Veio do quadro de Prospecção? Abre o formulário já preenchido ──────────
  useEffect(() => {
    const estado = location.state as
      | { prospeccao?: { id: string; nomeEmpresa: string; cnpj: string; site: string; telefone: string } }
      | null
      | undefined;
    if (estado?.prospeccao) {
      const p = estado.prospeccao;
      prospeccaoParaRemover.current = p.id;
      const obs = [p.cnpj && `CNPJ: ${p.cnpj}`, p.site && `Site: ${p.site}`]
        .filter(Boolean)
        .join(' | ');
      setForm({
        ...emptyLead,
        empresa: p.nomeEmpresa,
        telefone: p.telefone,
        observacoes: obs,
        responsavelId: currentUser?.id || '',
      });
      setIsEditing(false);
      setSelectedLead(null);
      setFormOpen(true);
      toast.info('Progredendo para Lead', {
        description: `Ao salvar, "${p.nomeEmpresa}" sai da prospecção e passa a existir apenas aqui nos Leads.`,
      });
      // Limpa o state de navegação para não reabrir o formulário em refresh
      navigate('/leads', { replace: true, state: {} });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Carrega empresas do quadro de Prospecção (candidatos do anti-dumping) ──
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data: rows } = await supabase
          .from('prospeccao_empresas')
          .select('id, nome_empresa, cnpj, usuario_id, criado_em');
        if (cancelled || !rows) return;
        setProspeccaoEmpresas(rows.map((r: { id: string; nome_empresa: string; cnpj: string | null; usuario_id: string; criado_em: string }) => ({
          id: r.id,
          origem: 'prospecção' as const,
          nome: r.nome_empresa,
          cnpj: r.cnpj || '',
          registradoPorId: r.usuario_id,
          criadoEm: r.criado_em,
        })));
      } catch {
        // não bloqueia o fluxo se a consulta falhar
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Lista de empresas já registradas no sistema (Leads + Clientes + Prospecção)
  const candidatosDumping: EmpresaRegistrada[] = useMemo(() => {
    const leadsC: EmpresaRegistrada[] = data.leads.map(l => ({
      id: l.id, origem: 'lead', nome: l.empresa, cnpj: l.cnpj,
      registradoPorId: l.responsavelId, criadoEm: l.criadoEm,
    }));
    const clientesC: EmpresaRegistrada[] = data.clientes.map(c => ({
      id: c.id, origem: 'cliente', nome: c.empresa, cnpj: c.cnpj,
      registradoPorId: c.responsavelId, criadoEm: c.criadoEm,
    }));
    return [...leadsC, ...clientesC, ...prospeccaoEmpresas];
  }, [data.leads, data.clientes, prospeccaoEmpresas]);

  const nomeUsuario = (id: string) =>
    data.users.find(u => u.id === id)?.name || 'outro vendedor';

  const origemLabel = (o: string) =>
    o === 'lead' ? 'Lead' : o === 'cliente' ? 'Cliente' : 'Prospecção';

  // ── Verificação anti-dumping (somente por CNPJ) ─────────────────────────────
  // A verificação agora é feita APENAS pelo CNPJ. Enquanto não há um CNPJ
  // válido (14 dígitos) preenchido, fica em estado neutro (não bloqueia).
  useEffect(() => {
    if (isEditing) {
      setDumpStatus('idle');
      setDumpEmpresa(null);
      return;
    }
    const cnpj = form.cnpj || '';
    const cnpjDigitos = cnpj.replace(/\D/g, '');
    const cnpjPreenchido = cnpjDigitos.length === 14;

    if (!cnpjPreenchido) {
      // Sem CNPJ completo: não há verificação confiável — estado neutro.
      setDumpStatus('idle');
      setDumpEmpresa(null);
      setDumpMetodo('nenhum');
      return;
    }

    // No fluxo "Progredir" a empresa veio da prospecção e ainda está lá —
    // excluímos justamente aquela linha para não bloquear a própria progressão.
    const excluirId = prospeccaoParaRemover.current;
    const lista = excluirId
      ? candidatosDumping.filter(c => !(c.origem === 'prospecção' && c.id === excluirId))
      : candidatosDumping;

    setDumpStatus('checking');
    setDumpEmpresa(null);
    setDumpMetodo('nenhum');

    let cancelled = false;
    const t = setTimeout(async () => {
      const res = await verificarDuplicidadeIA('', lista, cnpj);
      if (cancelled) return;
      if (res.duplicado && res.empresa) {
        setDumpStatus('bloqueado');
        setDumpEmpresa(res.empresa);
        setDumpMetodo(res.metodo);
      } else {
        setDumpStatus('livre');
      }
    }, 400);
    return () => { cancelled = true; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.cnpj, isEditing, candidatosDumping]);

  // Lista de cidades únicas dos leads (para o filtro)
  const cidadesDisponiveis = Array.from(
    new Set(data.leads.map(l => l.cidade?.trim()).filter(Boolean))
  ).sort() as string[];

  // ── Mantém o campo de CNPJ do detalhe sincronizado com o lead selecionado ──
  useEffect(() => {
    if (selectedLead) setCnpjEdit(selectedLead.cnpj || '');
  }, [selectedLead]);

  // Formata o CNPJ no padrão 00.000.000/0000-00 enquanto digita
  const formatarCnpj = (valor: string) => {
    const d = valor.replace(/\D/g, '').slice(0, 14);
    return d
      .replace(/^(\d{2})(\d)/, '$1.$2')
      .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
      .replace(/\.(\d{3})(\d)/, '.$1/$2')
      .replace(/(\d{4})(\d)/, '$1-$2');
  };

  const salvarCnpj = async () => {
    if (!selectedLead) return;
    setCnpjSalvando(true);
    await updateLead(selectedLead.id, { cnpj: cnpjEdit.trim() });
    setSelectedLead(l => (l ? { ...l, cnpj: cnpjEdit.trim() } : l));
    setCnpjSalvando(false);
    toast.success(cnpjEdit.trim() ? 'CNPJ salvo!' : 'CNPJ removido.');
  };

  const myLeads = data.leads.filter(l => {
    if (isAdmin) {
      if (filterVendedor && l.responsavelId !== filterVendedor) return false;
    } else {
      if (l.responsavelId !== currentUser?.id) return false;
    }
    if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
    if (filterMaterial && !l.materiais.includes(filterMaterial as Material)) return false;
    if (filterCidade && l.cidade?.trim().toLowerCase() !== filterCidade.toLowerCase()) return false;
    return true;
  });

  // ── Leads marcados com X: painel público (todos os vendedores) ──────────────
  // Reúne automaticamente todos os leads marcados com X, independente de quem é
  // o responsável. É visível para todos os vendedores ao mesmo tempo.
  const leadsMarcadosX = data.leads
    .filter(l => l.marcadoX)
    .filter(l => {
      if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
      if (filterMaterial && !l.materiais.includes(filterMaterial as Material)) return false;
      if (filterCidade && l.cidade?.trim().toLowerCase() !== filterCidade.toLowerCase()) return false;
      return true;
    })
    .sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));

  const openNew = () => {
    prospeccaoParaRemover.current = null;
    setForm({ ...emptyLead, responsavelId: currentUser?.id || '' });
    setIsEditing(false);
    setFormOpen(true);
  };

  const openEdit = (lead: Lead) => {
    prospeccaoParaRemover.current = null;
    setForm({ ...lead });
    setSelectedLead(lead);
    setIsEditing(true);
    setFormOpen(true);
    setDetailOpen(false);
  };

  const cancelarForm = () => {
    prospeccaoParaRemover.current = null;
    setFormOpen(false);
  };

  // Bloqueia o salvamento se o anti-dumping (IA) detectou empresa duplicada,
  // ou enquanto a verificação ainda está em andamento (evita cadastrar uma
  // duplicata antes de a IA terminar de analisar).
  const dumpBloqueado = !isEditing && (dumpStatus === 'bloqueado' || dumpStatus === 'checking');

  const handleSave = async () => {
    if (dumpBloqueado) {
      toast.error('Empresa duplicada — registro bloqueado', {
        description: dumpEmpresa
          ? `Já registrada como ${dumpEmpresa.origem} por ${nomeUsuario(dumpEmpresa.registradoPorId)}${dumpMetodo === 'ia' ? ' (identificado pela IA)' : ''}`
          : undefined,
      });
      return;
    }
    if (isEditing && selectedLead) {
      const statusMudou = form.status !== selectedLead.status;
      if (statusMudou) {
        const { status: _s, ...restForm } = form;
        updateLead(selectedLead.id, restForm);
        setFormOpen(false);
        setTimeout(() => handleDropById(selectedLead.id, form.status), 100);
      } else {
        updateLead(selectedLead.id, form);
        setFormOpen(false);
      }
    } else {
      const novoLead = await addLead(form);
      setFormOpen(false);
      // Se o lead veio do quadro de Prospecção (ação "Progredir") e foi criado
      // com sucesso, a empresa sai da prospecção e passa a existir apenas nos Leads.
      if (novoLead && prospeccaoParaRemover.current) {
        const id = prospeccaoParaRemover.current;
        prospeccaoParaRemover.current = null;
        try {
          // Registra a progressão (prospecção → lead) no histórico de desempenho
          await supabase
            .from('prospeccao_progressoes')
            .insert({
              usuario_id: novoLead.responsavelId || '',
              nome_empresa: novoLead.empresa,
              lead_id: novoLead.id,
            });
          await supabase
            .from('prospeccao_empresas')
            .delete()
            .eq('id', id);
          toast.success('Empresa progredida para Lead!', {
            description: 'Ela saiu da prospecção e agora existe apenas na categoria Leads.',
          });
        } catch {
          // não bloqueia o fluxo se a remoção falhar
        }
      }
    }
  };

  const handleDragStart = (id: string) => setDragId(id);

  const handleDropById = (id: string, status: LeadStatus | 'ativo') => {
    const lead = data.leads.find(l => l.id === id);
    if (!lead) return;

    // Ativos: coluna manual — qualquer lead pode ser arrastado para cá.
    // Ativamos a marcação vendaFechada para o lead aparecer na coluna Ativos.
    if (status === 'ativo') {
      if (!lead.vendaFechada) {
        updateLead(id, { vendaFechada: true });
      }
      setDragId(null);
      return;
    }

    // Negociação e Negociação Perdida aceitam qualquer lead sem restrição.
    // Se o lead estava em "Ativos" (vendaFechada) e é arrastado para uma coluna
    // normal, tiramos a flag vendaFechada para ele sair da coluna Ativos.
    if (status === 'negociacao' || status === 'negociacao_perdida') {
      updateLead(id, { status, ...(lead.vendaFechada ? { vendaFechada: false } : {}) });
      setDragId(null);
      return;
    }

    // Identificação: precisa de nome do comprador + (telefone ou email)
    if (status === 'identificacao') {
      const faltando = camposFaltandoIdentificacao(lead);
      if (faltando.length > 0) {
        setCamposFaltando(faltando);
        setLeadBloqueado(lead);
        setTituloBloqueio('Identificação incompleta');
        setBloqueioOpen(true);
        setDragId(null);
        return;
      }
      updateLead(id, { status: 'identificacao', ...(lead.vendaFechada ? { vendaFechada: false } : {}) });
      setDragId(null);
      return;
    }

    // Qualificado: precisa de todos os campos comerciais
    if (status === 'qualificado') {
      const faltando = camposFaltandoQualificado(lead);
      if (faltando.length > 0) {
        setCamposFaltando(faltando);
        setLeadBloqueado(lead);
        setTituloBloqueio('Dados incompletos para Qualificado');
        setBloqueioOpen(true);
        setDragId(null);
        return;
      }
      // Só conta como novo qualificado se nunca passou pela coluna antes
      const jaEraQualificado = lead.qualificado === true;
      updateLead(id, { status: 'qualificado', qualificado: true, ...(lead.vendaFechada ? { vendaFechada: false } : {}) }, !jaEraQualificado);
      setDragId(null);
      return;
    }

    updateLead(id, { status, ...(lead.vendaFechada ? { vendaFechada: false } : {}) });
    setDragId(null);
  };

  const handleDrop = (status: LeadStatus | 'ativo') => {
    if (!dragId) return;
    handleDropById(dragId, status);
  };

  const toggleMaterial = (m: Material) => {
    setForm(f => ({
      ...f,
      materiais: f.materiais.includes(m) ? f.materiais.filter(x => x !== m) : [...f.materiais, m],
    }));
  };

  // ── Transferência de leads entre vendedores ──────────────────────────────────
  // Vendedores disponíveis como destino (todos exceto o usuário atual)
  const vendedoresTransfer = data.users.filter(
    u => (u.role === 'vendedor' || u.role === 'gestor' || u.role === 'representante_externo') && u.id !== currentUser?.id
  );

  const toggleSelectLead = (id: string) => {
    setSelectedLeadIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const entrarTransferMode = () => {
    setTransferMode(true);
    setSelectedLeadIds(new Set());
    setTransferTargetId('');
  };

  const sairTransferMode = () => {
    setTransferMode(false);
    setSelectedLeadIds(new Set());
    setTransferTargetId('');
    setTransferConfirmOpen(false);
  };

  const destinoTransfer = data.users.find(u => u.id === transferTargetId);

  const abrirConfirmTransfer = () => {
    if (selectedLeadIds.size === 0) {
      toast.error('Selecione ao menos um lead para transferir.');
      return;
    }
    if (!transferTargetId) {
      toast.error('Escolha o vendedor que vai receber os leads.');
      return;
    }
    setTransferConfirmOpen(true);
  };

  const confirmarTransferencia = () => {
    if (!transferTargetId || selectedLeadIds.size === 0) return;
    const ids = Array.from(selectedLeadIds);
    ids.forEach(id => updateLead(id, { responsavelId: transferTargetId }));
    toast.success(
      `${ids.length} lead${ids.length !== 1 ? 's' : ''} transferido${ids.length !== 1 ? 's' : ''} para ${destinoTransfer?.name || 'o vendedor'}.`,
      { description: 'Eles saíram do seu pipeline e agora aparecem só para quem recebeu.' }
    );
    sairTransferMode();
  };

  // ── Marcação com X: abrir modal para digitar motivo ──────────────────────────
  const abrirMarcacao = (lead: Lead) => {
    setLeadMarcacao(lead);
    setTextoMarcacao('');
    setMarcacaoOpen(true);
  };

  const salvarMarcacao = () => {
    if (!leadMarcacao || !textoMarcacao.trim()) return;
    updateLead(leadMarcacao.id, { marcadoX: true, motivoMarcacaoX: textoMarcacao.trim() });
    toast.success('Lead marcado em vermelho.', {
      description: 'Toque no card vermelho para ler o motivo da marcação.',
    });
    setMarcacaoOpen(false);
    setLeadMarcacao(null);
    setTextoMarcacao('');
  };

  const removerMarcacao = () => {
    if (!leadMarcacao) return;
    updateLead(leadMarcacao.id, { marcadoX: false, motivoMarcacaoX: '' });
    toast.success('Marcação removida.');
    setVisualizarMarcacaoOpen(false);
    setLeadMarcacao(null);
  };

  // ── Soltar lead: tira do pipeline e manda para a área de Leads Soltos ────────
  const abrirSoltar = (lead: Lead) => {
    setLeadSoltar(lead);
    setSoltarOpen(true);
  };

  const confirmarSoltar = () => {
    if (!leadSoltar) return;
    updateLead(leadSoltar.id, { solto: true });
    toast.success('Lead solto.', {
      description: `"${leadSoltar.empresa}" foi para a área de Leads Soltos e pode ser pego por qualquer vendedor.`,
    });
    setSoltarOpen(false);
    setLeadSoltar(null);
  };

  const statusColor: Record<LeadStatus, string> = {
    novo_lead: 'bg-muted text-muted-foreground',
    identificacao: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
    qualificado: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
    negociacao: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
    negociacao_perdida: 'bg-destructive/20 text-destructive',
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Leads</h1>
            <p className="text-muted-foreground text-xs mt-0.5">{myLeads.filter(l => !l.marcadoX && !l.solto).length} leads no pipeline</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant={transferMode ? 'default' : 'outline'}
              onClick={() => (transferMode ? sairTransferMode() : entrarTransferMode())}
            >
              <ArrowLeftRight className="w-4 h-4 mr-1.5" /> Transferir
            </Button>
            <Button size="sm" onClick={openNew} disabled={transferMode}>
              <Plus className="w-4 h-4 mr-1.5" /> Novo Lead
            </Button>
          </div>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-40 max-w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Pesquisar empresa..."
              value={searchEmpresa}
              onChange={e => setSearchEmpresa(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
            {searchEmpresa && (
              <button onClick={() => setSearchEmpresa('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <Select value={filterMaterial || 'all'} onValueChange={v => setFilterMaterial(v === 'all' ? '' : v)}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <Filter className="w-3 h-3 mr-1 shrink-0" />
              <SelectValue placeholder="Todos os materiais" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os materiais</SelectItem>
              {MATERIAIS.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
            </SelectContent>
          </Select>

          <Select value={filterCidade || 'all'} onValueChange={v => setFilterCidade(v === 'all' ? '' : v)}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <MapPin className="w-3 h-3 mr-1 shrink-0" />
              <SelectValue placeholder="Todas as cidades" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas as cidades</SelectItem>
              {cidadesDisponiveis.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
            </SelectContent>
          </Select>

          {isAdmin && (
            <Select value={filterVendedor || 'all'} onValueChange={v => setFilterVendedor(v === 'all' ? '' : v)}>
              <SelectTrigger className="h-8 w-48 text-xs">
                <User className="w-3 h-3 mr-1 shrink-0" />
                <SelectValue placeholder="Todos os vendedores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os vendedores</SelectItem>
                {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor' || u.role === 'representante_externo').map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {(searchEmpresa || filterMaterial || filterVendedor || filterCidade) && (
            <button
              onClick={() => { setSearchEmpresa(''); setFilterMaterial(''); setFilterVendedor(''); setFilterCidade(''); }}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg border border-border hover:bg-muted"
            >
              <X className="w-3 h-3" /> Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Kanban */}
      <div className="flex-1 overflow-x-auto overflow-y-auto">
        <div
          className="flex gap-3 p-4"
          style={{ minWidth: `${(COLUMNS.length - 1) * 224 + 320}px`, minHeight: '100%' }}
        >
          {COLUMNS.map(col => {
            const colLeads = myLeads
              .filter(l => (col.isAtivos ? l.vendaFechada === true : l.status === col.id && l.vendaFechada !== true) && !l.marcadoX && !l.solto)
              .sort((a, b) => {
                const aVenda = empresasComVendaMes.has(a.empresa.trim().toLowerCase()) ? 1 : 0;
                const bVenda = empresasComVendaMes.has(b.empresa.trim().toLowerCase()) ? 1 : 0;
                return bVenda - aVenda;
              });
            const totalKgColuna = colLeads.reduce((s, l) => s + (l.volumeEstimado || 0), 0);
            const totalToneladas = (totalKgColuna / 1000).toFixed(1);
            return (
              <div
                key={col.id}
                className={cn(
                  "flex flex-col shrink-0",
                  col.isAtivos ? "w-72 ring-2 ring-violet-400/50 rounded-xl" : "w-56",
                )}
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleDrop(col.id)}
              >
                {/* Cabeçalho da coluna */}
                <div className={cn(
                  "px-3 py-2 rounded-t-lg",
                  col.color,
                  col.isAtivos && "py-3 ring-1 ring-violet-500/30",
                )}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {col.isAtivos && <Award className="w-4 h-4 text-violet-700 dark:text-violet-300 shrink-0" />}
                      <p className={cn("text-foreground truncate", col.isAtivos ? "text-sm font-bold" : "text-xs font-semibold")}>{col.label}</p>
                      {totalKgColuna > 0 && (
                        <span className="text-xs text-primary font-bold shrink-0">{totalToneladas}t</span>
                      )}
                    </div>
                    <span className="text-xs bg-background/60 rounded-full px-1.5 py-0.5 font-bold shrink-0 ml-1">{colLeads.length}</span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 leading-tight">{col.desc}</p>
                </div>

                {/* Cards */}
                <div className={cn("flex-1 rounded-b-lg p-2 space-y-2 min-h-24", col.bodyColor)}>
                  {colLeads.map(lead => {
                    const followUpAtrasado = lead.dataRetorno
                      ? new Date(lead.dataRetorno + 'T00:00:00') < new Date(new Date().toDateString())
                      : false;
                    const isNegociacao = col.id === 'negociacao';
                    // Troféu: somente quando há venda registrada no mês atual
                    const isVendaFechada = empresasComVendaMes.has(lead.empresa.trim().toLowerCase());

                    return (
                      <div
                        key={lead.id}
                        draggable={!transferMode && !lead.marcadoX}
                        onDragStart={() => handleDragStart(lead.id)}
                        className={cn(
                          "group rounded-lg p-3 cursor-pointer hover:shadow-md transition-all border select-none relative",
                          lead.marcadoX
                            ? "bg-red-500 dark:bg-red-700 border-red-700 dark:border-red-800"
                            : col.isAtivos && isVendaFechada
                            ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-400 dark:border-emerald-600"
                            : col.isAtivos
                            ? "bg-white dark:bg-violet-900/40 border-violet-300 dark:border-violet-700"
                            : isVendaFechada
                            ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-400 dark:border-emerald-600"
                            : followUpAtrasado
                            ? "bg-card border-amber-400 dark:border-amber-500"
                            : "bg-card border-border",
                          transferMode && selectedLeadIds.has(lead.id) && "ring-2 ring-primary border-primary"
                        )}
                        onClick={() => {
                          if (transferMode) { toggleSelectLead(lead.id); return; }
                          if (lead.marcadoX) {
                            setLeadMarcacao(lead);
                            setVisualizarMarcacaoOpen(true);
                            return;
                          }
                          setSelectedLead(lead); setDetailOpen(true);
                        }}
                      >
                        {/* Checkbox do modo de transferência */}
                        {transferMode && (
                          <button
                            onClick={(e) => { e.stopPropagation(); toggleSelectLead(lead.id); }}
                            className={cn(
                              "absolute top-2 left-2 z-10 rounded transition-colors",
                              selectedLeadIds.has(lead.id)
                                ? "text-primary"
                                : "text-muted-foreground/60 hover:text-foreground"
                            )}
                            title={selectedLeadIds.has(lead.id) ? 'Selecionado' : 'Selecionar'}
                          >
                            {selectedLeadIds.has(lead.id)
                              ? <CheckSquare className="w-5 h-5" />
                              : <Square className="w-5 h-5" />}
                          </button>
                        )}

                        {/* Troféu para vendas fechadas */}
                        {isVendaFechada && !col.isAtivos && (
                          <span
                            className="absolute top-2 right-2 text-base leading-none select-none pointer-events-none"
                            title="Venda fechada!"
                          >
                            🏆
                          </span>
                        )}

                        {/* Selo de cliente ativo (coluna Ativos) — com troféu quando há venda no mês */}
                        {col.isAtivos && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-600 text-white select-none pointer-events-none">
                            {isVendaFechada && <span title="Venda fechada neste mês">🏆</span>}
                            <Award className="w-3 h-3" /> Ativo
                          </span>
                        )}

                        {/* Botão pequeno: soltar lead (envia para Leads Soltos) */}
                        {!transferMode && !lead.marcadoX && !isVendaFechada && !col.isAtivos && (
                          <button
                            onClick={(e) => { e.stopPropagation(); abrirSoltar(lead); }}
                            title="Soltar lead — enviar para a área de Leads Soltos"
                            className="absolute top-1.5 right-1.5 z-10 flex items-center justify-center w-6 h-6 rounded-md bg-muted/70 text-muted-foreground hover:bg-amber-100 dark:hover:bg-amber-900/50 hover:text-amber-600 dark:hover:text-amber-400 border border-border/60 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                          >
                            <Unlink className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <div className={cn("flex items-start justify-between gap-1", transferMode && "pl-7")}>
                          <p className={cn(
                            "text-xs font-semibold truncate",
                            lead.marcadoX ? "text-white pr-5"
                            : isVendaFechada ? "text-emerald-700 dark:text-emerald-300 pr-5" : "text-foreground"
                          )}>{lead.empresa}</p>
                          {!lead.marcadoX && !isVendaFechada && followUpAtrasado && (
                            <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                          )}
                        </div>
                        {lead.comprador && (
                          <p className={cn(
                            "text-xs mt-0.5 flex items-center gap-1",
                            lead.marcadoX ? "text-red-50" : "text-muted-foreground"
                          )}>
                            <User className="w-3 h-3" />{lead.comprador}
                          </p>
                        )}
                        <p className={cn(
                          "text-xs flex items-center gap-1 mt-0.5",
                          lead.marcadoX ? "text-red-50" : "text-muted-foreground"
                        )}>
                          <MapPin className="w-3 h-3" />{lead.cidade}/{lead.estado}
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {lead.materiais.slice(0, 2).map(m => (
                            <span key={m} className={cn(
                              "text-xs px-1.5 py-0.5 rounded",
                              lead.marcadoX ? "bg-red-700/60 text-white" : "bg-primary/10 text-primary"
                            )}>{m}</span>
                          ))}
                          {lead.materiais.length > 2 && (
                            <span className={cn("text-xs", lead.marcadoX ? "text-red-50" : "text-muted-foreground")}>+{lead.materiais.length - 2}</span>
                          )}
                        </div>
                        {lead.qualificado && lead.status !== 'qualificado' && !lead.marcadoX && (
                          <div className="mt-1.5">
                            <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 font-medium">
                              <ShieldCheck className="w-3 h-3" /> Qualificado
                            </span>
                          </div>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <p className={cn("text-xs", lead.marcadoX ? "text-red-50" : "text-muted-foreground")}>{lead.atualizadoEm}</p>
                          {lead.volumeEstimado > 0 && (
                            <span className={cn("text-xs font-medium", lead.marcadoX ? "text-white" : "text-primary")}>{(lead.volumeEstimado / 1000).toFixed(1)}t</span>
                          )}
                        </div>

                        {/* Botão de marcação com X (rodapé do card) */}
                        {!transferMode && (!isNegociacao || lead.marcadoX) && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              if (lead.marcadoX) {
                                setLeadMarcacao(lead);
                                setVisualizarMarcacaoOpen(true);
                              } else {
                                abrirMarcacao(lead);
                              }
                            }}
                            className={cn(
                              "w-full flex items-center justify-center gap-1 mt-2 py-1.5 rounded-lg border text-xs font-medium transition-all",
                              lead.marcadoX
                                ? "border-white/40 bg-white/15 text-white hover:bg-white/25"
                                : "border-border bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground opacity-0 group-hover:opacity-100 focus:opacity-100"
                            )}
                            title={lead.marcadoX ? 'Ver motivo da marcação' : 'Marcar com X'}
                          >
                            <X className="w-3.5 h-3.5" />
                            {lead.marcadoX ? 'Ver motivo' : 'Marcar com X'}
                          </button>
                        )}

                        {/* Botões de ação para Negociação */}
                        {isNegociacao && !transferMode && !lead.marcadoX && (
                          <div className="flex gap-2 mt-2" onClick={e => e.stopPropagation()}>
                            <button
                              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-100 dark:hover:bg-red-900/60 transition-colors"
                              title="Negociação perdida"
                              onClick={() => { setLeadPerda(lead); setTextoMotivo(''); setMotivoPerdaOpen(true); }}
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Perdemos
                            </button>
                            <button
                              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-emerald-400 dark:border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors"
                              title="Venda fechada — registrar"
                              onClick={() => {
                                navigate('/vendas', {
                                  state: { openForm: true, leadId: lead.id, empresa: lead.empresa, condicaoPagamento: lead.condicaoPagamento },
                                });
                              }}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Fechamos!
                            </button>
                          </div>
                        )}

                        {/* Aviso de retorno automático para negociacao_perdida */}
                        {col.id === 'negociacao_perdida' && lead.atualizadoEm && (() => {
                          const partes = lead.atualizadoEm.split('T')[0].split('-').map(Number);
                          const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
                          const hoje = new Date(); hoje.setHours(0,0,0,0);
                          const dias = Math.floor((hoje.getTime() - atualizadoEm.getTime()) / (1000 * 60 * 60 * 24));
                          const restam = Math.max(0, 3 - dias);
                          return restam > 0 ? (
                            <div className="mt-1.5 text-xs text-red-600 dark:text-red-400 font-medium">
                              Volta para Qualificado em {restam} dia{restam !== 1 ? 's' : ''}
                            </div>
                          ) : null;
                        })()}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}

          {/* ── Painel: Leads marcados com X (visível para todos os vendedores) ── */}
          {painelXOculto ? (
            <div className="flex flex-col shrink-0 w-12">
              <button
                onClick={() => setPainelXOculto(false)}
                title="Mostrar painel de marcados com X"
                className="flex flex-col items-center justify-center gap-2 w-12 h-full rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors text-red-600 dark:text-red-300 py-3"
              >
                <ChevronRight className="w-4 h-4 rotate-180" />
                <X className="w-4 h-4" />
                <span className="text-xs font-bold bg-red-500 text-white rounded-full px-1.5 py-0.5">{leadsMarcadosX.length}</span>
              </button>
            </div>
          ) : (
          <div className="flex flex-col w-60 shrink-0">
            <div className="px-3 py-2 rounded-t-lg bg-red-50 dark:bg-red-950/50 border border-b-0 border-red-300 dark:border-red-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 min-w-0">
                  <X className="w-3.5 h-3.5 text-red-600 dark:text-red-400 shrink-0" />
                  <p className="text-xs font-semibold text-red-700 dark:text-red-300 truncate">Marcados com X</p>
                </div>
                <div className="flex items-center gap-1 shrink-0 ml-1">
                  <span className="text-xs bg-red-500 text-white rounded-full px-1.5 py-0.5 font-bold">{leadsMarcadosX.length}</span>
                  <button
                    onClick={() => setPainelXOculto(true)}
                    title="Ocultar painel"
                    className="flex items-center justify-center w-5 h-5 rounded bg-red-100 dark:bg-red-900/40 hover:bg-red-200 dark:hover:bg-red-800/60 text-red-600 dark:text-red-300 transition-colors"
                  >
                    <EyeOff className="w-3 h-3" />
                  </button>
                </div>
              </div>
              <p className="text-xs text-red-600/80 dark:text-red-400/80 mt-0.5 leading-tight">Marcados por todos os vendedores</p>
            </div>
            <div className="flex-1 rounded-b-lg p-2 space-y-2 min-h-24 bg-red-50/40 dark:bg-red-950/20 border border-t-0 border-red-300 dark:border-red-800">
              {leadsMarcadosX.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-8 px-3">
                  <X className="w-6 h-6 text-red-300 dark:text-red-800 mb-2" />
                  <p className="text-xs text-muted-foreground">Nenhum lead marcado com X ainda.</p>
                </div>
              ) : leadsMarcadosX.map(lead => {
                  const vendedor = data.users.find(u => u.id === lead.responsavelId)?.name.split(' ')[0] || '—';
                  return (
                    <div
                      key={lead.id}
                      onClick={() => { setLeadMarcacao(lead); setVisualizarMarcacaoOpen(true); }}
                      className="group rounded-lg p-3 bg-card border border-red-300 dark:border-red-800/80 cursor-pointer hover:border-red-400 dark:hover:border-red-600 hover:shadow-sm transition-all select-none"
                    >
                      <div className="flex items-start justify-between gap-1.5">
                        <p className="text-xs font-semibold text-foreground truncate">{lead.empresa}</p>
                        <X className="w-3.5 h-3.5 text-red-500 shrink-0 mt-0.5" />
                      </div>
                      {lead.comprador && (
                        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <User className="w-3 h-3" />{lead.comprador}
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />{lead.cidade}/{lead.estado}
                      </p>
                      {lead.materiais.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {lead.materiais.slice(0, 2).map(m => (
                            <span key={m} className="text-xs px-1.5 py-0.5 rounded bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300">{m}</span>
                          ))}
                          {lead.materiais.length > 2 && (
                            <span className="text-xs text-red-600 dark:text-red-400">+{lead.materiais.length - 2}</span>
                          )}
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-muted-foreground">Marcado por {vendedor}</span>
                        {lead.volumeEstimado > 0 && (
                          <span className="text-xs text-red-600 dark:text-red-400 font-medium">{(lead.volumeEstimado / 1000).toFixed(1)}t</span>
                        )}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); setLeadMarcacao(lead); setVisualizarMarcacaoOpen(true); }}
                        className="w-full flex items-center justify-center gap-1 mt-2 py-1.5 rounded-lg border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-900/60 text-xs font-medium transition-all"
                      >
                        <Eye className="w-3.5 h-3.5" /> Ver motivo
                      </button>
                    </div>
                  );
                })}
            </div>
          </div>
          )}
        </div>
      </div>

      {/* Barra de transferência (modo seleção) */}
      {transferMode && (
        <div className="shrink-0 border-t border-border bg-card px-4 py-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-sm">
            <CheckSquare className="w-4 h-4 text-primary" />
            <span className="font-medium">
              {selectedLeadIds.size} lead{selectedLeadIds.size !== 1 ? 's' : ''} selecionado{selectedLeadIds.size !== 1 ? 's' : ''}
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
            <Button size="sm" onClick={abrirConfirmTransfer} disabled={selectedLeadIds.size === 0 || !transferTargetId}>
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
              Transferir <strong className="text-foreground">{selectedLeadIds.size}</strong> lead{selectedLeadIds.size !== 1 ? 's' : ''} para{' '}
              <strong className="text-foreground">{destinoTransfer?.name || '—'}</strong>?
            </p>
            <p className="text-xs text-muted-foreground">
              Eles sairão do seu pipeline e passarão a aparecer apenas para o vendedor escolhido.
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

      {/* Dialog de confirmação — Soltar lead */}
      <Dialog open={soltarOpen} onOpenChange={setSoltarOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Unlink className="w-5 h-5 text-amber-500" />
              Soltar lead
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              Quer soltar <strong className="text-foreground">{leadSoltar?.empresa}</strong>?
            </p>
            <p className="text-xs text-muted-foreground">
              Ele sai do seu pipeline e vai para a área de <strong>Leads Soltos</strong>, onde
              qualquer vendedor pode pegá-lo. Você pode levá-lo de volta a qualquer momento.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setSoltarOpen(false)}>Cancelar</Button>
            <Button onClick={confirmarSoltar}>
              <Unlink className="w-4 h-4 mr-1.5" /> Confirmar e soltar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal — Marcar com X (digitar motivo) */}
      <Dialog open={marcacaoOpen} onOpenChange={open => { if (!open) setMarcacaoOpen(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <X className="w-5 h-5 text-red-500" />
              Marcar lead com X
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Por que você está marcando <strong className="text-foreground">{leadMarcacao?.empresa}</strong> com X?
              O card ficará vermelho e o motivo aparece ao clicar nele.
            </p>
            <Textarea
              placeholder="Ex: Cliente parou de responder, sem interesse, dados incorretos, fora do perfil..."
              value={textoMarcacao}
              onChange={e => setTextoMarcacao(e.target.value)}
              rows={4}
              className="resize-none"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setMarcacaoOpen(false)}>Cancelar</Button>
            <Button
              variant="destructive"
              disabled={!textoMarcacao.trim()}
              onClick={salvarMarcacao}
            >
              <X className="w-4 h-4 mr-1.5" />
              Marcar com X
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal — Visualizar motivo da marcação (card vermelho) */}
      <Dialog open={visualizarMarcacaoOpen} onOpenChange={setVisualizarMarcacaoOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              {leadMarcacao?.empresa}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> Motivo da marcação
            </p>
            <p className="text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 rounded-lg p-3 whitespace-pre-wrap">
              {leadMarcacao?.motivoMarcacaoX || '—'}
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setVisualizarMarcacaoOpen(false)}>Fechar</Button>
            <Button onClick={() => { setVisualizarMarcacaoOpen(false); if (leadMarcacao) { setSelectedLead(leadMarcacao); setDetailOpen(true); } }}>
              <Edit className="w-4 h-4 mr-1.5" /> Ver detalhes
            </Button>
            <Button variant="destructive" onClick={removerMarcacao}>
              <X className="w-4 h-4 mr-1.5" /> Remover marcação
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              {selectedLead?.empresa}
            </DialogTitle>
          </DialogHeader>
          {selectedLead && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 pr-4">
                <div className={cn("inline-flex items-center px-3 py-1 rounded-full text-xs font-medium", statusColor[selectedLead.status])}>
                  {COLUMNS.find(c => c.id === selectedLead.status)?.label}
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">Comprador</p><p className="font-medium">{selectedLead.comprador || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Cidade/Estado</p><p className="font-medium">{selectedLead.cidade}/{selectedLead.estado}</p></div>
                  <div><p className="text-xs text-muted-foreground">Telefone</p><p className="font-medium">{selectedLead.telefone || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium truncate">{selectedLead.email || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Pagamento</p><p className="font-medium">{selectedLead.condicaoPagamento || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Volume Est.</p><p className="font-medium">{selectedLead.volumeEstimado > 0 ? `${selectedLead.volumeEstimado.toLocaleString()} kg/mês` : '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Análise Crédito</p><p className="font-medium capitalize">{selectedLead.analiseCredito.replace(/_/g, ' ')}</p></div>
                  <div><p className="text-xs text-muted-foreground">Tipo</p><p className="font-medium">{selectedLead.clienteNovo ? 'Novo' : 'Base'}</p></div>
                </div>

                {/* CNPJ da empresa — editável direto no detalhe */}
                <div className="rounded-lg border border-border bg-muted/30 p-3 space-y-2">
                  <Label className="text-xs flex items-center gap-1.5">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    CNPJ da empresa
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      placeholder="00.000.000/0000-00"
                      value={cnpjEdit}
                      onChange={e => setCnpjEdit(formatarCnpj(e.target.value))}
                      className="flex-1"
                      inputMode="numeric"
                    />
                    <Button
                      size="sm"
                      variant="default"
                      onClick={salvarCnpj}
                      disabled={cnpjSalvando || (cnpjEdit.trim() === (selectedLead.cnpj || '').trim() && cnpjEdit.trim() !== '')}
                    >
                      {cnpjSalvando ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4 mr-1" />}
                      {selectedLead.cnpj ? 'Atualizar' : 'Adicionar'}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {selectedLead.cnpj
                      ? 'CNPJ registrado. Você pode editar a qualquer momento.'
                      : 'Nenhum CNPJ cadastrado ainda. Digite acima e toque em Adicionar.'}
                  </p>
                </div>

                {selectedLead.materiais.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Materiais</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedLead.materiais.map(m => (
                        <span key={m} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">{m}</span>
                      ))}
                    </div>
                  </div>
                )}

                {selectedLead.motivoPerda && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                      <XCircle className="w-3.5 h-3.5 text-destructive" />
                      Motivo da perda
                    </p>
                    <p className="text-sm bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-800 dark:text-red-300 rounded-lg p-3">{selectedLead.motivoPerda}</p>
                  </div>
                )}

                {selectedLead.observacoes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1">Observações</p>
                    <p className="text-sm bg-muted rounded-lg p-3">{selectedLead.observacoes}</p>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">Último contato</p><p className="font-medium">{selectedLead.ultimoContato || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Próxima ação</p><p className="font-medium">{selectedLead.proximaAcao || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Data retorno</p><p className="font-medium">{selectedLead.dataRetorno || '—'}</p></div>
                  <div>
                    <p className="text-xs text-muted-foreground">Responsável</p>
                    <p className="font-medium">{data.users.find(u => u.id === selectedLead.responsavelId)?.name.split(' ')[0] || '—'}</p>
                  </div>
                </div>
              </div>
            </ScrollArea>
          )}
          <DialogFooter className="gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => selectedLead && deleteLead(selectedLead.id)}>
              <Trash2 className="w-4 h-4" /> Excluir
            </Button>
            <Button size="sm" className="gap-1.5" onClick={() => selectedLead && openEdit(selectedLead)}>
              <Edit className="w-4 h-4" /> Editar Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de bloqueio */}
      <Dialog open={bloqueioOpen} onOpenChange={setBloqueioOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              {tituloBloqueio}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              O lead <strong className="text-foreground">{leadBloqueado?.empresa}</strong> precisa das seguintes informações:
            </p>
            <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-lg p-3 space-y-1.5">
              {camposFaltando.map(campo => (
                <div key={campo} className="flex items-center gap-2 text-sm text-amber-800 dark:text-amber-300">
                  <X className="w-3.5 h-3.5 shrink-0" />
                  {campo}
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">Edite o lead, preencha os campos acima e tente novamente.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBloqueioOpen(false)}>Fechar</Button>
            <Button onClick={() => {
              setBloqueioOpen(false);
              if (leadBloqueado) openEdit(leadBloqueado);
            }}>
              <Edit className="w-4 h-4 mr-1.5" /> Editar Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal — Motivo da perda */}
      <Dialog open={motivoPerdaOpen} onOpenChange={open => { if (!open) setMotivoPerdaOpen(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <XCircle className="w-5 h-5 text-destructive" />
              Por que perdemos essa negociação?
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1">
            <p className="text-sm text-muted-foreground">
              Conta o que aconteceu com <strong className="text-foreground">{leadPerda?.empresa}</strong>. Isso ajuda a melhorar nas próximas negociações.
            </p>
            <Textarea
              placeholder="Ex: Preço acima do concorrente, prazo de entrega, cliente escolheu outro fornecedor..."
              value={textoMotivo}
              onChange={e => setTextoMotivo(e.target.value)}
              rows={4}
              className="resize-none"
              autoFocus
            />
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setMotivoPerdaOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="destructive"
              disabled={!textoMotivo.trim()}
              onClick={() => {
                if (!leadPerda) return;
                updateLead(leadPerda.id, { status: 'negociacao_perdida', motivoPerda: textoMotivo.trim() });
                setMotivoPerdaOpen(false);
                setLeadPerda(null);
                setTextoMotivo('');
              }}
            >
              <XCircle className="w-4 h-4 mr-1.5" />
              Confirmar perda
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={(open) => { if (open) setFormOpen(true); else cancelarForm(); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Editar Lead' : 'Novo Lead'}</DialogTitle>
          </DialogHeader>
          <ScrollArea className="max-h-[70vh]">
            <div className="grid grid-cols-2 gap-4 pr-4">
              <div className="space-y-1 col-span-2">
                <Label className="text-xs">Empresa *</Label>
                <Input
                  value={form.empresa}
                  onChange={e => setForm(f => ({ ...f, empresa: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Comprador</Label>
                <Input value={form.comprador} onChange={e => setForm(f => ({ ...f, comprador: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Telefone</Label>
                <Input value={form.telefone} onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Email</Label>
                <Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-1 col-span-2">
                <Label className="text-xs flex items-center gap-1.5">
                  CNPJ
                  <span className="flex items-center gap-1 text-[10px] font-medium text-primary/80 bg-primary/10 px-1.5 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> Anti-dumping
                  </span>
                </Label>
                <Input
                  placeholder="00.000.000/0000-00"
                  value={form.cnpj}
                  onChange={e => setForm(f => ({ ...f, cnpj: formatarCnpj(e.target.value) }))}
                  inputMode="numeric"
                  className={cn(
                    dumpStatus === 'bloqueado' && 'border-red-500 focus-visible:ring-red-500',
                    dumpStatus === 'checking' && 'border-amber-400 focus-visible:ring-amber-400',
                    dumpStatus === 'livre' && 'border-emerald-400 focus-visible:ring-emerald-400',
                  )}
                />
                {/* Verificando CNPJ */}
                {dumpStatus === 'checking' && (
                  <div className="flex items-center gap-2 mt-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg">
                    <Loader2 className="w-3.5 h-3.5 text-amber-500 shrink-0 animate-spin" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Verificando se esse CNPJ já foi registrado por alguém…
                    </p>
                  </div>
                )}
                {/* CNPJ livre — pode registrar */}
                {dumpStatus === 'livre' && !isEditing && (
                  <div className="flex items-center gap-2 mt-1.5 px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 rounded-lg">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      CNPJ liberado. Essa empresa ainda não foi cadastrada por ninguém.
                    </p>
                  </div>
                )}
                {/* CNPJ duplicado — bloqueia o registro */}
                {dumpStatus === 'bloqueado' && dumpEmpresa && (
                  <div className="flex items-start gap-2 mt-1.5 px-3 py-2.5 bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-700 rounded-lg">
                    <ShieldBan className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                    <div className="text-xs text-red-700 dark:text-red-400 space-y-1">
                      <p className="font-semibold">
                        CNPJ já registrado — bloqueada pelo anti-dumping
                      </p>
                      <p>
                        Encontrada como <span className="font-semibold">{origemLabel(dumpEmpresa.origem)}</span>:{' '}
                        &ldquo;<span className="font-semibold">{dumpEmpresa.nome}</span>&rdquo;
                      </p>
                      <p>
                        Registrada por <span className="font-semibold">{nomeUsuario(dumpEmpresa.registradoPorId)}</span>
                        {dumpEmpresa.criadoEm && (
                          <> em <span className="font-semibold">{formatarDataRegistro(dumpEmpresa.criadoEm)}</span></>
                        )}.
                      </p>
                    </div>
                  </div>
                )}
                {/* Aviso quando ainda não há CNPJ preenchido */}
                {dumpStatus === 'idle' && !isEditing && (
                  <p className="text-xs text-muted-foreground mt-1">
                    Digite o CNPJ para o sistema verificar automaticamente se a empresa já foi cadastrada.
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Cidade</Label>
                <Input value={form.cidade} onChange={e => setForm(f => ({ ...f, cidade: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Estado</Label>
                <Select value={form.estado} onValueChange={v => setForm(f => ({ ...f, estado: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ESTADOS.map(e => <SelectItem key={e} value={e}>{e}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Condição de Pagamento</Label>
                <Input
                  placeholder="Ex: 30/60/90, 28 DDL, À vista..."
                  value={form.condicaoPagamento}
                  onChange={e => setForm(f => ({ ...f, condicaoPagamento: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Volume Estimado (kg/mês)</Label>
                <Input type="number" value={form.volumeEstimado || ''} onChange={e => setForm(f => ({ ...f, volumeEstimado: Number(e.target.value) }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Análise de Crédito</Label>
                <Select value={form.analiseCredito} onValueChange={v => setForm(f => ({ ...f, analiseCredito: v as Lead['analiseCredito'] }))}>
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
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v as LeadStatus }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {COLUMNS.map(c => <SelectItem key={c.id} value={c.id}>{c.label}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Último Contato</Label>
                <Input type="date" value={form.ultimoContato} onChange={e => setForm(f => ({ ...f, ultimoContato: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Data de Retorno</Label>
                <Input type="date" value={form.dataRetorno} onChange={e => setForm(f => ({ ...f, dataRetorno: e.target.value }))} />
              </div>
              {isAdmin && (
                <div className="space-y-1 col-span-2">
                  <Label className="text-xs">Responsável</Label>
                  <Select value={form.responsavelId} onValueChange={v => setForm(f => ({ ...f, responsavelId: v }))}>
                    <SelectTrigger><SelectValue placeholder="Selecionar vendedor" /></SelectTrigger>
                    <SelectContent>
                      {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor' || u.role === 'representante_externo').map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Materiais de Interesse</Label>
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
              <div className="space-y-1">
                <Label className="text-xs">Próxima Ação</Label>
                <Input value={form.proximaAcao} onChange={e => setForm(f => ({ ...f, proximaAcao: e.target.value }))} />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Tipo</Label>
                <Select value={form.clienteNovo ? 'novo' : 'base'} onValueChange={v => setForm(f => ({ ...f, clienteNovo: v === 'novo' }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="novo">Cliente Novo</SelectItem>
                    <SelectItem value="base">Base</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1">
                <Label className="text-xs">Observações</Label>
                <Textarea rows={3} value={form.observacoes} onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))} />
              </div>
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={cancelarForm}>Cancelar</Button>
            <Button
              onClick={handleSave}
              disabled={dumpBloqueado}
              title={dumpBloqueado && dumpStatus === 'bloqueado' ? 'Empresa duplicada bloqueada pelo anti-dumping' : undefined}
            >
              {isEditing ? 'Salvar Alterações' : dumpStatus === 'checking' ? 'Verificando CNPJ…' : 'Criar Lead'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
