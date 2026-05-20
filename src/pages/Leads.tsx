import React, { useState, useEffect, useRef } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Lead, LeadStatus, Material } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Progress } from '@/components/ui/progress';
import {
  Plus, MapPin, User, Trash2, Edit, Building2,
  Filter, X, CalendarCheck, Search, Mail, AlertTriangle, Phone,
  Flame, Thermometer, Snowflake, Wind, ShieldCheck, Settings2
} from 'lucide-react';
import { cn } from '@/lib/utils';


// Campos obrigatórios para qualificar um lead
function camposFaltandoParaQualificar(lead: Lead): string[] {
  const faltando: string[] = [];
  if (!lead.comprador?.trim()) faltando.push('Nome do comprador');
  if (!lead.telefone?.trim()) faltando.push('Telefone');
  if (!lead.condicaoPagamento?.trim()) faltando.push('Condição de pagamento');
  if (!lead.volumeEstimado || lead.volumeEstimado <= 0) faltando.push('Volume estimado por mês');
  if (!lead.materiais || lead.materiais.length === 0) faltando.push('Materiais que compra');
  return faltando;
}

// Retorna a data da segunda-feira da semana atual (início do dia, 00:00)
function getInicioSemana(): Date {
  const agora = new Date();
  const diaSemana = agora.getDay(); // 0=Dom, 1=Seg, ..., 6=Sab
  const diff = diaSemana === 0 ? -6 : 1 - diaSemana; // dias até a última segunda
  const segundaFeira = new Date(agora);
  segundaFeira.setDate(agora.getDate() + diff);
  segundaFeira.setHours(0, 0, 0, 0); // início do dia — compatível com datas parseadas como 00:00
  return segundaFeira;
}

const COLUMNS: { id: LeadStatus; label: string; color: string; bodyColor: string }[] = [
  { id: 'novo_lead', label: 'Novo Lead', color: 'bg-slate-200 dark:bg-slate-700', bodyColor: 'bg-slate-100 dark:bg-slate-800' },
  { id: 'ligar_novamente', label: 'Ligar Novamente', color: 'bg-blue-200 dark:bg-blue-900', bodyColor: 'bg-blue-50 dark:bg-blue-950' },
  { id: 'enviar_email', label: 'Enviar Email', color: 'bg-orange-200 dark:bg-orange-900', bodyColor: 'bg-orange-50 dark:bg-orange-950' },
  { id: 'em_contato_comprador', label: 'Qualificado', color: 'bg-indigo-200 dark:bg-indigo-900', bodyColor: 'bg-indigo-50 dark:bg-indigo-950' },
  { id: 'cotacao_enviada', label: 'Cotação Enviada', color: 'bg-cyan-200 dark:bg-cyan-900', bodyColor: 'bg-cyan-50 dark:bg-cyan-950' },
  { id: 'visita_marcada', label: 'Visita Marcada', color: 'bg-violet-200 dark:bg-violet-900', bodyColor: 'bg-violet-50 dark:bg-violet-950' },
  { id: 'cliente_ativo', label: 'Cliente Ativo', color: 'bg-emerald-200 dark:bg-emerald-900', bodyColor: 'bg-emerald-50 dark:bg-emerald-950' },
  { id: 'cliente_inativo', label: 'Clientes Inativos', color: 'bg-amber-200 dark:bg-amber-900', bodyColor: 'bg-amber-50 dark:bg-amber-950' },
  { id: 'perdido', label: 'Perdido', color: 'bg-red-200 dark:bg-red-900', bodyColor: 'bg-red-50 dark:bg-red-950' },
];

const DIAS_INATIVIDADE = 40;

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];


const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

const emptyLead: Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'> = {
  empresa: '', cidade: '', estado: 'SP', comprador: '', telefone: '', email: '',
  condicaoPagamento: '30 DDL', materiais: [], volumeEstimado: 0, clienteNovo: true,
  analiseCredito: 'nao', observacoes: '', ultimoContato: '', proximaAcao: '',
  dataRetorno: '', responsavelId: '', status: 'novo_lead', emailEnviado: false,
  qualificado: false,
};


type TemperaturaLead = 'congelado' | 'gelado' | 'frio' | 'morno' | 'quente' | 'fervendo';

