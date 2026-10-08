import { useState, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '@/contexts/AppContext';
import { AnaliseCredito, AnaliseCreditoStatus, ArquivoAnalise } from '@/types';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ShieldCheck, Plus, Building2, FileText, Paperclip, X, Loader2,
  Search, CheckCircle2, XCircle, Clock, AlertCircle, HelpCircle,
  Upload, Eye, MapPin, Wallet, CalendarRange, PackageCheck, Building,
  FileUp, ChevronRight, Filter,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Mapeamento banco ↔ app ──────────────────────────────────────────────────
function dbToApp(row: Record<string, unknown>): AnaliseCredito {
  return {
    id: row.id as string,
    leadId: (row.lead_id as string) || null,
    empresaNome: row.empresa_nome as string,
    representanteId: (row.representante_id as string) || null,
    representanteNome: (row.representante_nome as string) || null,
    status: (row.status as AnaliseCreditoStatus) || 'pendente',
    visitouCliente: row.visitou_cliente === null ? null : Boolean(row.visitou_cliente),
    relatoVisita: (row.relato_visita as string) || '',
    tipoInstalacao: ((row.tipo_instalacao as string) || '') as AnaliseCredito['tipoInstalacao'],
    conheceuPor: (row.conheceu_por as string) || '',
    clienteProcurou: row.cliente_procurou === null ? null : Boolean(row.cliente_procurou),
    limiteDesejado: Number(row.limite_desejado) || 0,
    condicaoPagamento: (row.condicao_pagamento as string) || '',
    pedidoProvisionado: row.pedido_provisionado === null ? null : Boolean(row.pedido_provisionado),
    empresasFornecedoras: (row.empresas_fornecedoras as string) || '',
    arquivos: ((row.arquivos as ArquivoAnalise[]) || []) as ArquivoAnalise[],
    gestorId: (row.gestor_id as string) || null,
    gestorNome: (row.gestor_nome as string) || null,
    observacaoGestor: (row.observacao_gestor as string) || '',
    limiteAprovado: row.limite_aprovado === null ? null : Number(row.limite_aprovado),
    condicaoAprovada: (row.condicao_aprovada as string) || '',
    criadoEm: row.criado_em ? (row.criado_em as string).split('T')[0] : '',
    atualizadoEm: row.atualizado_em ? (row.atualizado_em as string).split('T')[0] : '',
  };
}

// ─── Configuração visual dos status ───────────────────────────────────────────
const statusConfig: Record<AnaliseCreditoStatus, { label: string; className: string; icon: typeof Clock }> = {
  pendente: { label: 'Pendente', className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300', icon: Clock },
  em_analise: { label: 'Em análise', className: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300', icon: Loader2 },
  aprovada: { label: 'Aprovada', className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300', icon: CheckCircle2 },
  reprovada: { label: 'Reprovada', className: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300', icon: XCircle },
  informacoes_solicitadas: { label: 'Info. solicitadas', className: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300', icon: AlertCircle },
};

// ─── Tipos de anexo fixos ─────────────────────────────────────────────────────
type TipoAnexo = 'DRE' | 'Balanço' | 'Faturamento Anual' | 'Outro';
const TIPOS_ANEXO: TipoAnexo[] = ['DRE', 'Balanço', 'Faturamento Anual', 'Outro'];

function formatBRL(v: number) {
  return v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}
function dataBr(iso: string) {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return a && m && d ? `${d}/${m}/${a}` : iso;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PÁGINA
// ═══════════════════════════════════════════════════════════════════════════════
export default function AnaliseCreditoPage() {
  const { currentUser, data } = useApp();
  const isGestor = currentUser?.role === 'gestor';
  const isRep = currentUser?.role === 'representante_externo';
  const me = currentUser?.id || '';

  const [analises, setAnalises] = useState<AnaliseCredito[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filtroStatus, setFiltroStatus] = useState<AnaliseCreditoStatus | 'todos'>('todos');

  const [formOpen, setFormOpen] = useState(false);
  const [detalhe, setDetalhe] = useState<AnaliseCredito | null>(null);
  const [review, setReview] = useState<AnaliseCredito | null>(null);

  const carregar = useCallback(async () => {
    setLoading(true);
    try {
      let query = supabase.from('analises_credito').select('*');
      if (isRep) query = query.eq('representante_id', me);
      const { data: rows, error } = await query.order('criado_em', { ascending: false });
      if (error) throw error;
      setAnalises((rows || []).map(r => dbToApp(r as Record<string, unknown>)));
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao carregar análises.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [isRep, me]);

  useEffect(() => { carregar(); }, [carregar]);

  // Empresas cadastradas do representante (mesmo critério da aba Clientes)
  const empresasDisponiveis = useMemo(() => {
    return data.leads
      .filter(l => l.responsavelId === me && !l.marcadoX && !l.solto)
      .filter(l => l.qualificado || l.status === 'negociacao' || l.vendaFechada)
      .sort((a, b) => a.empresa.localeCompare(b.empresa));
  }, [data.leads, me]);

  const analisesFiltradas = useMemo(() => {
    return analises
      .filter(a => filtroStatus === 'todos' || a.status === filtroStatus)
      .filter(a => !search.trim() || a.empresaNome.toLowerCase().includes(search.toLowerCase()));
  }, [analises, filtroStatus, search]);

  const totais = useMemo(() => {
    const t: Record<AnaliseCreditoStatus, number> = {
      pendente: 0, em_analise: 0, aprovada: 0, reprovada: 0, informacoes_solicitadas: 0,
    };
    analises.forEach(a => { t[a.status]++; });
    return t;
  }, [analises]);

  return (
    <div className="flex flex-col h-full">
      {/* Cabeçalho */}
      <div className="px-6 py-5 border-b border-border bg-card shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground leading-tight">Análise de Crédito</h1>
              <p className="text-muted-foreground text-xs mt-0.5">
                {isGestor
                  ? 'Avalie as solicitações de crédito dos representantes externos'
                  : 'Solicite a análise de crédito das suas empresas cadastradas'}
              </p>
            </div>
          </div>

          {isRep && (
            <Button onClick={() => setFormOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" /> Nova análise
            </Button>
          )}
        </div>

        {/* Resumo por status */}
        <div className="flex flex-wrap items-center gap-2 mt-4">
          {(Object.keys(statusConfig) as AnaliseCreditoStatus[]).map(k => {
            const cfg = statusConfig[k];
            const Icon = cfg.icon;
            return (
              <button
                key={k}
                onClick={() => setFiltroStatus(filtroStatus === k ? 'todos' : k)}
                className={cn(
                  'flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-all',
                  filtroStatus === k
                    ? 'border-primary bg-primary/10 text-primary'
                    : 'border-border bg-background text-muted-foreground hover:text-foreground hover:border-foreground/20'
                )}
              >
                <Icon className={cn('w-3.5 h-3.5', k === 'em_analise' && 'animate-spin')} />
                <span className="tabular-nums font-semibold">{totais[k]}</span>
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Busca */}
        <div className="relative mt-4 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar por empresa..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lista */}
      <div className="flex-1 overflow-y-auto p-6">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : analisesFiltradas.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <ShieldCheck className="w-8 h-8 text-primary/70" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {search.trim() || filtroStatus !== 'todos' ? 'Nenhuma análise encontrada' : 'Nenhuma análise de crédito ainda'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              {isRep
                ? (search.trim() || filtroStatus !== 'todos'
                    ? 'Ajuste a busca ou o filtro de status.'
                    : 'Clique em "Nova análise" para solicitar a primeira análise de crédito.')
                : 'As solicitações dos representantes aparecerão aqui para avaliação.'}
            </p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-3">
            {analisesFiltradas.map(a => {
              const cfg = statusConfig[a.status];
              const Icon = cfg.icon;
              return (
                <Card key={a.id} className="hover:shadow-md hover:border-primary/40 transition-all">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-foreground truncate">{a.empresaNome}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-muted-foreground">
                            <span className="flex items-center gap-1"><CalendarRange className="w-3 h-3" /> {dataBr(a.criadoEm)}</span>
                            {a.limiteDesejado > 0 && (
                              <span className="flex items-center gap-1"><Wallet className="w-3 h-3" /> {formatBRL(a.limiteDesejado)}</span>
                            )}
                            <span className="flex items-center gap-1"><Paperclip className="w-3 h-3" /> {a.arquivos.length} anexo(s)</span>
                            {isGestor && a.representanteNome && (
                              <span className="flex items-center gap-1"><Eye className="w-3 h-3" /> {a.representanteNome}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge className={cn('shrink-0 gap-1', cfg.className)}>
                        <Icon className={cn('w-3 h-3', a.status === 'em_analise' && 'animate-spin')} />
                        {cfg.label}
                      </Badge>
                    </div>

                    {a.status === 'aprovada' && a.limiteAprovado != null && (
                      <div className="mt-3 pt-3 border-t border-border/60 flex items-center gap-2 text-sm">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        <span className="text-muted-foreground">Limite aprovado:</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{formatBRL(a.limiteAprovado)}</span>
                        {a.condicaoAprovada && <span className="text-muted-foreground">· {a.condicaoAprovada}</span>}
                      </div>
                    )}
                    {a.status === 'informacoes_solicitadas' && a.observacaoGestor && (
                      <div className="mt-3 pt-3 border-t border-border/60 flex items-start gap-2 text-sm">
                        <AlertCircle className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                        <p className="text-muted-foreground line-clamp-2">{a.observacaoGestor}</p>
                      </div>
                    )}

                    <div className="mt-3 flex justify-end">
                      <Button
                        variant={isGestor && a.status !== 'aprovada' && a.status !== 'reprovada' ? 'default' : 'outline'}
                        size="sm"
                        className="gap-1.5"
                        onClick={() => isGestor ? setReview(a) : setDetalhe(a)}
                      >
                        {isGestor ? 'Avaliar' : 'Ver detalhes'}
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Formulário nova análise */}
      {isRep && (
        <FormularioAnalise
          open={formOpen}
          onOpenChange={setFormOpen}
          empresas={empresasDisponiveis.map(l => ({ id: l.id, nome: l.empresa, cidade: l.cidade, estado: l.estado }))}
          representanteId={me}
          representanteNome={currentUser?.name || ''}
          onSalvou={() => { setFormOpen(false); carregar(); }}
        />
      )}

      {/* Detalhe (representante) */}
      <DetalheAnalise
        analise={detalhe}
        open={!!detalhe}
        onOpenChange={v => { if (!v) setDetalhe(null); }}
      />

      {/* Avaliação (gestor) */}
      {isGestor && (
        <ReviewAnalise
          analise={review}
          open={!!review}
          onOpenChange={v => { if (!v) setReview(null); }}
          gestorId={me}
          gestorNome={currentUser?.name || ''}
          onSalvou={() => { setReview(null); carregar(); }}
        />
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// FORMULÁRIO DE NOVA ANÁLISE
// ═══════════════════════════════════════════════════════════════════════════════
interface EmpresaOption { id: string; nome: string; cidade: string; estado: string; }

function FormularioAnalise({
  open, onOpenChange, empresas, representanteId, representanteNome, onSalvou,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  empresas: EmpresaOption[];
  representanteId: string;
  representanteNome: string;
  onSalvou: () => void;
}) {
  const [empresaId, setEmpresaId] = useState('');
  const [visitou, setVisitou] = useState<'sim' | 'nao' | ''>('');
  const [relato, setRelato] = useState('');
  const [instalacao, setInstalacao] = useState<'propria' | 'alugada' | ''>('');
  const [conheceuPor, setConheceuPor] = useState('');
  const [clienteProcurou, setClienteProcurou] = useState<'sim' | 'nao' | ''>('');
  const [limite, setLimite] = useState('');
  const [condicao, setCondicao] = useState('');
  const [pedidoProv, setPedidoProv] = useState<'sim' | 'nao' | ''>('');
  const [fornecedoras, setFornecedoras] = useState('');

  // Anexos: nomeado (1 arquivo cada) + outros (vários)
  const [anexos, setAnexos] = useState<Record<TipoAnexo, File | null>>({
    'DRE': null, 'Balanço': null, 'Faturamento Anual': null, 'Outro': null,
  });
  const [outrosArquivos, setOutrosArquivos] = useState<File[]>([]);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmpresaId(''); setVisitou(''); setRelato(''); setInstalacao('');
      setConheceuPor(''); setClienteProcurou(''); setLimite(''); setCondicao('');
      setPedidoProv(''); setFornecedoras('');
      setAnexos({ 'DRE': null, 'Balanço': null, 'Faturamento Anual': null, 'Outro': null });
      setOutrosArquivos([]);
    }
  }, [open]);

  const empresa = empresas.find(e => e.id === empresaId);

  const validar = (): string | null => {
    if (!empresaId) return 'Selecione a empresa para a análise.';
    if (!visitou) return 'Informe se já visitou o cliente (obrigatório).';
    if (!instalacao) return 'Informe se a instalação é própria ou alugada (obrigatório).';
    const limiteNum = parseFloat(limite.replace(/\./g, '').replace(',', '.'));
    if (limite && (isNaN(limiteNum) || limiteNum < 0)) return 'Informe um valor de limite válido.';
    return null;
  };

  const handleFile = (tipo: TipoAnexo, file: File | null) => {
    if (file && file.size > 15 * 1024 * 1024) {
      toast.error(`Arquivo "${file.name}" muito grande. Máximo 15MB.`);
      return;
    }
    setAnexos(prev => ({ ...prev, [tipo]: file }));
  };

  const handleOutros = (files: FileList | null) => {
    if (!files) return;
    const validos = Array.from(files).filter(f => {
      if (f.size > 15 * 1024 * 1024) {
        toast.error(`"${f.name}" excede 15MB e foi ignorado.`);
        return false;
      }
      return true;
    });
    setOutrosArquivos(prev => [...prev, ...validos]);
  };

  const salvar = async () => {
    const erro = validar();
    if (erro) { toast.error(erro); return; }

    setSalvando(true);
    try {
      const limiteNum = limite ? parseFloat(limite.replace(/\./g, '').replace(',', '.')) : 0;

      // 1. Insere a análise primeiro para obter o ID
      const { data: row, error: insError } = await supabase.from('analises_credito').insert({
        lead_id: empresaId,
        empresa_nome: empresa?.nome || '',
        representante_id: representanteId,
        representante_nome: representanteNome,
        status: 'pendente',
        visitou_cliente: visitou === 'sim',
        relato_visita: relato || null,
        tipo_instalacao: instalacao || null,
        conheceu_por: conheceuPor || null,
        cliente_procurou: clienteProcurou === 'sim',
        limite_desejado: limiteNum,
        condicao_pagamento: condicao || null,
        pedido_provisionado: pedidoProv === 'sim',
        empresas_fornecedoras: fornecedoras || null,
        arquivos: [],
      }).select().single();
      if (insError) throw insError;

      const analiseId = row.id as string;

      // 2. Faz upload dos anexos
      const arquivos: ArquivoAnalise[] = [];
      const uploadUm = async (tipo: TipoAnexo, file: File | null) => {
        if (!file) return;
        const ext = file.name.split('.').pop();
        const nomeStorage = `${representanteId}/${analiseId}/${tipo.replace(/\s+/g, '_')}_${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('analise-credito').upload(nomeStorage, file, { upsert: false });
        if (upErr) throw upErr;
        const { data: urlData } = supabase.storage.from('analise-credito').getPublicUrl(nomeStorage);
        arquivos.push({ tipo, nome: file.name, url: urlData.publicUrl });
      };

      await uploadUm('DRE', anexos['DRE']);
      await uploadUm('Balanço', anexos['Balanço']);
      await uploadUm('Faturamento Anual', anexos['Faturamento Anual']);
      await uploadUm('Outro', anexos['Outro']);
      for (const f of outrosArquivos) {
        await uploadUm('Outro', f);
      }

      // 3. Atualiza a linha com os arquivos
      if (arquivos.length > 0) {
        const { error: updErr } = await supabase.from('analises_credito').update({ arquivos }).eq('id', analiseId);
        if (updErr) throw updErr;
      }

      toast.success('Solicitação de análise de crédito enviada com sucesso!');
      onSalvou();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao enviar a análise.';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  const SimNao = ({ value, onChange }: { value: string; onChange: (v: 'sim' | 'nao') => void }) => (
    <div className="flex gap-2">
      <Button
        type="button" variant={value === 'sim' ? 'default' : 'outline'} size="sm"
        onClick={() => onChange('sim')}
        className={cn('flex-1', value === 'sim' ? 'bg-emerald-500 hover:bg-emerald-600' : '')}
      >Sim</Button>
      <Button
        type="button" variant={value === 'nao' ? 'default' : 'outline'} size="sm"
        onClick={() => onChange('nao')}
        className={cn('flex-1', value === 'nao' ? 'bg-red-500 hover:bg-red-600' : '')}
      >Não</Button>
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" /> Nova análise de crédito
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-1">
          <div className="space-y-5 px-5 pb-2">
            {empresas.length === 0 ? (
              <div className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Você ainda não tem empresas cadastradas para solicitar análise.
                Cadastre um cliente primeiro na aba Clientes.
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label>Empresa <span className="text-destructive">*</span></Label>
                <Select value={empresaId} onValueChange={setEmpresaId}>
                  <SelectTrigger><SelectValue placeholder="Selecione a empresa..." /></SelectTrigger>
                  <SelectContent>
                    {empresas.map(e => (
                      <SelectItem key={e.id} value={e.id}>
                        {e.nome}{e.cidade ? ` — ${e.cidade}/${e.estado}` : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}

            {/* 1. Já visitou? */}
            <div className="space-y-1.5">
              <Label>1. Já visitou o cliente? <span className="text-destructive">*</span></Label>
              <SimNao value={visitou} onChange={v => setVisitou(v)} />
            </div>

            {/* 2. Relato da visita */}
            <div className="space-y-1.5">
              <Label>2. Conte um pouco sobre a visita</Label>
              <Textarea
                placeholder="Descreva como foi a visita, impressões, estrutura, etc..."
                rows={3} value={relato} onChange={e => setRelato(e.target.value)}
              />
            </div>

            {/* 3. Instalação */}
            <div className="space-y-1.5">
              <Label>3. Instalação própria ou alugada? <span className="text-destructive">*</span></Label>
              <Select value={instalacao} onValueChange={v => setInstalacao(v as 'propria' | 'alugada')}>
                <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="propria">Própria</SelectItem>
                  <SelectItem value="alugada">Alugada</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* 4. Conheceu por onde */}
            <div className="space-y-1.5">
              <Label>4. Conheceu o cliente por onde?</Label>
              <Input placeholder="Ex.: indicação, feira, site..." value={conheceuPor} onChange={e => setConheceuPor(e.target.value)} />
            </div>

            {/* 5. Cliente procurou? */}
            <div className="space-y-1.5">
              <Label>5. Foi o cliente quem te procurou?</Label>
              <SimNao value={clienteProcurou} onChange={v => setClienteProcurou(v)} />
            </div>

            {/* 6. Limite desejado */}
            <div className="space-y-1.5">
              <Label>6. Qual o limite que deseja liberar? (R$)</Label>
              <Input
                type="number" min="0" step="0.01" placeholder="0,00"
                value={limite} onChange={e => setLimite(e.target.value)}
              />
            </div>

            {/* 7. Condição de pagamento */}
            <div className="space-y-1.5">
              <Label>7. Qual a condição de pagamento desejada?</Label>
              <Input placeholder="Ex.: 7/14/21/28/35" value={condicao} onChange={e => setCondicao(e.target.value)} />
            </div>

            {/* 8. Pedido provisionado */}
            <div className="space-y-1.5">
              <Label>8. Tem pedido provisionado?</Label>
              <SimNao value={pedidoProv} onChange={v => setPedidoProv(v)} />
            </div>

            {/* 9. Empresas fornecedoras */}
            <div className="space-y-1.5">
              <Label>9. Alguma empresa conhecida que fornece para ele?</Label>
              <Input placeholder="Ex.: Embalagens XYZ, Plásticos ABC..." value={fornecedoras} onChange={e => setFornecedoras(e.target.value)} />
            </div>

            {/* Anexos */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center gap-2 pt-2">
                <FileUp className="w-4 h-4 text-primary" />
                <p className="text-sm font-medium text-foreground">Documentos</p>
              </div>
              <p className="text-xs text-muted-foreground -mt-1">
                Anexe os documentos do cliente. PDF, imagens, planilhas ou Word. Máximo 15MB por arquivo.
              </p>

              {/* Slots nomeados */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(['DRE', 'Balanço', 'Faturamento Anual'] as TipoAnexo[]).map(tipo => (
                  <AnexoSlot key={tipo} label={tipo} file={anexos[tipo]} onFile={f => handleFile(tipo, f)} />
                ))}
              </div>

              {/* Outro (slot único + múltiplos) */}
              <AnexoSlot label="Outro documento" file={anexos['Outro']} onFile={f => handleFile('Outro', f)} />

              {outrosArquivos.length > 0 && (
                <div className="space-y-2">
                  {outrosArquivos.map((f, i) => (
                    <div key={i} className="flex items-center gap-2 p-2.5 border rounded-lg bg-muted/50">
                      <Paperclip className="w-4 h-4 text-muted-foreground shrink-0" />
                      <span className="text-sm truncate flex-1">{f.name}</span>
                      <button onClick={() => setOutrosArquivos(prev => prev.filter((_, idx) => idx !== i))} className="text-muted-foreground hover:text-foreground">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 p-2.5 border border-dashed rounded-lg cursor-pointer hover:bg-muted/30 transition-colors">
                <Upload className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">Adicionar mais documentos (vários arquivos)</span>
                <input type="file" multiple className="hidden" accept="image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx" onChange={e => handleOutros(e.target.files)} />
              </label>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button className="flex-1" onClick={salvar} disabled={salvando || empresas.length === 0}>
            {salvando ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Enviando...</> : 'Enviar solicitação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// Slot de anexo individual
function AnexoSlot({ label, file, onFile }: { label: string; file: File | null; onFile: (f: File | null) => void }) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      {file ? (
        <div className="flex items-center gap-2 p-2.5 border rounded-lg bg-muted/50 mt-1.5">
          <Paperclip className="w-4 h-4 text-primary shrink-0" />
          <span className="text-sm truncate flex-1">{file.name}</span>
          <button onClick={() => onFile(null)} className="text-muted-foreground hover:text-foreground">
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <label className="flex items-center gap-2 p-2.5 border border-dashed rounded-lg cursor-pointer hover:bg-muted/30 transition-colors mt-1.5">
          <Paperclip className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Anexar</span>
          <input type="file" className="hidden" accept="image/*,.pdf,.xls,.xlsx,.csv,.doc,.docx" onChange={e => onFile(e.target.files?.[0] || null)} />
        </label>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// DETALHE (representante) — somente leitura + resposta do gestor
// ═══════════════════════════════════════════════════════════════════════════════
function DetalheAnalise({
  analise, open, onOpenChange,
}: { analise: AnaliseCredito | null; open: boolean; onOpenChange: (v: boolean) => void; }) {
  if (!analise) return null;
  const cfg = statusConfig[analise.status];
  const Icon = cfg.icon;

  const Linha = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium text-sm">{value || '—'}</p>
    </div>
  );

  const SimNaoTexto = (v: boolean | null) => v === null ? '—' : (v ? 'Sim' : 'Não');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" /> {analise.empresaNome}
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-1">
          <div className="space-y-5 px-5 pb-2">
            <div className="flex items-center gap-2">
              <Badge className={cn('gap-1', cfg.className)}>
                <Icon className={cn('w-3 h-3', analise.status === 'em_analise' && 'animate-spin')} />
                {cfg.label}
              </Badge>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <CalendarRange className="w-3 h-3" /> Solicitada em {dataBr(analise.criadoEm)}
              </span>
            </div>

            {/* Resposta do gestor */}
            {(analise.status === 'aprovada' || analise.status === 'reprovada' || analise.status === 'informacoes_solicitadas') && (
              <div className={cn(
                'rounded-lg p-4 border',
                analise.status === 'aprovada' ? 'border-emerald-500/30 bg-emerald-500/5' :
                analise.status === 'reprovada' ? 'border-red-500/30 bg-red-500/5' :
                'border-violet-500/30 bg-violet-500/5'
              )}>
                <p className="text-sm font-semibold flex items-center gap-2 mb-2">
                  {analise.status === 'aprovada' && <CheckCircle2 className="w-4 h-4 text-emerald-500" />}
                  {analise.status === 'reprovada' && <XCircle className="w-4 h-4 text-red-500" />}
                  {analise.status === 'informacoes_solicitadas' && <AlertCircle className="w-4 h-4 text-violet-500" />}
                  Resposta do gestor
                  {analise.gestorNome && <span className="text-muted-foreground font-normal">· {analise.gestorNome}</span>}
                </p>
                {analise.status === 'aprovada' && analise.limiteAprovado != null && (
                  <div className="flex flex-wrap gap-4 text-sm mb-2">
                    <span><span className="text-muted-foreground">Limite aprovado: </span><strong className="text-emerald-600 dark:text-emerald-400">{formatBRL(analise.limiteAprovado)}</strong></span>
                    {analise.condicaoAprovada && <span><span className="text-muted-foreground">Condição: </span><strong>{analise.condicaoAprovada}</strong></span>}
                  </div>
                )}
                {analise.observacaoGestor && (
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{analise.observacaoGestor}</p>
                )}
                {!analise.observacaoGestor && !analise.limiteAprovado && (
                  <p className="text-sm text-muted-foreground">Sem observações adicionais.</p>
                )}
              </div>
            )}

            {/* Dados do formulário */}
            <div className="grid grid-cols-2 gap-3">
              <Linha label="Já visitou o cliente?" value={SimNaoTexto(analise.visitouCliente)} />
              <Linha label="Instalação" value={analise.tipoInstalacao === 'propria' ? 'Própria' : analise.tipoInstalacao === 'alugada' ? 'Alugada' : '—'} />
              <Linha label="Cliente te procurou?" value={SimNaoTexto(analise.clienteProcurou)} />
              <Linha label="Pedido provisionado?" value={SimNaoTexto(analise.pedidoProvisionado)} />
              <Linha label="Limite desejado" value={analise.limiteDesejado > 0 ? formatBRL(analise.limiteDesejado) : '—'} />
              <Linha label="Condição desejada" value={analise.condicaoPagamento} />
            </div>

            {analise.relatoVisita && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Sobre a visita</p>
                <p className="text-sm bg-muted rounded-lg p-3 whitespace-pre-wrap">{analise.relatoVisita}</p>
              </div>
            )}

            {analise.conheceuPor && <Linha label="Conheceu o cliente por onde?" value={analise.conheceuPor} />}
            {analise.empresasFornecedoras && <Linha label="Empresas fornecedoras conhecidas" value={analise.empresasFornecedoras} />}

            {/* Anexos */}
            {analise.arquivos.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                  <Paperclip className="w-3.5 h-3.5" /> Documentos anexados
                </p>
                <div className="space-y-2">
                  {analise.arquivos.map((arq, i) => (
                    <a
                      key={i} href={arq.url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 p-2.5 border rounded-lg hover:border-primary/40 hover:bg-muted/30 transition-colors group"
                    >
                      <FileText className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{arq.nome}</p>
                        <p className="text-xs text-muted-foreground">{arq.tipo}</p>
                      </div>
                      <Eye className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// AVALIAÇÃO (gestor)
// ═══════════════════════════════════════════════════════════════════════════════
function ReviewAnalise({
  analise, open, onOpenChange, gestorId, gestorNome, onSalvou,
}: {
  analise: AnaliseCredito | null; open: boolean; onOpenChange: (v: boolean) => void;
  gestorId: string; gestorNome: string; onSalvou: () => void;
}) {
  const [status, setStatus] = useState<AnaliseCreditoStatus>('pendente');
  const [limite, setLimite] = useState('');
  const [condicao, setCondicao] = useState('');
  const [observacao, setObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (analise) {
      setStatus(analise.status === 'aprovada' || analise.status === 'reprovada' ? analise.status : 'em_analise');
      setLimite(analise.limiteAprovado != null ? String(analise.limiteAprovado) : '');
      setCondicao(analise.condicaoAprovada || '');
      setObservacao(analise.observacaoGestor || '');
    }
  }, [analise]);

  if (!analise) return null;

  const salvar = async () => {
    if (!analise) return;
    setSalvando(true);
    try {
      const limiteNum = limite ? parseFloat(limite.replace(/\./g, '').replace(',', '.')) : null;
      const payload: Record<string, unknown> = {
        status,
        gestor_id: gestorId,
        gestor_nome: gestorNome,
        observacao_gestor: observacao || null,
        condicao_aprovada: condicao || null,
        limite_aprovado: status === 'aprovada' ? limiteNum : null,
      };
      const { error } = await supabase.from('analises_credito').update(payload).eq('id', analise.id);
      if (error) throw error;
      toast.success('Avaliação registrada com sucesso!');
      onSalvou();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar avaliação.';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  const Linha = ({ label, value }: { label: string; value: React.ReactNode }) => (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="font-medium text-sm">{value || '—'}</p>
    </div>
  );
  const SimNaoTexto = (v: boolean | null) => v === null ? '—' : (v ? 'Sim' : 'Não');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-primary" /> Avaliar análise de crédito
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-1">
          <div className="space-y-4 px-5 pb-2">
            {/* Solicitante + empresa */}
            <div className="rounded-lg border p-3 bg-muted/30">
              <div className="flex items-center gap-2 mb-2">
                <Building2 className="w-4 h-4 text-primary" />
                <p className="font-semibold text-sm">{analise.empresaNome}</p>
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <Eye className="w-3 h-3" /> Solicitante: {analise.representanteNome || '—'} · {dataBr(analise.criadoEm)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Linha label="Já visitou o cliente?" value={SimNaoTexto(analise.visitouCliente)} />
              <Linha label="Instalação" value={analise.tipoInstalacao === 'propria' ? 'Própria' : analise.tipoInstalacao === 'alugada' ? 'Alugada' : '—'} />
              <Linha label="Cliente te procurou?" value={SimNaoTexto(analise.clienteProcurou)} />
              <Linha label="Pedido provisionado?" value={SimNaoTexto(analise.pedidoProvisionado)} />
              <Linha label="Limite desejado" value={analise.limiteDesejado > 0 ? formatBRL(analise.limiteDesejado) : '—'} />
              <Linha label="Condição desejada" value={analise.condicaoPagamento} />
            </div>

            {analise.relatoVisita && (
              <div>
                <p className="text-xs text-muted-foreground mb-1">Sobre a visita</p>
                <p className="text-sm bg-muted rounded-lg p-3 whitespace-pre-wrap">{analise.relatoVisita}</p>
              </div>
            )}
            {analise.conheceuPor && <Linha label="Conheceu por onde" value={analise.conheceuPor} />}
            {analise.empresasFornecedoras && <Linha label="Empresas fornecedoras" value={analise.empresasFornecedoras} />}

            {analise.arquivos.length > 0 && (
              <div>
                <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1">
                  <Paperclip className="w-3.5 h-3.5" /> Documentos ({analise.arquivos.length})
                </p>
                <div className="space-y-2">
                  {analise.arquivos.map((arq, i) => (
                    <a key={i} href={arq.url} target="_blank" rel="noreferrer"
                      className="flex items-center gap-2 p-2.5 border rounded-lg hover:border-primary/40 hover:bg-muted/30 transition-colors group">
                      <FileText className="w-4 h-4 text-primary shrink-0" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">{arq.nome}</p>
                        <p className="text-xs text-muted-foreground">{arq.tipo}</p>
                      </div>
                      <Eye className="w-4 h-4 text-muted-foreground group-hover:text-primary" />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Decisão */}
            <div className="space-y-3 pt-3 border-t border-border">
              <p className="text-sm font-medium flex items-center gap-2"><Filter className="w-4 h-4 text-primary" /> Decisão</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {(['em_analise', 'aprovada', 'reprovada', 'informacoes_solicitadas'] as AnaliseCreditoStatus[]).map(s => {
                  const cfg = statusConfig[s];
                  const Icon = cfg.icon;
                  return (
                    <button key={s} type="button"
                      onClick={() => setStatus(s)}
                      className={cn(
                        'flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-all justify-center',
                        status === s ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/20'
                      )}>
                      <Icon className={cn('w-3.5 h-3.5', s === 'em_analise' && status === s && 'animate-spin')} />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>

              {status === 'aprovada' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Limite aprovado (R$)</Label>
                    <Input type="number" min="0" step="0.01" placeholder="0,00" value={limite} onChange={e => setLimite(e.target.value)} />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Condição aprovada</Label>
                    <Input placeholder="Ex.: 7/14/21/28" value={condicao} onChange={e => setCondicao(e.target.value)} />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>Observações para o representante</Label>
                <Textarea rows={3} placeholder={status === 'informacoes_solicitadas' ? 'Descreva quais informações/documentos faltam...' : 'Observações sobre a decisão...'}
                  value={observacao} onChange={e => setObservacao(e.target.value)} />
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button className="flex-1" onClick={salvar} disabled={salvando}>
            {salvando ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</> : 'Salvar avaliação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}