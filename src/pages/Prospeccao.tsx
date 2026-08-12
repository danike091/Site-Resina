// Quadro de Prospecção — 4 divisões: Soltas / Sem Cadastro / Inativas / Ativas
import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { EmpresaProspecacao, ProspecacaoStatus, LeadStatus } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import {
  Plus, FileText, Phone, PhoneOff, Building2, Globe, Trash2, Edit,
  PhoneCall, Target, Search, X, ExternalLink, AlertTriangle,
  Inbox, UserMinus, UserCheck, ClipboardPaste, Users, ArrowRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { jsPDF } from 'jspdf';

interface DbEmpresa {
  id: string;
  usuario_id: string;
  nome_empresa: string;
  cnpj: string | null;
  site: string | null;
  telefone: string | null;
  ligou: boolean;
  nao_atendeu: boolean;
  tentativas: number;
  status: ProspecacaoStatus | null;
  criado_em: string;
}

function dbToApp(row: DbEmpresa): EmpresaProspecacao {
  return {
    id: row.id,
    usuarioId: row.usuario_id,
    nomeEmpresa: row.nome_empresa,
    cnpj: row.cnpj || '',
    site: row.site || '',
    telefone: row.telefone || '',
    ligou: Boolean(row.ligou),
    naoAtendeu: Boolean(row.nao_atendeu),
    tentativas: Number(row.tentativas) || 0,
    status: (row.status as ProspecacaoStatus) || 'solta',
    criadoEm: row.criado_em ? row.criado_em.split('T')[0] : '',
  };
}

const emptyForm = { nomeEmpresa: '', cnpj: '', site: '', telefone: '' };

// ── Anti-dumping: resultado da checagem de empresa já registrada ──
interface MatchInfo {
  origem: 'prospeccao' | 'lead' | 'cliente';
  nomeEmpresa: string;
  responsavelId: string;
  data: string;
  situacao: string;
  campo: string; // 'nome' | 'CNPJ' | 'site'
}

const labelStatusProspecacao = (s: string | null): string => {
  const mapa: Record<string, string> = {
    solta: 'Empresas Soltas',
    sem_cadastro: 'Sem Cadastro',
    inativa: 'Inativas',
    ativa: 'Ativas',
  };
  return mapa[s || 'solta'] || 'Empresas Soltas';
};

const labelStatusLead = (s: LeadStatus): string => {
  const mapa: Record<LeadStatus, string> = {
    novo_lead: 'Novo Lead',
    identificacao: 'Identificação',
    qualificado: 'Qualificado',
    negociacao: 'Negociação',
    negociacao_perdida: 'Negociação Perdida',
  };
  return mapa[s] || s;
};

const labelStatusCliente = (s: string): string => {
  const mapa: Record<string, string> = {
    ativo: 'Cliente ativo',
    inativo: 'Cliente inativo',
    em_risco: 'Cliente em risco',
  };
  return mapa[s] || s;
};

const labelOrigem = (o: MatchInfo['origem']): string => {
  const mapa: Record<MatchInfo['origem'], string> = {
    prospeccao: 'Prospecção',
    lead: 'Leads',
    cliente: 'Clientes',
  };
  return mapa[o];
};

const formatarDataIso = (iso: string): string => {
  if (!iso) return '—';
  try {
    const apenasData = iso.split('T')[0];
    const [y, m, d] = apenasData.split('-').map(Number);
    if (y && m && d) {
      return new Date(y, m - 1, d).toLocaleDateString('pt-BR');
    }
    return new Date(iso).toLocaleDateString('pt-BR');
  } catch {
    return iso;
  }
};

type Divisao = {
  id: ProspecacaoStatus;
  label: string;
  desc: string;
  headerColor: string;
  bodyColor: string;
  icon: typeof Inbox;
  accent: string;
};

const DIVISOES: Divisao[] = [
  {
    id: 'sem_cadastro',
    label: 'Sem Cadastro',
    desc: 'Consultadas e sem cadastro',
    headerColor: 'bg-blue-200 dark:bg-blue-900',
    bodyColor: 'bg-blue-50 dark:bg-blue-950',
    icon: Inbox,
    accent: 'text-blue-600 dark:text-blue-300',
  },
  {
    id: 'inativa',
    label: 'Inativas',
    desc: 'Consultadas e inativas',
    headerColor: 'bg-amber-200 dark:bg-amber-900',
    bodyColor: 'bg-amber-50 dark:bg-amber-950',
    icon: UserMinus,
    accent: 'text-amber-600 dark:text-amber-300',
  },
  {
    id: 'ativa',
    label: 'Ativas',
    desc: 'Consultadas e ativas (global)',
    headerColor: 'bg-emerald-200 dark:bg-emerald-900',
    bodyColor: 'bg-emerald-50 dark:bg-emerald-950',
    icon: UserCheck,
    accent: 'text-emerald-600 dark:text-emerald-300',
  },
];

export default function Prospeccao() {
  const { currentUser, data } = useApp();
  const navigate = useNavigate();
  const [empresas, setEmpresas] = useState<EmpresaProspecacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [duplicidade, setDuplicidade] = useState<MatchInfo[] | null>(null);
  const [checando, setChecando] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const [importProcessing, setImportProcessing] = useState(false);
  const [excluirOpen, setExcluirOpen] = useState(false);
  const [excluirAlvo, setExcluirAlvo] = useState<EmpresaProspecacao | null>(null);

  const nomeVendedor = (id: string) => data.users.find(u => u.id === id)?.name || 'Outro vendedor';

  const carregar = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      // Minhas empresas (qualquer status) + todas as ATIVAS globais (de outros vendedores)
      const [mineRes, ativasRes] = await Promise.all([
        supabase
          .from('prospeccao_empresas')
          .select('*')
          .eq('usuario_id', currentUser.id)
          .order('criado_em', { ascending: false }),
        supabase
          .from('prospeccao_empresas')
          .select('*')
          .eq('status', 'ativa')
          .order('criado_em', { ascending: false }),
      ]);
      if (mineRes.error) {
        toast.error('Erro ao carregar empresas: ' + mineRes.error.message);
        return;
      }
      if (ativasRes.error) {
        toast.error('Erro ao carregar ativas: ' + ativasRes.error.message);
        return;
      }
      // Merge deduplicando por id (minhas empresas têm prioridade)
      const map = new Map<string, DbEmpresa>();
      (ativasRes.data || []).forEach(r => map.set(r.id, r as DbEmpresa));
      (mineRes.data || []).forEach(r => map.set(r.id, r as DbEmpresa));
      setEmpresas(Array.from(map.values()).map(r => dbToApp(r)));
    } catch (err) {
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Checagem anti-dumping automática enquanto digita (com debounce) ──
  useEffect(() => {
    if (!formOpen) return;
    const temAlgo = form.nomeEmpresa.trim() || soDigitos(form.cnpj) || limparSite(form.site);
    if (!temAlgo) { setDuplicidade(null); setChecando(false); return; }

    setDuplicidade(null);
    setChecando(true);
    let cancelado = false;
    const timer = setTimeout(async () => {
      const res = await checarDuplicidade();
      if (!cancelado) {
        setDuplicidade(res);
        setChecando(false);
      }
    }, 500);
    return () => { cancelado = true; clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.nomeEmpresa, form.cnpj, form.site, formOpen]);

  const filtradas = empresas.filter(e =>
    !search.trim() ||
    e.nomeEmpresa.toLowerCase().includes(search.toLowerCase()) ||
    e.cnpj.includes(search) ||
    e.telefone.includes(search)
  );

  const porStatus = (status: ProspecacaoStatus) =>
    filtradas.filter(e => (e.status || 'solta') === status);

  const soltas = porStatus('solta');
  const totalConsultadas =
    porStatus('sem_cadastro').length + porStatus('inativa').length + porStatus('ativa').length;
  const totalAtivas = porStatus('ativa').length;

  const abrirNovo = () => {
    setForm(emptyForm);
    setIsEditing(false);
    setEditId(null);
    setDuplicidade(null);
    setFormOpen(true);
  };

  const abrirEditar = (e: EmpresaProspecacao) => {
    setForm({ nomeEmpresa: e.nomeEmpresa, cnpj: e.cnpj, site: e.site, telefone: e.telefone });
    setIsEditing(true);
    setEditId(e.id);
    setDuplicidade(null);
    setFormOpen(true);
  };

  // ── Normalização para comparar nomes/sites (ignora acento, maiúscula, espaços) ──
  const normalizar = (s: string) =>
    s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

  const soDigitos = (s: string) => s.replace(/[^0-9A-Za-z]/g, '');

  const limparSite = (s: string) =>
    normalizar(s).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');

  async function checarDuplicidade(): Promise<MatchInfo[] | null> {
    if (!currentUser) return null;
    const nome = form.nomeEmpresa.trim();
    const cnpj = soDigitos(form.cnpj);
    const site = limparSite(form.site);
    if (!nome && !cnpj && !site) return null;

    const matches: MatchInfo[] = [];
    const nomeNorm = normalizar(nome);
    const cnpjNorm = cnpj;
    const siteNorm = site;

    // 1) Prospecção (banco) — por nome, CNPJ ou site
    const orCond: string[] = [];
    if (nome) orCond.push(`nome_empresa.ilike.%${nome.replace(/%/g, '\\%')}%`);
    if (cnpj) orCond.push(`cnpj.ilike.%${cnpj}%`);
    if (site) orCond.push(`site.ilike.%${site.replace(/%/g, '\\%')}%`);

    const { data: prosRows, error } = await supabase
      .from('prospeccao_empresas')
      .select('id, nome_empresa, cnpj, site, usuario_id, status, criado_em')
      .or(orCond.join(','));

    if (!error) {
      for (const r of (prosRows || []).filter((r: { id: string }) => r.id !== editId) as Array<{ id: string; nome_empresa: string; cnpj: string | null; site: string | null; usuario_id: string; status: string | null; criado_em: string | null }>) {
        let campo = '';
        if (nomeNorm && nomeNorm.length >= 3 && normalizar(r.nome_empresa) === nomeNorm) campo = 'nome';
        else if (cnpjNorm && soDigitos(r.cnpj || '') === cnpjNorm) campo = 'CNPJ';
        else if (siteNorm && limparSite(r.site || '') === siteNorm) campo = 'site';
        if (!campo) continue;
        matches.push({
          origem: 'prospeccao',
          nomeEmpresa: r.nome_empresa,
          responsavelId: r.usuario_id,
          data: r.criado_em ? new Date(r.criado_em).toLocaleDateString('pt-BR') : '—',
          situacao: labelStatusProspecacao(r.status),
          campo,
        });
      }
    } else {
      console.error('Erro ao checar duplicidade (prospecção):', error);
    }

    // 2) Leads (cliente) — por nome normalizado
    if (nomeNorm && nomeNorm.length >= 3) {
      for (const l of data.leads) {
        if (normalizar(l.empresa) === nomeNorm) {
          matches.push({
            origem: 'lead',
            nomeEmpresa: l.empresa,
            responsavelId: l.responsavelId,
            data: formatarDataIso(l.criadoEm),
            situacao: labelStatusLead(l.status),
            campo: 'nome',
          });
        }
      }
    }

    // 3) Clientes (cliente) — por nome normalizado
    if (nomeNorm && nomeNorm.length >= 3) {
      for (const c of data.clientes) {
        if (normalizar(c.empresa) === nomeNorm) {
          matches.push({
            origem: 'cliente',
            nomeEmpresa: c.empresa,
            responsavelId: c.responsavelId,
            data: formatarDataIso(c.criadoEm),
            situacao: labelStatusCliente(c.status),
            campo: 'nome',
          });
        }
      }
    }

    return matches.length > 0 ? matches : null;
  }

  const salvar = async () => {
    if (!currentUser) return;
    if (!form.nomeEmpresa.trim()) {
      toast.error('Informe o nome da empresa.');
      return;
    }

    const matches = await checarDuplicidade();
    if (matches) {
      setDuplicidade(matches);
      toast.error('Empresa já registrada — bloqueada pelo anti-dumping', {
        description: matches
          .map(m => `${labelOrigem(m.origem)}: "${m.nomeEmpresa}" — ${m.situacao} (por ${nomeVendedor(m.responsavelId)} em ${m.data})`)
          .join('\n'),
      });
      return;
    }

    try {
      if (isEditing && editId) {
        const { error } = await supabase
          .from('prospeccao_empresas')
          .update({
            nome_empresa: form.nomeEmpresa.trim(),
            cnpj: form.cnpj.trim() || null,
            site: form.site.trim() || null,
            telefone: form.telefone.trim() || null,
          })
          .eq('id', editId);
        if (error) throw error;
        setEmpresas(prev => prev.map(e => e.id === editId ? {
          ...e, nomeEmpresa: form.nomeEmpresa.trim(),
          cnpj: form.cnpj.trim(), site: form.site.trim(), telefone: form.telefone.trim(),
        } : e));
        toast.success('Empresa atualizada!');
      } else {
        const { data, error } = await supabase
          .from('prospeccao_empresas')
          .insert({
            usuario_id: currentUser.id,
            nome_empresa: form.nomeEmpresa.trim(),
            cnpj: form.cnpj.trim() || null,
            site: form.site.trim() || null,
            telefone: form.telefone.trim() || null,
            status: 'solta',
          })
          .select()
          .single();
        if (error) throw error;
        setEmpresas(prev => [dbToApp(data as DbEmpresa), ...prev]);
        toast.success('Empresa adicionada às "Empresas Soltas"!');
      }
      setFormOpen(false);
      setDuplicidade(null);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar';
      toast.error('Erro ao salvar: ' + msg);
    }
  };

  const excluir = async (e: EmpresaProspecacao) => {
    try {
      const { error } = await supabase.from('prospeccao_empresas').delete().eq('id', e.id);
      if (error) throw error;
      setEmpresas(prev => prev.filter(x => x.id !== e.id));
      toast.success('Empresa removida.');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao excluir';
      toast.error('Erro ao excluir: ' + msg);
    }
  };

  const pedirExclusao = (e: EmpresaProspecacao) => {
    setExcluirAlvo(e);
    setExcluirOpen(true);
  };

  const confirmarExclusao = async () => {
    if (!excluirAlvo) return;
    await excluir(excluirAlvo);
    setExcluirOpen(false);
    setExcluirAlvo(null);
  };

  const registrarLigacao = (e: EmpresaProspecacao) => {
    navigate('/leads', {
      state: {
        prospeccao: {
          id: e.id,
          nomeEmpresa: e.nomeEmpresa,
          cnpj: e.cnpj,
          site: e.site,
          telefone: e.telefone,
          removerDefinitivo: false,
        },
      },
    });
  };

  // ── Progredir: leva a empresa para a categoria Leads e a remove do quadro de prospecção ──
  const progredir = (e: EmpresaProspecacao) => {
    navigate('/leads', {
      state: {
        prospeccao: {
          id: e.id,
          nomeEmpresa: e.nomeEmpresa,
          cnpj: e.cnpj,
          site: e.site,
          telefone: e.telefone,
          removerDefinitivo: true,
        },
      },
    });
  };

  const marcarNaoAtendeu = async (e: EmpresaProspecacao) => {
    const novasTentativas = e.tentativas + 1;
    setEmpresas(prev => prev.map(x => x.id === e.id
      ? { ...x, naoAtendeu: true, tentativas: novasTentativas, ligou: false }
      : x
    ));
    try {
      const { error } = await supabase
        .from('prospeccao_empresas')
        .update({ nao_atendeu: true, tentativas: novasTentativas, ligou: false })
        .eq('id', e.id);
      if (error) throw error;
      toast(`Não atendeu — tentativa ${novasTentativas} registrada.`, {
        description: 'A empresa continua no quadro para você tentar de novo depois.',
      });
    } catch (err: unknown) {
      setEmpresas(prev => prev.map(x => x.id === e.id
        ? { ...x, naoAtendeu: e.naoAtendeu, tentativas: e.tentativas, ligou: e.ligou }
        : x
      ));
      const msg = err instanceof Error ? err.message : 'Erro ao atualizar';
      toast.error('Erro ao registrar: ' + msg);
    }
  };

  // ── Importar Resultado ──
  // Reconhece o status em um texto (ordem importa: sem_cadastro e inativa antes de ativa)
  const detectarStatus = (s: string): ProspecacaoStatus | null => {
    if (/sem\s*cadastro/i.test(s)) return 'sem_cadastro';
    if (/inativa|inativo/i.test(s)) return 'inativa';
    if (/ativa|ativo/i.test(s)) return 'ativa';
    return null;
  };

  interface LinhaImportada {
    raw: string;
    nome: string;
    status: ProspecacaoStatus | null;
  }

  const parseImport = (text: string): LinhaImportada[] =>
    text.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(line => {
      // Tenta separador: " - ", " – ", " — ", ":"
      const m = line.match(/^(.*?)\s*[-–—:]\s*([^-–—]+)$/);
      if (m) {
        const s = detectarStatus(m[2]);
        if (s && m[1].trim()) return { raw: line, nome: m[1].trim(), status: s };
      }
      // Sem separador: detecta status em qualquer lugar e remove
      const s = detectarStatus(line);
      if (s) {
        const nome = line
          .replace(/sem\s*cadastro/i, '')
          .replace(/inativa|inativo/i, '')
          .replace(/\bativa\b|\bativo\b/i, '')
          .replace(/[-–—:]/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        if (nome) return { raw: line, nome, status: s };
      }
      return { raw: line, nome: line, status: null };
    });

  const parsedImport = parseImport(importText);
  const importValidos = parsedImport.filter(p => p.nome && p.status);
  const importInvalidos = parsedImport.filter(p => !p.status);
  const importResumo = {
    ativa: importValidos.filter(p => p.status === 'ativa').length,
    inativa: importValidos.filter(p => p.status === 'inativa').length,
    sem_cadastro: importValidos.filter(p => p.status === 'sem_cadastro').length,
  };

  const abrirImport = () => {
    setImportText('');
    setImportOpen(true);
  };

  const confirmarImportacao = async () => {
    if (!currentUser) return;
    const validos = importValidos;
    if (validos.length === 0) {
      toast.error('Nenhuma linha válida.', {
        description: 'Use o formato: Empresa - Ativa / Inativa / Sem Cadastro',
      });
      return;
    }
    setImportProcessing(true);
    let criadas = 0, atualizadas = 0, ignoradas = 0;
    try {
      for (const p of validos) {
        const nomeNorm = normalizar(p.nome);
        // Procura entre as MINHAS empresas pelo nome normalizado
        const minha = empresas.find(
          e => e.usuarioId === currentUser.id && normalizar(e.nomeEmpresa) === nomeNorm
        );
        if (minha) {
          if ((minha.status || 'solta') === p.status) { ignoradas++; continue; }
          const { error } = await supabase
            .from('prospeccao_empresas')
            .update({ status: p.status, ligou: true, nao_atendeu: false })
            .eq('id', minha.id);
          if (error) throw error;
          atualizadas++;
        } else {
          if (p.status === 'ativa') {
            // Ativa é global: se já existe como ativa (de outro vendedor), não duplica
            const { data: existAtiva } = await supabase
              .from('prospeccao_empresas')
              .select('id, nome_empresa')
              .eq('status', 'ativa')
              .ilike('nome_empresa', `%${p.nome.replace(/%/g, '\\%')}%`);
            const jaExiste = (existAtiva || []).some(r => normalizar(r.nome_empresa) === nomeNorm);
            if (jaExiste) { ignoradas++; continue; }
          }
          const { error } = await supabase
            .from('prospeccao_empresas')
            .insert({
              usuario_id: currentUser.id,
              nome_empresa: p.nome,
              status: p.status,
              ligou: true,
              nao_atendeu: false,
            });
          if (error) throw error;
          criadas++;
        }
      }
      toast.success('Importação concluída!', {
        description: `${criadas} adicionada(s) · ${atualizadas} atualizada(s) · ${ignoradas} sem alteração.`,
      });
      setImportOpen(false);
      setImportText('');
      await carregar();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao importar';
      toast.error('Erro ao importar: ' + msg);
    } finally {
      setImportProcessing(false);
    }
  };

  const normalizarSite = (site: string) => {
    if (!site.trim()) return '';
    return site.startsWith('http://') || site.startsWith('https://')
      ? site.trim()
      : `https://${site.trim()}`;
  };

  const exportarPDF = () => {
    const soltasExport = empresas.filter(e => (e.status || 'solta') === 'solta');
    if (soltasExport.length === 0) {
      toast.error('Não há empresas soltas para exportar.', {
        description: 'O PDF exporta apenas as empresas ainda não consultadas (Empresas Soltas).',
      });
      return;
    }
    try {
      const doc = new jsPDF();
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 14;
      let y = 20;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('Empresas Soltas para Prospecção', margin, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(110);
      doc.text(
        `Responsável: ${currentUser?.name || '—'}  |  Total: ${soltasExport.length} empresa(s)  |  Gerado em: ${new Date().toLocaleDateString('pt-BR')}`,
        margin, y
      );
      y += 4;
      doc.setDrawColor(210);
      doc.line(margin, y, pageW - margin, y);
      y += 8;
      doc.setTextColor(0);

      if (y > pageH - 30) { doc.addPage(); y = 20; }
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(60);
      doc.text(`Empresas Soltas (${soltasExport.length})`, margin, y);
      doc.setTextColor(0);
      y += 6;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);

      soltasExport.forEach((e, i) => {
        if (y > pageH - 40) { doc.addPage(); y = 20; }
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text(`${i + 1}. ${e.nomeEmpresa}`, margin, y);
        y += 5;
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const linhas: { label: string; valor: string }[] = [
          { label: 'CNPJ', valor: e.cnpj || '—' },
          { label: 'Telefone', valor: e.telefone || '—' },
          { label: 'Site', valor: e.site || '—' },
        ];
        linhas.forEach(l => {
          if (y > pageH - 20) { doc.addPage(); y = 20; }
          doc.setTextColor(120);
          doc.text(`${l.label}:`, margin + 4, y);
          doc.setTextColor(0);
          const valor = doc.splitTextToSize(l.valor, pageW - margin * 2 - 30)[0];
          doc.text(valor, margin + 30, y);
          y += 5;
        });
        y += 3;
      });

      const roda = `Quadro de Prospecção — ${currentUser?.name || ''}`;
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(roda, pageW / 2, pageH - 8, { align: 'center' });

      doc.save(`prospeccao-soltas-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF exportado com sucesso!', {
        description: `${soltasExport.length} empresa(s) solta(s) no arquivo.`,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao gerar PDF';
      toast.error('Erro ao exportar PDF: ' + msg);
    }
  };

  // ── Card reutilizável ──
  const renderCard = (e: EmpresaProspecacao) => {
    const status = e.status || 'solta';
    const naoSolta = status !== 'solta';
    const isMine = !!currentUser && e.usuarioId === currentUser.id;
    const isGlobalAtiva = !isMine && status === 'ativa';
    return (
      <Card
        key={e.id}
        className={cn(
          "group relative overflow-hidden transition-all hover:shadow-md cursor-default",
          status === 'ativa' && "border-emerald-400 dark:border-emerald-600",
          status === 'inativa' && "border-amber-400 dark:border-amber-600",
          status === 'sem_cadastro' && "border-blue-400 dark:border-blue-600",
          e.naoAtendeu && !naoSolta && "border-amber-400 dark:border-amber-500"
        )}
      >
        {naoSolta ? (
          <div className={cn(
            "absolute top-0 left-0 bottom-0 w-1",
            status === 'ativa' ? "bg-emerald-500"
            : status === 'inativa' ? "bg-amber-500"
            : "bg-blue-500"
          )} />
        ) : e.naoAtendeu ? (
          <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />
        ) : null}
        <CardContent className="p-3 pl-4 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-2 min-w-0">
              <div className={cn(
                "w-7 h-7 rounded-lg flex items-center justify-center shrink-0",
                naoSolta
                  ? status === 'ativa' ? "bg-emerald-500/15"
                  : status === 'inativa' ? "bg-amber-500/15"
                  : "bg-blue-500/15"
                  : "bg-primary/10"
              )}>
                <Building2 className={cn(
                  "w-3.5 h-3.5",
                  naoSolta
                    ? status === 'ativa' ? "text-emerald-600 dark:text-emerald-400"
                    : status === 'inativa' ? "text-amber-600 dark:text-amber-400"
                    : "text-blue-600 dark:text-blue-400"
                    : "text-primary"
                )} />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-xs text-foreground leading-tight break-words">
                  {e.nomeEmpresa}
                </p>
                {isGlobalAtiva ? (
                  <p className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-0.5 flex items-center gap-1">
                    <Users className="w-2.5 h-2.5" /> por {nomeVendedor(e.usuarioId)}
                  </p>
                ) : e.criadoEm ? (
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {new Date(e.criadoEm + 'T00:00:00').toLocaleDateString('pt-BR')}
                  </p>
                ) : null}
              </div>
            </div>
            {isGlobalAtiva ? (
              <Badge className="bg-emerald-500 text-white hover:bg-emerald-500 shrink-0 text-[10px] px-1.5 gap-0.5">
                <Users className="w-2.5 h-2.5" /> Global
              </Badge>
            ) : !naoSolta && e.naoAtendeu ? (
              <Badge className="bg-amber-500 text-white hover:bg-amber-500 shrink-0 text-[10px] px-1.5">
                <PhoneOff className="w-2.5 h-2.5 mr-0.5" /> {e.tentativas}x
              </Badge>
            ) : null}
          </div>

          <div className="space-y-1 text-[11px]">
            <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
              <span className="font-medium text-foreground/70 w-12 shrink-0">CNPJ</span>
              <span className="truncate">{e.cnpj || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Phone className="w-2.5 h-2.5 shrink-0" />
              <span className="font-medium text-foreground/70 w-8 shrink-0">Tel</span>
              <span className="truncate">{e.telefone || '—'}</span>
            </div>
            <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
              <Globe className="w-2.5 h-2.5 shrink-0" />
              <span className="font-medium text-foreground/70 w-8 shrink-0">Site</span>
              {e.site ? (
                <a
                  href={normalizarSite(e.site)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline truncate flex items-center gap-0.5"
                  onClick={ev => ev.stopPropagation()}
                >
                  <span className="truncate">{e.site}</span>
                  <ExternalLink className="w-2 h-2 shrink-0" />
                </a>
              ) : (
                <span>—</span>
              )}
            </div>
          </div>

          {/* Ações */}
          <div className="space-y-1.5 pt-2 border-t border-border">
            <button
              onClick={() => registrarLigacao(e)}
              title="Registrar ligação e criar um lead para esta empresa"
              className={cn(
                "w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all border",
                "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
              )}
            >
              <PhoneCall className="w-3 h-3" />
              Registrar ligação
            </button>
            {/* Card consultado: ação de Progredir para a categoria Leads */}
            {naoSolta && isMine && (
              <button
                onClick={() => progredir(e)}
                title="Progredir para Leads — a empresa sai da prospecção e passa a existir apenas nos Leads"
                className={cn(
                  "w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-[11px] font-semibold transition-all border",
                  "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600"
                )}
              >
                <ArrowRight className="w-3 h-3" />
                Progredir para Lead
              </button>
            )}
            <div className="flex items-center gap-1.5">
              {!naoSolta && isMine && (
                <button
                  onClick={() => marcarNaoAtendeu(e)}
                  title={e.naoAtendeu ? `Não atendeu ${e.tentativas}x — clique para somar mais uma tentativa` : 'Marcar que não atendeu'}
                  className={cn(
                    "flex items-center justify-center gap-1 flex-1 py-1.5 rounded-lg text-[11px] font-semibold transition-all border",
                    e.naoAtendeu
                      ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600"
                      : "bg-background text-muted-foreground border-border hover:border-amber-400 hover:text-amber-600"
                  )}
                >
                  <PhoneOff className="w-3 h-3" />
                  {e.naoAtendeu ? `${e.tentativas}x` : 'Não atendeu'}
                </button>
              )}
              {isMine ? (
                <>
                  <button
                    onClick={() => abrirEditar(e)}
                    title="Editar"
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  >
                    <Edit className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => pedirExclusao(e)}
                    title="Excluir"
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              ) : (
                <span className="flex-1 text-center text-[10px] text-muted-foreground italic">
                  Ativa global — visível para todos
                </span>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Target className="w-5 h-5 text-primary" />
              Prospecção Pessoal
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              {empresas.length} empresa{empresas.length !== 1 ? 's' : ''} no quadro
              {soltas.length > 0 && ` · ${soltas.length} solta${soltas.length > 1 ? 's' : ''}`}
              {totalConsultadas > 0 && ` · ${totalConsultadas} consultada${totalConsultadas > 1 ? 's' : ''}`}
              {totalAtivas > 0 && ` · ${totalAtivas} ativa${totalAtivas > 1 ? 's' : ''}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={abrirImport}>
              <ClipboardPaste className="w-4 h-4 mr-1.5" /> Importar Resultado
            </Button>
            <Button variant="outline" size="sm" onClick={exportarPDF}>
              <FileText className="w-4 h-4 mr-1.5" /> Exportar PDF
            </Button>
            <Button size="sm" onClick={abrirNovo}>
              <Plus className="w-4 h-4 mr-1.5" /> Nova empresa
            </Button>
          </div>
        </div>

        {/* Busca */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Buscar por empresa, CNPJ ou telefone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="h-8 pl-8 text-xs"
            />
            {search && (
              <button
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <span className="text-[11px] text-muted-foreground hidden md:inline">
            Os cards mudam de divisão ao importar um resultado
          </span>
        </div>
      </div>

      {/* Quadro rolável */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 sm:p-6 space-y-6">
          {loading ? (
            <>
              <div>
                <div className="h-7 w-48 bg-muted animate-pulse rounded mb-3" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {[1, 2, 3, 4].map(i => (
                    <div key={i} className="h-40 rounded-xl bg-muted animate-pulse" />
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {/* ── Empresas Soltas (faixa superior, largura total) ── */}
              <section>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Inbox className="w-4 h-4 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-foreground">Empresas Soltas</h2>
                      <p className="text-[11px] text-muted-foreground leading-tight">
                        Adicionadas e ainda não consultadas
                      </p>
                    </div>
                  </div>
                  <span className="text-xs bg-primary/10 text-primary rounded-full px-2 py-0.5 font-bold">
                    {soltas.length}
                  </span>
                </div>

                {soltas.length === 0 ? (
                  <div className="rounded-xl border-2 border-dashed border-border p-8 text-center transition-colors">
                    <Building2 className="w-7 h-7 text-muted-foreground/50 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">
                      {search ? 'Nenhuma empresa solta encontrada' : 'Nenhuma empresa solta — clique em "Nova empresa" para começar'}
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {soltas.map(renderCard)}
                  </div>
                )}
              </section>

              {/* ── 3 divisões lado a lado: Sem Cadastro | Inativas | Ativas ── */}
              <section>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                  {DIVISOES.map(div => {
                    const Icon = div.icon;
                    const lista = porStatus(div.id);
                    return (
                      <div
                        key={div.id}
                        className="flex flex-col rounded-xl overflow-hidden border border-border"
                      >
                        {/* Cabeçalho */}
                        <div className={cn("px-3 py-2.5 flex items-center justify-between", div.headerColor)}>
                          <div className="flex items-center gap-1.5 min-w-0">
                            <Icon className={cn("w-4 h-4 shrink-0", div.accent)} />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-foreground truncate">{div.label}</p>
                              <p className="text-[10px] text-muted-foreground leading-tight">{div.desc}</p>
                            </div>
                          </div>
                          <span className="text-xs bg-background/60 rounded-full px-1.5 py-0.5 font-bold shrink-0 ml-1">
                            {lista.length}
                          </span>
                        </div>

                        {/* Corpo */}
                        <div className={cn(
                          "flex-1 p-2 space-y-2 min-h-32 transition-colors",
                          div.bodyColor
                        )}>
                          {lista.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-8 text-center">
                              <Icon className="w-5 h-5 text-muted-foreground/40 mb-1.5" />
                              <p className="text-[11px] text-muted-foreground">
                                {search ? 'Nenhuma empresa encontrada' : 'Nenhuma empresa nesta divisão'}
                              </p>
                            </div>
                          ) : (
                            lista.map(renderCard)
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Resumo vazio */}
              {!loading && empresas.length === 0 && (
                <Card className="border-dashed mt-2">
                  <CardContent className="p-10 text-center">
                    <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                      <Building2 className="w-7 h-7 text-primary" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground">Seu quadro está vazio</h3>
                    <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                      Comece adicionando empresas que você quer prospectar. Elas entram em "Empresas Soltas".
                    </p>
                    <Button size="sm" className="mt-4" onClick={abrirNovo}>
                      <Plus className="w-4 h-4 mr-1.5" /> Adicionar empresa
                    </Button>
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>
      </div>

      {/* Dialog Nova / Editar empresa */}
      <Dialog open={formOpen} onOpenChange={(open) => { if (!open) setDuplicidade(null); setFormOpen(open); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" />
              {isEditing ? 'Editar empresa' : 'Nova empresa para prospectar'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="nome-empresa" className="text-xs">Nome da empresa *</Label>
              <Input
                id="nome-empresa"
                value={form.nomeEmpresa}
                onChange={e => setForm(f => ({ ...f, nomeEmpresa: e.target.value }))}
                placeholder="Ex: Indústria ABC Ltda"
                autoFocus
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="cnpj" className="text-xs">CNPJ</Label>
              <Input
                id="cnpj"
                value={form.cnpj}
                onChange={e => setForm(f => ({ ...f, cnpj: e.target.value }))}
                placeholder="00.000.000/0000-00"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site" className="text-xs">Site</Label>
              <Input
                id="site"
                value={form.site}
                onChange={e => setForm(f => ({ ...f, site: e.target.value }))}
                placeholder="www.empresa.com.br"
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="telefone" className="text-xs">Telefone</Label>
              <Input
                id="telefone"
                value={form.telefone}
                onChange={e => setForm(f => ({ ...f, telefone: e.target.value }))}
                placeholder="(11) 99999-9999"
              />
            </div>

            {checando ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                <span className="inline-block w-3 h-3 border-2 border-muted-foreground/40 border-t-transparent rounded-full animate-spin" />
                Verificando se a empresa já foi cadastrada...
              </div>
            ) : duplicidade ? (
              <div className="flex flex-col gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <p className="text-xs font-semibold leading-relaxed">
                    Empresa já registrada — bloqueada pelo sistema anti-dumping
                  </p>
                </div>
                <p className="text-[11px] opacity-90 leading-relaxed pl-6">
                  Esta empresa já existe no sistema. Para evitar trabalho duplicado, o cadastro foi bloqueado.
                  Veja onde ela se encontra:
                </p>
                <div className="space-y-1.5 pl-6">
                  {duplicidade.map((m, i) => (
                    <div key={i} className="text-xs bg-background/70 rounded-md p-2 border border-destructive/20 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground truncate">{m.nomeEmpresa}</span>
                        <Badge variant="outline" className="text-[10px] shrink-0">{labelOrigem(m.origem)}</Badge>
                      </div>
                      <p className="text-muted-foreground">
                        Situação: <span className="font-medium text-foreground">{m.situacao}</span>
                      </p>
                      <p className="text-muted-foreground">
                        Por {nomeVendedor(m.responsavelId)} em {m.data}
                        {' '}· bateu pelo {m.campo === 'nome' ? 'nome' : m.campo === 'CNPJ' ? 'CNPJ' : 'site'}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (form.nomeEmpresa.trim() || form.cnpj.trim() || form.site.trim()) ? (
              <div className="flex items-center gap-2 text-xs text-emerald-600 dark:text-emerald-400 px-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Nenhuma empresa igual encontrada — pode cadastrar.
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>Cancelar</Button>
            <Button onClick={salvar} disabled={!!duplicidade || checando}>
              {isEditing ? 'Salvar alterações' : 'Adicionar ao quadro'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Importar Resultado */}
      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ClipboardPaste className="w-5 h-5 text-primary" />
              Importar Resultado
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Cole uma lista com o nome da empresa e o status, separados por traço. Exemplo:
            </p>
            <pre className="text-[11px] bg-muted rounded-lg p-2.5 text-muted-foreground overflow-x-auto">
{`Empresa A - Ativa
Empresa B - Inativa
Empresa C - Sem Cadastro`}
            </pre>
            <Textarea
              value={importText}
              onChange={ev => setImportText(ev.target.value)}
              placeholder="Cole sua lista aqui..."
              rows={7}
              className="text-xs"
              autoFocus
            />

            {importText.trim() && (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <Badge className="bg-emerald-500 text-white hover:bg-emerald-500">
                    <Users className="w-2.5 h-2.5 mr-0.5" /> {importResumo.ativa} Ativas (global)
                  </Badge>
                  <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                    <UserMinus className="w-2.5 h-2.5 mr-0.5" /> {importResumo.inativa} Inativas
                  </Badge>
                  <Badge className="bg-blue-500 text-white hover:bg-blue-500">
                    <Inbox className="w-2.5 h-2.5 mr-0.5" /> {importResumo.sem_cadastro} Sem Cadastro
                  </Badge>
                  {importInvalidos.length > 0 && (
                    <Badge variant="destructive">
                      <AlertTriangle className="w-2.5 h-2.5 mr-0.5" /> {importInvalidos.length} não reconhecida(s)
                    </Badge>
                  )}
                </div>
                {importInvalidos.length > 0 && (
                  <div className="text-[10px] text-destructive/80 bg-destructive/5 rounded-md p-2">
                    Não reconheci o status em: {importInvalidos.map(p => `"${p.raw}"`).join(', ')}
                  </div>
                )}
              </div>
            )}

            <div className="text-[10px] text-muted-foreground bg-muted/50 rounded-md p-2.5 leading-relaxed">
              <strong>Como funciona:</strong> as <strong>Ativas</strong> viram globais (todos os vendedores veem).
              As <strong>Inativas</strong> e <strong>Sem Cadastro</strong> ficam no seu quadro.
              Empresas que você já tem são atualizadas; nomes repetidos não são duplicados.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setImportOpen(false)} disabled={importProcessing}>
              Cancelar
            </Button>
            <Button
              onClick={confirmarImportacao}
              disabled={importProcessing || importValidos.length === 0}
            >
              {importProcessing ? 'Importando...' : `Confirmar e atualizar (${importValidos.length})`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog — Confirmar exclusão de empresa */}
      <Dialog open={excluirOpen} onOpenChange={(open) => { if (!open) { setExcluirOpen(false); setExcluirAlvo(null); } }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-destructive" />
              Excluir empresa
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground leading-relaxed">
            Tem certeza que deseja excluir <strong className="text-foreground">{excluirAlvo?.nomeEmpresa}</strong> do quadro de prospecção?
            Essa ação não pode ser desfeita.
          </p>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => { setExcluirOpen(false); setExcluirAlvo(null); }}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmarExclusao}>
              <Trash2 className="w-4 h-4 mr-1.5" /> Excluir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