function getTemperaturaLead(atualizadoEm: string): TemperaturaLead {
  if (!atualizadoEm) return 'congelado';
  const partes = atualizadoEm.split('-').map(Number);
  const data = new Date(partes[0], partes[1] - 1, partes[2]);
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const dias = Math.floor((hoje.getTime() - data.getTime()) / (1000 * 60 * 60 * 24));
  if (dias <= 2) return 'fervendo';
  if (dias <= 7) return 'quente';
  if (dias <= 14) return 'morno';
  if (dias <= 30) return 'frio';
  if (dias <= 60) return 'gelado';
  return 'congelado';
}

const TEMPERATURA_CONFIG: Record<TemperaturaLead, {
  label: string;
  icon: React.ReactNode;
  textColor: string;
  bgColor: string;
}> = {
  fervendo: {
    label: 'Fervendo',
    icon: <Flame className="w-3 h-3" />,
    textColor: 'text-red-600 dark:text-red-400',
    bgColor: 'bg-red-100 dark:bg-red-900/40',
  },
  quente: {
    label: 'Quente',
    icon: <Flame className="w-3 h-3" />,
    textColor: 'text-orange-600 dark:text-orange-400',
    bgColor: 'bg-orange-100 dark:bg-orange-900/40',
  },
  morno: {
    label: 'Morno',
    icon: <Thermometer className="w-3 h-3" />,
    textColor: 'text-yellow-600 dark:text-yellow-400',
    bgColor: 'bg-yellow-100 dark:bg-yellow-900/40',
  },
  frio: {
    label: 'Frio',
    icon: <Wind className="w-3 h-3" />,
    textColor: 'text-sky-600 dark:text-sky-400',
    bgColor: 'bg-sky-100 dark:bg-sky-900/40',
  },
  gelado: {
    label: 'Gelado',
    icon: <Snowflake className="w-3 h-3" />,
    textColor: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-100 dark:bg-blue-900/40',
  },
  congelado: {
    label: 'Congelado',
    icon: <Snowflake className="w-3 h-3" />,
    textColor: 'text-indigo-600 dark:text-indigo-300',
    bgColor: 'bg-indigo-100 dark:bg-indigo-900/40',
  },
};

function getDiaSemana(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const nomes = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  return nomes[date.getDay()];
}

