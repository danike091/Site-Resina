import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { EmpresaProspecacao } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Plus, FileText, Phone, PhoneOff, Building2, Globe, Trash2, Edit,
  PhoneCall, Target, Search, X, ExternalLink, AlertTriangle,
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
    criadoEm: row.criado_em ? row.criado_em.split('T')[0] : '',
  };
}

const emptyForm = { nomeEmpresa: '', cnpj: '', site: '', telefone: '' };

export default function Prospeccao() {
  const { currentUser } = useApp();
  const navigate = useNavigate();
  const [empresas, setEmpresas] = useState<EmpresaProspecacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [search, setSearch] = useState('');
  const [duplicidade, setDuplicidade] = useState<{ nomeEmpresa: string; mesmaPessoa: boolean; campo: string } | null>(null);
  const [checando, setChecando] = useState(false);

  const carregar = useCallback(async () => {
    if (!currentUser) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('prospeccao_empresas')
        .select('*')
        .eq('usuario_id', currentUser.id)
        .order('criado_em', { ascending: false });
      if (error) {
        toast.error('Erro ao carregar empresas: ' + error.message);
        return;
      }
      setEmpresas((data || []).map(r => dbToApp(r as DbEmpresa)));
    } catch (err) {
      toast.error('Erro ao carregar empresas');
    } finally {
      setLoading(false);
    }
  }, [currentUser]);

  useEffect(() => { carregar(); }, [carregar]);

  // ── Checagem de duplicidade automática enquanto digita (com debounce) ──
  useEffect(() => {
    if (!formOpen) return;
    const temAlgo = form.nomeEmpresa.trim() || soDigitos(form.cnpj) || limparSite(form.site);
    if (!temAlgo) { setDuplicidade(null); setChecando(false); return; }

    // Limpa o alerta antigo enquanto re-checa, para não ficar vermelho se o usuário corrigiu
    setDuplicidade(null);
    setChecando(true);
    const timer = setTimeout(async () => {
      const ehDuplicada = await checarDuplicidade();
      setChecando(false);
      void ehDuplicada;
    }, 500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.nomeEmpresa, form.cnpj, form.site, formOpen]);

  const filtradas = empresas.filter(e =>
    !search.trim() ||
    e.nomeEmpresa.toLowerCase().includes(search.toLowerCase()) ||
    e.cnpj.includes(search) ||
    e.telefone.includes(search)
  );

  const totalLigaram = empresas.filter(e => e.ligou).length;
  const totalNaoAtendeu = empresas.filter(e => e.naoAtendeu && !e.ligou).length;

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
    s.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();

  // Remove pontos, barras, traços, parênteses e espaços (CNPJ/telefone)
  const soDigitos = (s: string) => s.replace(/[^0-9A-Za-z]/g, '');

  const limparSite = (s: string) =>
    normalizar(s).replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '');

  // Verifica no banco (global, todos os usuários) se a empresa já foi cadastrada.
  async function checarDuplicidade(): Promise<boolean> {
    if (!currentUser) return false;
    const nome = form.nomeEmpresa.trim();
    const cnpj = soDigitos(form.cnpj);
    const site = limparSite(form.site);
    if (!nome && !cnpj && !site) return false;

    // Monta condições OR com os 3 critérios
    const orCond: string[] = [];
    if (nome) orCond.push(`nome_empresa.ilike.%${nome.replace(/%/g, '\\%')}%`);
    if (cnpj) orCond.push(`cnpj.ilike.%${cnpj}%`);
    if (site) orCond.push(`site.ilike.%${site.replace(/%/g, '\\%')}%`);

    const { data, error } = await supabase
      .from('prospeccao_empresas')
      .select('id, nome_empresa, cnpj, site, usuario_id')
      .or(orCond.join(','));

    if (error) {
      console.error('Erro ao checar duplicidade:', error);
      return false;
    }

    // Ignora o próprio registro quando está editando
    const candidatas = (data || []).filter((r: { id: string }) => r.id !== editId);

    if (candidatas.length === 0) return false;

    // Validação fina: compara os campos normalizados para evitar falsos positivos
    const nomeNorm = normalizar(nome);
    const cnpjNorm = cnpj;
    const siteNorm = site;

    let encontrada: { nome_empresa: string; usuario_id: string; campo: string } | null = null;
    for (const r of candidatas as Array<{ nome_empresa: string; cnpj: string | null; site: string | null; usuario_id: string }>) {
      if (nomeNorm && nomeNorm.length >= 3 && normalizar(r.nome_empresa) === nomeNorm) {
        encontrada = { nome_empresa: r.nome_empresa, usuario_id: r.usuario_id, campo: 'nome' };
        break;
      }
      if (cnpjNorm && soDigitos(r.cnpj || '') === cnpjNorm) {
        encontrada = { nome_empresa: r.nome_empresa, usuario_id: r.usuario_id, campo: 'CNPJ' };
        break;
      }
      if (siteNorm && limparSite(r.site || '') === siteNorm) {
        encontrada = { nome_empresa: r.nome_empresa, usuario_id: r.usuario_id, campo: 'site' };
        break;
      }
    }

    if (!encontrada) return false;

    setDuplicidade({
      nomeEmpresa: encontrada.nome_empresa,
      mesmaPessoa: encontrada.usuario_id === currentUser.id,
      campo: encontrada.campo,
    });
    return true;
  }

  const salvar = async () => {
    if (!currentUser) return;
    if (!form.nomeEmpresa.trim()) {
      toast.error('Informe o nome da empresa.');
      return;
    }

    // Bloqueia duplicidade ANTES de salvar
    const ehDuplicada = await checarDuplicidade();
    if (ehDuplicada) {
      const d = duplicidade;
      toast.error('Esta empresa já foi cadastrada!', {
        description: d
          ? (d.mesmaPessoa
            ? `"${d.nomeEmpresa}" já está no seu quadro de prospecção.`
            : `"${d.nomeEmpresa}" já foi consultada por outra pessoa.`)
          : 'Empresa duplicada.',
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
          })
          .select()
          .single();
        if (error) throw error;
        setEmpresas(prev => [dbToApp(data as DbEmpresa), ...prev]);
        toast.success('Empresa adicionada ao quadro!');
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

  const registrarLigacao = (e: EmpresaProspecacao) => {
    // Vai para a página de Leads com os dados da empresa preenchidos.
    // A empresa só some do quadro de prospecção quando o lead for de fato criado.
    // Se o usuário cancelar, a empresa continua aqui.
    navigate('/leads', {
      state: {
        prospeccao: {
          id: e.id,
          nomeEmpresa: e.nomeEmpresa,
          cnpj: e.cnpj,
          site: e.site,
          telefone: e.telefone,
        },
      },
    });
  };

  const marcarNaoAtendeu = async (e: EmpresaProspecacao) => {
    const novasTentativas = e.tentativas + 1;
    // Otimista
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
      // Reverte
      setEmpresas(prev => prev.map(x => x.id === e.id
        ? { ...x, naoAtendeu: e.naoAtendeu, tentativas: e.tentativas, ligou: e.ligou }
        : x
      ));
      const msg = err instanceof Error ? err.message : 'Erro ao atualizar';
      toast.error('Erro ao registrar: ' + msg);
    }
  };

  const normalizarSite = (site: string) => {
    if (!site.trim()) return '';
    return site.startsWith('http://') || site.startsWith('https://')
      ? site.trim()
      : `https://${site.trim()}`;
  };

  const exportarPDF = () => {
    if (empresas.length === 0) {
      toast.error('Adicione empresas antes de exportar.');
      return;
    }
    try {
      const doc = new jsPDF();
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const margin = 14;
      let y = 20;

      // Cabeçalho
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(16);
      doc.text('Quadro de Prospecção Pessoal', margin, y);
      y += 7;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      doc.setTextColor(110);
      doc.text(
        `Responsável: ${currentUser?.name || '—'}  |  Total: ${empresas.length} empresa(s)  |  Já ligou: ${totalLigaram}  |  Não atendeu: ${totalNaoAtendeu}  |  Gerado em: ${new Date().toLocaleDateString('pt-BR')}`,
        margin, y
      );
      y += 4;
      doc.setDrawColor(210);
      doc.line(margin, y, pageW - margin, y);
      y += 8;
      doc.setTextColor(0);

      doc.setFontSize(10);

      empresas.forEach((e, i) => {
        // Quebra de página
        if (y > pageH - 40) {
          doc.addPage();
          y = 20;
        }

        const num = `${i + 1}.`;
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.text(`${num} ${e.nomeEmpresa}`, margin, y);
        // Status à direita
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        const statusTxt = e.ligou
          ? '✔ JÁ LIGOU'
          : e.naoAtendeu
          ? `✗ NAO ATENDEU (${e.tentativas}x)`
          : '○ Pendente';
        doc.setTextColor(e.ligou ? 22 : e.naoAtendeu ? 180 : 150);
        doc.text(statusTxt, pageW - margin - 45, y);
        doc.setTextColor(0);
        y += 6;

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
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
          // Valor truncado para caber na linha
          const valor = doc.splitTextToSize(l.valor, pageW - margin * 2 - 30)[0];
          doc.text(valor, margin + 30, y);
          y += 5.5;
        });

        y += 3;
        if (i < empresas.length - 1) {
          doc.setDrawColor(235);
          doc.line(margin, y, pageW - margin, y);
          y += 6;
        }
      });

      // Rodapé na última página
      const roda = `Quadro de Prospecção — ${currentUser?.name || ''}`;
      doc.setFontSize(8);
      doc.setTextColor(150);
      doc.text(roda, pageW / 2, pageH - 8, { align: 'center' });

      doc.save(`prospeccao-${new Date().toISOString().split('T')[0]}.pdf`);
      toast.success('PDF exportado com sucesso!');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Erro ao gerar PDF';
      toast.error('Erro ao exportar PDF: ' + msg);
    }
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
              {totalLigaram > 0 && ` · ${totalLigaram} já contata${totalLigaram > 1 ? 'das' : 'da'}`}
              {totalNaoAtendeu > 0 && ` · ${totalNaoAtendeu} não atende${totalNaoAtendeu > 1 ? 'ram' : 'u'}`}
            </p>
          </div>
          <div className="flex items-center gap-2">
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
          {totalLigaram > 0 && (
            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20">
              <PhoneCall className="w-3 h-3 mr-1" /> {totalLigaram} ligação{totalLigaram > 1 ? 'ns' : ''}
            </Badge>
          )}
          {totalNaoAtendeu > 0 && (
            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20">
              <PhoneOff className="w-3 h-3 mr-1" /> {totalNaoAtendeu} não atendeu
            </Badge>
          )}
        </div>
      </div>

      {/* Quadro */}
      <ScrollArea className="flex-1">
        <div className="p-6">
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-44 rounded-xl bg-muted animate-pulse" />
              ))}
            </div>
          ) : filtradas.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="p-12 text-center">
                <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                  <Building2 className="w-7 h-7 text-primary" />
                </div>
                <h3 className="text-base font-semibold text-foreground">
                  {search ? 'Nenhuma empresa encontrada' : 'Seu quadro está vazio'}
                </h3>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                  {search
                    ? 'Tente outro termo de busca.'
                    : 'Comece adicionando empresas que você quer prospectar. Clique em "Nova empresa".'}
                </p>
                {!search && (
                  <Button size="sm" className="mt-4" onClick={abrirNovo}>
                    <Plus className="w-4 h-4 mr-1.5" /> Adicionar empresa
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filtradas.map(e => (
                <Card
                  key={e.id}
                  className={cn(
                    "group relative overflow-hidden transition-all hover:shadow-md",
                    e.ligou && "border-emerald-400 dark:border-emerald-600"
                  )}
                >
                  {/* Faixa lateral colorida conforme status */}
                  {e.ligou ? (
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-emerald-500" />
                  ) : e.naoAtendeu ? (
                    <div className="absolute top-0 left-0 bottom-0 w-1 bg-amber-500" />
                  ) : null}
                  <CardContent className="p-4 pl-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <div className={cn(
                          "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                          e.ligou
                            ? "bg-emerald-500/15"
                            : e.naoAtendeu
                            ? "bg-amber-500/15"
                            : "bg-primary/10"
                        )}>
                          <Building2 className={cn(
                            "w-4 h-4",
                            e.ligou
                              ? "text-emerald-600 dark:text-emerald-400"
                              : e.naoAtendeu
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-primary"
                          )} />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-sm text-foreground leading-tight break-words">
                            {e.nomeEmpresa}
                          </p>
                          {e.criadoEm && (
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                              Adicionada em {new Date(e.criadoEm + 'T00:00:00').toLocaleDateString('pt-BR')}
                            </p>
                          )}
                        </div>
                      </div>
                      {e.ligou ? (
                        <Badge className="bg-emerald-500 text-white hover:bg-emerald-500 shrink-0">
                          <PhoneCall className="w-3 h-3 mr-1" /> Ligou
                        </Badge>
                      ) : e.naoAtendeu ? (
                        <Badge className="bg-amber-500 text-white hover:bg-amber-500 shrink-0">
                          <PhoneOff className="w-3 h-3 mr-1" /> {e.tentativas}x
                        </Badge>
                      ) : null}
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <span className="font-medium text-foreground/70 w-14 shrink-0">CNPJ</span>
                        <span className="truncate">{e.cnpj || '—'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground">
                        <Phone className="w-3 h-3 shrink-0" />
                        <span className="font-medium text-foreground/70 w-10 shrink-0">Tel</span>
                        <span className="truncate">{e.telefone || '—'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-muted-foreground min-w-0">
                        <Globe className="w-3 h-3 shrink-0" />
                        <span className="font-medium text-foreground/70 w-10 shrink-0">Site</span>
                        {e.site ? (
                          <a
                            href={normalizarSite(e.site)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline truncate flex items-center gap-0.5"
                            onClick={ev => ev.stopPropagation()}
                          >
                            <span className="truncate">{e.site}</span>
                            <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                          </a>
                        ) : (
                          <span>—</span>
                        )}
                      </div>
                    </div>

                    {/* Ações */}
                    <div className="space-y-2 pt-2 border-t border-border">
                      <button
                        onClick={() => registrarLigacao(e)}
                        title="Registrar ligação e criar um lead para esta empresa"
                        className={cn(
                          "w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition-all border",
                          e.ligou
                            ? "bg-emerald-500 text-white border-emerald-500 hover:bg-emerald-600"
                            : "bg-primary text-primary-foreground border-primary hover:bg-primary/90"
                        )}
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Registrar ligação
                      </button>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => marcarNaoAtendeu(e)}
                          title={e.naoAtendeu ? `Não atendeu ${e.tentativas}x — clique para somar mais uma tentativa` : 'Marcar que não atendeu'}
                          className={cn(
                            "flex items-center justify-center gap-1.5 flex-1 py-2 rounded-lg text-xs font-semibold transition-all border",
                            e.naoAtendeu
                              ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600"
                              : "bg-background text-muted-foreground border-border hover:border-amber-400 hover:text-amber-600"
                          )}
                        >
                          <PhoneOff className="w-3.5 h-3.5" />
                          {e.naoAtendeu ? `Não atendeu (${e.tentativas}x)` : 'Não atendeu'}
                        </button>
                        <button
                          onClick={() => abrirEditar(e)}
                          title="Editar"
                          className="w-8 h-8 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => excluir(e)}
                          title="Excluir"
                          className="w-8 h-8 flex items-center justify-center rounded-lg border border-border text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </ScrollArea>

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

            {/* Aviso de duplicidade (checa no banco de todos os usuários) */}
            {checando ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground px-1">
                <span className="inline-block w-3 h-3 border-2 border-muted-foreground/40 border-t-transparent rounded-full animate-spin" />
                Verificando se a empresa já foi cadastrada...
              </div>
            ) : duplicidade ? (
              <div className="flex items-start gap-2 px-3 py-2.5 rounded-lg bg-destructive/10 border border-destructive/30 text-destructive">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold">
                    {duplicidade.mesmaPessoa ? 'Empresa já cadastrada por você' : 'Empresa já consultada por outra pessoa'}
                  </p>
                  <p className="opacity-90 mt-0.5">
                    O {duplicidade.campo === 'nome' ? 'nome da empresa' : duplicidade.campo.toUpperCase()} bateu com &ldquo;{duplicidade.nomeEmpresa}&rdquo;. Para evitar trabalho duplicado, o cadastro foi bloqueado.
                  </p>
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
    </div>
  );
}