export default function Leads() {
  const { currentUser, data, addLead, updateLead, deleteLead, addVisita, deleteVisita, metaQualificadosSemana, updateMetaQualificadosSemana } = useApp();
  const [formOpen, setFormOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [editMetaSemanalOpen, setEditMetaSemanalOpen] = useState(false);
  const [novaMetaSemanal, setNovaMetaSemanal] = useState(metaQualificadosSemana);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form, setForm] = useState<Omit<Lead, 'id' | 'criadoEm' | 'atualizadoEm'>>(emptyLead);
  const [dragId, setDragId] = useState<string | null>(null);
  const [filterVendedor, setFilterVendedor] = useState('');
  const [searchEmpresa, setSearchEmpresa] = useState('');
  const [filterMaterial, setFilterMaterial] = useState('');

  // Touch drag-and-drop
  const touchDragId = useRef<string | null>(null);
  const touchGhost = useRef<HTMLElement | null>(null);
  const touchOverCol = useRef<LeadStatus | null>(null);
  const [touchDragging, setTouchDragging] = useState(false);
  const [touchOverColState, setTouchOverColState] = useState<LeadStatus | null>(null);

  // Modal de visita
  const [visitaModalOpen, setVisitaModalOpen] = useState(false);
  const [pendingDragLead, setPendingDragLead] = useState<Lead | null>(null);

  // Modal de bloqueio — campos faltando para qualificar
  const [bloqueioQualificadoOpen, setBloqueioQualificadoOpen] = useState(false);
  const [camposFaltando, setCamposFaltando] = useState<string[]>([]);
  const [leadBloqueado, setLeadBloqueado] = useState<Lead | null>(null);
  const [visitaForm, setVisitaForm] = useState({
    data: '',
    horario: '',
    endereco: '',
    cidade: '',
    contatoRecebimento: '',
  });

  const isAdmin = currentUser?.role === 'gestor';

  const myLeads = data.leads.filter(l => {
    if (isAdmin) {
      if (filterVendedor && l.responsavelId !== filterVendedor) return false;
    } else {
      if (l.responsavelId !== currentUser?.id) return false;
    }
    if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
    if (filterMaterial && !l.materiais.includes(filterMaterial as Material)) return false;
    return true;
  });

  // Barra de progresso semanal — conta leads qualificados esta semana
  const inicioSemana = getInicioSemana();
  const progressUserId = filterVendedor || (!isAdmin ? currentUser?.id || '' : '');
  const progressUserName = filterVendedor
    ? data.users.find(u => u.id === filterVendedor)?.name.split(' ')[0] || ''
    : (!isAdmin ? currentUser?.name?.split(' ')[0] || '' : '');
  const qualificadosSemana = data.leads.filter(l => {
    if (!l.qualificado) return false;
    if (progressUserId && l.responsavelId !== progressUserId) return false;
    if (!l.atualizadoEm) return false;
    // Usa atualizadoEm pois é quando o lead foi qualificado
    const partes = l.atualizadoEm.split('T')[0].split('-').map(Number);
    const atualizadoEm = new Date(partes[0], partes[1] - 1, partes[2]);
    return atualizadoEm >= inicioSemana;
  }).length;
  const progressPct = Math.min(100, Math.round((qualificadosSemana / metaQualificadosSemana) * 100));

  const openNew = () => {
    setForm({ ...emptyLead, responsavelId: currentUser?.id || '' });
    setIsEditing(false);
    setFormOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setForm({ ...lead });
    setSelectedLead(lead);
    setIsEditing(true);
    setFormOpen(true);
    setDetailOpen(false);
  };

  // Detecta duplicados: verifica se a empresa já existe em leads ou clientes (correspondência exata)
  function detectarDuplicado(nomeEmpresa: string, ignorarLeadId?: string): { tipo: 'lead' | 'cliente'; empresa: string; responsavel: string } | null {
    if (!nomeEmpresa.trim() || nomeEmpresa.trim().length < 3) return null;
    const q = nomeEmpresa.toLowerCase().trim();

    // Verifica nos leads existentes (nome exato)
    const leadDup = data.leads.find(l => {
      if (ignorarLeadId && l.id === ignorarLeadId) return false;
      return l.empresa?.toLowerCase().trim() === q;
    });
    if (leadDup) {
      const responsavel = data.users.find(u => u.id === leadDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'lead', empresa: leadDup.empresa, responsavel };
    }

    // Verifica nos clientes existentes (nome exato)
    const clienteDup = data.clientes.find(c =>
      c.empresa?.toLowerCase().trim() === q
    );
    if (clienteDup) {
      const responsavel = data.users.find(u => u.id === clienteDup.responsavelId)?.name.split(' ')[0] || 'alguém';
      return { tipo: 'cliente', empresa: clienteDup.empresa, responsavel };
    }

    return null;
  }

  const duplicadoLead = !isEditing
    ? detectarDuplicado(form.empresa)
    : detectarDuplicado(form.empresa, selectedLead?.id);

  const handleSave = () => {
    if (isEditing && selectedLead) {
      const statusMudou = form.status !== selectedLead.status;
      if (statusMudou) {
        // Salva campos não-status primeiro
        const { status: _s, ...restForm } = form;
        updateLead(selectedLead.id, restForm);
        setFormOpen(false);
        // Depois aplica a lógica de mudança de coluna (qualificado, visita, etc.)
        // Usa setTimeout para garantir que o lead foi atualizado antes
        setTimeout(() => handleDropById(selectedLead.id, form.status), 100);
      } else {
        updateLead(selectedLead.id, form);
        setFormOpen(false);
      }
    } else {
      addLead(form);
      setFormOpen(false);
    }
  };

  const handleDragStart = (id: string) => setDragId(id);

  // ── Touch drag-and-drop (mobile/iPad) ─────────────────────────────────────
  const handleTouchStart = (e: React.TouchEvent, id: string) => {
    touchDragId.current = id;
    setTouchDragging(true);

    // Cria fantasma visual
    const target = e.currentTarget as HTMLElement;
    const ghost = target.cloneNode(true) as HTMLElement;
    ghost.style.cssText = `
      position: fixed; z-index: 9999; pointer-events: none;
      opacity: 0.85; width: ${target.offsetWidth}px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.18);
      border-radius: 8px; transform: scale(1.04);
      transition: none;
    `;
    document.body.appendChild(ghost);
    touchGhost.current = ghost;

    const touch = e.touches[0];
    ghost.style.left = `${touch.clientX - target.offsetWidth / 2}px`;
    ghost.style.top = `${touch.clientY - 30}px`;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchDragId.current) return;
    e.preventDefault();
    const touch = e.touches[0];

    // Move fantasma
    if (touchGhost.current) {
      const w = touchGhost.current.offsetWidth;
      touchGhost.current.style.left = `${touch.clientX - w / 2}px`;
      touchGhost.current.style.top = `${touch.clientY - 30}px`;
    }

    // Detecta coluna sob o toque
    const els = document.elementsFromPoint(touch.clientX, touch.clientY);
    let found: LeadStatus | null = null;
    for (const el of els) {
      const colId = (el as HTMLElement).dataset?.colId as LeadStatus | undefined;
      if (colId) { found = colId; break; }
    }
    touchOverCol.current = found;
    setTouchOverColState(found);
  };

  const handleTouchEnd = () => {
    if (touchGhost.current) {
      document.body.removeChild(touchGhost.current);
      touchGhost.current = null;
    }
    if (touchDragId.current && touchOverCol.current) {
      setDragId(touchDragId.current);
      // Chama a lógica existente de drop com um pequeno delay para o dragId ser setado
      const id = touchDragId.current;
      const col = touchOverCol.current;
      touchDragId.current = null;
      touchOverCol.current = null;
      setTouchDragging(false);
      setTouchOverColState(null);
      // Executa o drop como se fosse o handleDrop mas com o id diretamente
      handleDropById(id, col);
    } else {
      touchDragId.current = null;
      touchOverCol.current = null;
      setTouchDragging(false);
      setTouchOverColState(null);
    }
  };

  const handleDropById = (id: string, status: LeadStatus) => {
    const lead = data.leads.find(l => l.id === id);
    if (!lead) return;

    // Arrastar para "Qualificado" (em_contato_comprador): validar campos obrigatórios
    if (status === 'em_contato_comprador') {
      const faltando = camposFaltandoParaQualificar(lead);
      if (faltando.length > 0) {
        setCamposFaltando(faltando);
        setLeadBloqueado(lead);
        setBloqueioQualificadoOpen(true);
        setDragId(null);
        return;
      }
      // Campos OK — move e marca como qualificado (permanente)
      if (lead.status === 'visita_marcada') {
        const visita = (data.visitas || []).find(v => v.leadId === id);
        if (visita) deleteVisita(visita.id);
      }
      updateLead(id, { status: 'em_contato_comprador', qualificado: true });
      setDragId(null);
      return;
    }

    if (status === 'visita_marcada') {
      setPendingDragLead(lead);
      setVisitaForm({
        data: '',
        horario: '',
        endereco: '',
        cidade: lead.cidade || '',
        contatoRecebimento: lead.comprador || '',
      });
      setVisitaModalOpen(true);
      setDragId(null);
    } else {
      // Se saiu de visita_marcada, apaga a visita vinculada ao lead
      if (lead.status === 'visita_marcada') {
        const visita = (data.visitas || []).find(v => v.leadId === id);
        if (visita) deleteVisita(visita.id);
      }
      // Nunca rebaixa qualificado para false
      updateLead(id, { status });
      setDragId(null);
    }
  };

  const handleDrop = (status: LeadStatus) => {
    if (!dragId) return;
    handleDropById(dragId, status);
  };

  const handleVisitaCancel = () => {
    setVisitaModalOpen(false);
    setPendingDragLead(null);
    setVisitaForm({ data: '', horario: '', endereco: '', cidade: '', contatoRecebimento: '' });
  };

  const handleVisitaConfirm = () => {
    if (!pendingDragLead) return;
    if (!visitaForm.data || !visitaForm.horario || !visitaForm.endereco || !visitaForm.cidade || !visitaForm.contatoRecebimento) return;

    const diaSemana = getDiaSemana(visitaForm.data);
    const responsavelId = pendingDragLead.responsavelId || currentUser?.id || '';

    addVisita({
      empresa: pendingDragLead.empresa,
      diaSemana,
      data: visitaForm.data,
      horario: visitaForm.horario,
      endereco: visitaForm.endereco,
      cidade: visitaForm.cidade,
      contatoRecebimento: visitaForm.contatoRecebimento,
      realizada: false,
      responsavelId,
      leadId: pendingDragLead.id,
    });

    updateLead(pendingDragLead.id, { status: 'visita_marcada' });
    setVisitaModalOpen(false);
    setPendingDragLead(null);
    setVisitaForm({ data: '', horario: '', endereco: '', cidade: '', contatoRecebimento: '' });
  };

  const toggleMaterial = (m: Material) => {
    setForm(f => ({
      ...f,
      materiais: f.materiais.includes(m) ? f.materiais.filter(x => x !== m) : [...f.materiais, m],
    }));
  };

  const statusColor: Record<LeadStatus, string> = {
    novo_lead: 'bg-muted text-muted-foreground',
    ligar_novamente: 'bg-primary/10 text-primary',
    em_contato_comprador: 'bg-primary/15 text-primary',
    cotacao_enviada: 'bg-chart-2/20 text-chart-2',
    enviar_email: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
    visita_marcada: 'bg-accent text-accent-foreground',
    cliente_ativo: 'bg-chart-3/30 text-chart-3',
    cliente_inativo: 'bg-chart-4/20 text-chart-4',
    perdido: 'bg-destructive/20 text-destructive',
  };

  // Verifica automaticamente clientes ativos sem venda há +40 dias e move para inativo
  useEffect(() => {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);

    data.leads.forEach(lead => {
      if (lead.status !== 'cliente_ativo') return;

      // Busca última venda da empresa (pelo nome do cliente no lead)
      const vendasDaEmpresa = data.vendas.filter(v =>
        v.clienteNome?.toLowerCase() === lead.empresa?.toLowerCase()
      );

      let ultimaVendaDate: Date | null = null;
      if (vendasDaEmpresa.length > 0) {
        const datas = vendasDaEmpresa.map(v => new Date(v.dataEmissao));
        ultimaVendaDate = new Date(Math.max(...datas.map(d => d.getTime())));
      }

      const diasSemVenda = ultimaVendaDate
        ? Math.floor((hoje.getTime() - ultimaVendaDate.getTime()) / (1000 * 60 * 60 * 24))
        : Infinity;

      if (diasSemVenda > DIAS_INATIVIDADE) {
        updateLead(lead.id, { status: 'cliente_inativo' });
      }
    });
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground">Leads</h1>
            <p className="text-muted-foreground text-xs mt-0.5">{myLeads.length} leads no pipeline</p>
          </div>
          <Button size="sm" onClick={openNew}>
            <Plus className="w-4 h-4 mr-1.5" /> Novo Lead
          </Button>
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Pesquisa por empresa */}
          <div className="relative flex-1 min-w-40 max-w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Pesquisar empresa..."
              value={searchEmpresa}
              onChange={e => setSearchEmpresa(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
            {searchEmpresa && (
              <button
                onClick={() => setSearchEmpresa('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Filtro por material */}
          <Select value={filterMaterial || 'all'} onValueChange={v => setFilterMaterial(v === 'all' ? '' : v)}>
            <SelectTrigger className="h-8 w-44 text-xs">
              <Filter className="w-3 h-3 mr-1 shrink-0" />
              <SelectValue placeholder="Todos os materiais" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os materiais</SelectItem>
              {MATERIAIS.map(m => (
                <SelectItem key={m} value={m}>{m}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Filtro por vendedor (só gestor) */}
          {isAdmin && (
            <Select value={filterVendedor || 'all'} onValueChange={v => setFilterVendedor(v === 'all' ? '' : v)}>
              <SelectTrigger className="h-8 w-48 text-xs">
                <User className="w-3 h-3 mr-1 shrink-0" />
                <SelectValue placeholder="Todos os vendedores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os vendedores</SelectItem>
                {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor').map(u => (
                  <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {/* Botão limpar filtros */}
          {(searchEmpresa || filterMaterial || filterVendedor) && (
            <button
              onClick={() => { setSearchEmpresa(''); setFilterMaterial(''); setFilterVendedor(''); }}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg border border-border hover:bg-muted"
            >
              <X className="w-3 h-3" /> Limpar filtros
            </button>
          )}
        </div>

        {/* Barra de progresso semanal — qualificados */}
        <div className="bg-muted/40 rounded-lg px-4 py-3">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <ShieldCheck className="w-3.5 h-3.5 text-indigo-500" />
              <span>
                Meta semanal de qualificados
                {progressUserName ? ` — ${progressUserName}` : (isAdmin && !filterVendedor ? ' — Escritório' : '')}
              </span>
              {isAdmin && (
                <button
                  onClick={() => { setNovaMetaSemanal(metaQualificadosSemana); setEditMetaSemanalOpen(true); }}
                  className="ml-1 p-0.5 rounded hover:bg-muted transition-colors text-muted-foreground hover:text-foreground"
                  title="Editar meta semanal"
                >
                  <Settings2 className="w-3 h-3" />
                </button>
              )}
            </div>
            <span className={cn(
              "text-xs font-semibold",
              progressPct >= 100 ? "text-chart-3" : progressPct >= 60 ? "text-primary" : "text-muted-foreground"
            )}>
              {qualificadosSemana} / {metaQualificadosSemana}
              {progressPct >= 100 && " ✓"}
            </span>
          </div>
          <Progress value={progressPct} className="h-2" />
          <p className="text-xs text-muted-foreground mt-1.5">
            {progressPct >= 100
              ? "Meta semanal de qualificados atingida! Parabéns!"
              : `Faltam ${metaQualificadosSemana - qualificadosSemana} qualificado${metaQualificadosSemana - qualificadosSemana !== 1 ? 's' : ''} para bater a meta desta semana`}
          </p>
        </div>
      </div>

      {/* Kanban */}
      <div className="flex-1 overflow-x-auto overflow-y-auto">
        <div className="flex gap-3 p-4" style={{ minWidth: `${COLUMNS.length * 224}px`, minHeight: '100%' }}>
          {COLUMNS.map(col => {
            const colLeads = myLeads.filter(l => l.status === col.id);
            const totalKgColuna = colLeads.reduce((s, l) => s + (l.volumeEstimado || 0), 0);
            const totalToneladas = (totalKgColuna / 1000).toFixed(1);
            return (
              <div
                key={col.id}
                data-col-id={col.id}
                className={cn(
                  "flex flex-col w-52 shrink-0 transition-all duration-150",
                  touchDragging && touchOverColState === col.id ? "ring-2 ring-primary ring-offset-1 rounded-lg" : ""
                )}
                onDragOver={e => e.preventDefault()}
                onDrop={() => handleDrop(col.id)}
              >
                {/* Column header */}
                <div className={cn("px-3 py-2 rounded-t-lg", col.color)}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-xs font-semibold text-foreground truncate">{col.label}</p>
                      {totalKgColuna > 0 && (
                        <span className="text-xs text-primary font-bold shrink-0">{totalToneladas}t</span>
                      )}
                    </div>
                    <span className="text-xs bg-background/60 rounded-full px-1.5 py-0.5 font-bold shrink-0 ml-1">{colLeads.length}</span>
                  </div>
                </div>

                {/* Cards */}
                <div
                  data-col-id={col.id}
                  className={cn("flex-1 rounded-b-lg p-2 space-y-2 min-h-24", col.bodyColor)}
                >
                  {colLeads.map(lead => {
                    const followUpAtrasado = lead.dataRetorno
                      ? new Date(lead.dataRetorno + 'T00:00:00') < new Date(new Date().toDateString())
                      : false;
                    const temperatura = getTemperaturaLead(lead.atualizadoEm);
                    const tempConfig = TEMPERATURA_CONFIG[temperatura];
                    return (
                    <div
                      key={lead.id}
                      draggable
                      onDragStart={() => handleDragStart(lead.id)}
                      onTouchStart={e => handleTouchStart(e, lead.id)}
                      onTouchMove={handleTouchMove}
                      onTouchEnd={handleTouchEnd}
                      className={cn(
                        "rounded-lg p-3 cursor-pointer hover:shadow-md transition-all border select-none",
                        col.id === 'enviar_email' && lead.emailEnviado
                          ? "bg-emerald-50 dark:bg-emerald-950 border-emerald-300 dark:border-emerald-700"
                          : followUpAtrasado
                          ? "bg-card border-amber-400 dark:border-amber-500"
                          : "bg-card border-border",
                        touchDragging && touchDragId.current === lead.id ? "opacity-40" : ""
                      )}
                      onClick={() => { if (!touchDragging) { setSelectedLead(lead); setDetailOpen(true); } }}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <p className="text-xs font-semibold text-foreground truncate">{lead.empresa}</p>
                        {followUpAtrasado && (
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <User className="w-3 h-3" />{lead.comprador}
                      </p>
                      <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" />{lead.cidade}/{lead.estado}
                      </p>
                      {lead.materiais.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                          {lead.materiais.slice(0, 2).map(m => (
                            <span key={m} className="text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded">{m}</span>
                          ))}
                          {lead.materiais.length > 2 && (
                            <span className="text-xs text-muted-foreground">+{lead.materiais.length - 2}</span>
                          )}
                        </div>
                      )}
                      {lead.qualificado && col.id !== 'em_contato_comprador' && (
                        <div className="mt-1.5">
                          <span className="inline-flex items-center gap-1 text-xs px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 font-medium">
                            <ShieldCheck className="w-3 h-3" /> Qualificado
                          </span>
                        </div>
                      )}
                      <div className="flex items-center justify-between mt-2">
                        <p className="text-xs text-muted-foreground">{lead.atualizadoEm}</p>
                        <div className="flex items-center gap-1.5">
                          {lead.volumeEstimado > 0 && (
                            <span className="text-xs text-primary font-medium">{(lead.volumeEstimado / 1000).toFixed(1)}t</span>
                          )}
                          <span className={cn(
                            "flex items-center gap-1 text-xs font-medium px-1.5 py-0.5 rounded",
                            tempConfig.bgColor,
                            tempConfig.textColor
                          )}>
                            {tempConfig.icon}
                            {tempConfig.label}
                          </span>
                        </div>
                      </div>
                      {col.id === 'ligar_novamente' && lead.dataRetorno && (
                        <div className="mt-2 flex items-center gap-1.5 px-2 py-1 rounded border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-medium">
                          <Phone className="w-3 h-3 shrink-0" />
                          Ligar {lead.dataRetorno.split('-').slice(1).reverse().join('/')}
                        </div>
                      )}
                      {col.id === 'enviar_email' && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            updateLead(lead.id, { emailEnviado: !lead.emailEnviado });
                          }}
                          className={cn(
                            "mt-2 w-full flex items-center gap-1.5 px-2 py-1 rounded text-xs font-medium border transition-all",
                            lead.emailEnviado
                              ? "bg-emerald-100 dark:bg-emerald-900 border-emerald-400 dark:border-emerald-600 text-emerald-700 dark:text-emerald-300"
                              : "bg-muted border-border text-muted-foreground hover:border-emerald-400 hover:text-emerald-700"
                          )}
                        >
                          <div className={cn(
                            "w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0",
                            lead.emailEnviado
                              ? "bg-emerald-500 border-emerald-500"
                              : "border-muted-foreground bg-background"
                          )}>
                            {lead.emailEnviado && (
                              <svg viewBox="0 0 10 8" className="w-2.5 h-2.5 text-white fill-current">
                                <path d="M1 4l2.5 2.5L9 1" stroke="white" strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                              </svg>
                            )}
                          </div>
                          <Mail className="w-3 h-3 shrink-0" />
                          Email enviado
                        </button>
                      )}
                    </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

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
                  <div><p className="text-xs text-muted-foreground">Comprador</p><p className="font-medium">{selectedLead.comprador}</p></div>
                  <div><p className="text-xs text-muted-foreground">Cidade/Estado</p><p className="font-medium">{selectedLead.cidade}/{selectedLead.estado}</p></div>
                  <div><p className="text-xs text-muted-foreground">Telefone</p><p className="font-medium">{selectedLead.telefone || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium truncate">{selectedLead.email || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Pagamento</p><p className="font-medium">{selectedLead.condicaoPagamento}</p></div>
                  <div><p className="text-xs text-muted-foreground">Volume Est.</p><p className="font-medium">{selectedLead.volumeEstimado.toLocaleString()} kg/mês</p></div>
                  <div><p className="text-xs text-muted-foreground">Análise Crédito</p><p className="font-medium capitalize">{selectedLead.analiseCredito.replace(/_/g, ' ')}</p></div>
                  <div><p className="text-xs text-muted-foreground">Tipo</p><p className="font-medium">{selectedLead.clienteNovo ? 'Novo' : 'Base'}</p></div>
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

      {/* Modal de Registrar Visita */}
      <Dialog open={visitaModalOpen} onOpenChange={() => {}}>
        <DialogContent className="max-w-md" onPointerDownOutside={e => e.preventDefault()}>
          <DialogHeader>
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <CalendarCheck className="w-5 h-5 text-primary" />
                <DialogTitle>Registrar Visita</DialogTitle>
              </div>
              <button
                onClick={handleVisitaCancel}
                className="rounded-sm opacity-70 hover:opacity-100 transition-opacity p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </DialogHeader>

          <div className="space-y-1 mb-1 p-3 bg-muted/50 rounded-lg">
            <p className="text-xs text-muted-foreground">Empresa</p>
            <p className="text-sm font-semibold text-foreground">{pendingDragLead?.empresa}</p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2 grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Vendedor responsável</Label>
                <Input
                  value={data.users.find(u => u.id === (pendingDragLead?.responsavelId || currentUser?.id))?.name || ''}
                  disabled
                  className="bg-muted text-muted-foreground text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Horário da visita *</Label>
                <Input
                  type="time"
                  value={visitaForm.horario}
                  onChange={e => setVisitaForm(f => ({ ...f, horario: e.target.value }))}
                />
              </div>
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs">Data da visita *</Label>
              <Input
                type="date"
                value={visitaForm.data}
                onChange={e => setVisitaForm(f => ({ ...f, data: e.target.value }))}
              />
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs">Endereço completo *</Label>
              <Input
                placeholder="Rua, número, complemento..."
                value={visitaForm.endereco}
                onChange={e => setVisitaForm(f => ({ ...f, endereco: e.target.value }))}
              />
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs">Cidade *</Label>
              <Input
                placeholder="Cidade"
                value={visitaForm.cidade}
                onChange={e => setVisitaForm(f => ({ ...f, cidade: e.target.value }))}
              />
            </div>

            <div className="col-span-2 space-y-1.5">
              <Label className="text-xs">Quem vai receber o vendedor? *</Label>
              <Input
                placeholder="Nome do contato"
                value={visitaForm.contatoRecebimento}
                onChange={e => setVisitaForm(f => ({ ...f, contatoRecebimento: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 mt-2">
            <Button variant="outline" onClick={handleVisitaCancel}>Cancelar</Button>
            <Button
              onClick={handleVisitaConfirm}
              disabled={!visitaForm.data || !visitaForm.horario || !visitaForm.endereco || !visitaForm.cidade || !visitaForm.contatoRecebimento}
            >
              <CalendarCheck className="w-4 h-4 mr-1.5" />
              Confirmar Visita
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de bloqueio — campos faltando para qualificar */}
      <Dialog open={bloqueioQualificadoOpen} onOpenChange={setBloqueioQualificadoOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              Não é possível qualificar
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              O lead <strong className="text-foreground">{leadBloqueado?.empresa}</strong> precisa das seguintes informações antes de ser qualificado:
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
            <Button variant="outline" onClick={() => setBloqueioQualificadoOpen(false)}>Fechar</Button>
            <Button onClick={() => {
              setBloqueioQualificadoOpen(false);
              if (leadBloqueado) openEdit(leadBloqueado);
            }}>
              <Edit className="w-4 h-4 mr-1.5" /> Editar Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal — Editar meta semanal de qualificados (apenas gestor) */}
      <Dialog open={editMetaSemanalOpen} onOpenChange={setEditMetaSemanalOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-indigo-500" />
              Meta Semanal de Qualificados
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <p className="text-sm text-muted-foreground">
              Defina quantos leads qualificados o escritório precisa atingir por semana.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="meta-semanal">Número de qualificados por semana</Label>
              <Input
                id="meta-semanal"
                type="number"
                min={1}
                max={999}
                value={novaMetaSemanal}
                onChange={e => setNovaMetaSemanal(Math.max(1, Number(e.target.value)))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditMetaSemanalOpen(false)}>Cancelar</Button>
            <Button onClick={() => {
              updateMetaQualificadosSemana(novaMetaSemanal);
              setEditMetaSemanalOpen(false);
            }}>
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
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
                  className={duplicadoLead ? 'border-amber-400 focus-visible:ring-amber-400' : ''}
                />
                {duplicadoLead && (
                  <div className="flex items-start gap-2 mt-1.5 px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 rounded-lg">
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      Empresa já cadastrada como <span className="font-semibold">{duplicadoLead.tipo === 'lead' ? 'lead' : 'cliente'}</span> pelo <span className="font-semibold">{duplicadoLead.responsavel}</span>: &ldquo;{duplicadoLead.empresa}&rdquo;
                    </p>
                  </div>
                )}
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
                      {data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor').map(u => (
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
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={handleSave}>
              {isEditing ? 'Salvar Alterações' : 'Criar Lead'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
