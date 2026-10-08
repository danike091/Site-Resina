import { useState, useMemo, useEffect } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Lead, Material } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { toast } from 'sonner';
import {
  Search, Users, User, MapPin, Phone, Mail, Package,
  Building2, Star, X, ShieldCheck, Plus, Loader2, FileText,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Tipos de cliente (estágios que viraram cliente) ──────────────────────────
type ClienteEstagio = 'identificacao' | 'qualificado' | 'negociacao' | 'ativo';

const statusInfo: Record<ClienteEstagio, { label: string; className: string; dot: string }> = {
  identificacao: {
    label: 'Em identificação',
    className: 'bg-sky-100 text-sky-700 dark:bg-sky-900/40 dark:text-sky-300',
    dot: 'bg-sky-500',
  },
  qualificado: {
    label: 'Qualificado',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
    dot: 'bg-emerald-500',
  },
  negociacao: {
    label: 'Em negociação',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
    dot: 'bg-amber-500',
  },
  ativo: {
    label: 'Cliente ativo',
    className: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
    dot: 'bg-violet-500',
  },
};

function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}

function estagioDoCliente(lead: Lead): ClienteEstagio {
  if (lead.vendaFechada) return 'ativo';
  if (lead.status === 'negociacao') return 'negociacao';
  if (lead.status === 'identificacao') return 'identificacao';
  return 'qualificado';
}

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];
const ESTADOS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];

// ═══════════════════════════════════════════════════════════════════════════════
// FORMULÁRIO DE NOVO LEAD
// ═══════════════════════════════════════════════════════════════════════════════
interface NovoLeadFormProps {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onSalvo: () => void;
}

function NovoLeadForm({ open, onOpenChange, onSalvo }: NovoLeadFormProps) {
  const { addLead, currentUser } = useApp();
  const [empresa, setEmpresa] = useState('');
  const [comprador, setComprador] = useState('');
  const [telefone, setTelefone] = useState('');
  const [email, setEmail] = useState('');
  const [cidade, setCidade] = useState('');
  const [estado, setEstado] = useState('SP');
  const [cnpj, setCnpj] = useState('');
  const [materiais, setMateriais] = useState<Material[]>([]);
  const [volume, setVolume] = useState('');
  const [condicao, setCondicao] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!open) {
      setEmpresa(''); setComprador(''); setTelefone(''); setEmail('');
      setCidade(''); setEstado('SP'); setCnpj(''); setMateriais([]);
      setVolume(''); setCondicao(''); setObservacoes('');
    }
  }, [open]);

  const toggleMaterial = (m: Material) => {
    setMateriais(prev => prev.includes(m) ? prev.filter(x => x !== m) : [...prev, m]);
  };

  const salvar = async () => {
    if (!empresa.trim()) {
      toast.error('Informe o nome da empresa.');
      return;
    }
    if (!telefone.trim() && !email.trim()) {
      toast.error('Informe pelo menos um telefone ou e-mail de contato.');
      return;
    }
    setSalvando(true);
    try {
      await addLead({
        empresa: empresa.trim(),
        cidade: cidade.trim(),
        estado,
        comprador: comprador.trim(),
        telefone: telefone.trim(),
        email: email.trim(),
        cnpj: cnpj.trim(),
        materiais,
        condicaoPagamento: condicao.trim(),
        volumeEstimado: volume ? parseFloat(volume.replace(/\./g, '').replace(',', '.')) : 0,
        clienteNovo: true,
        analiseCredito: 'nao',
        observacoes: observacoes.trim(),
        ultimoContato: new Date().toISOString().split('T')[0],
        proximaAcao: '',
        dataRetorno: '',
        responsavelId: currentUser?.id || '',
        status: 'identificacao',
        emailEnviado: false,
        qualificado: false,
        vendaFechada: false,
        motivoPerda: '',
        marcadoX: false,
        motivoMarcacaoX: '',
        solto: false,
      });
      toast.success('Lead adicionado com sucesso!');
      onSalvo();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro ao salvar lead.';
      toast.error(msg);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Plus className="w-5 h-5 text-primary" /> Adicionar novo lead
          </DialogTitle>
        </DialogHeader>

        <ScrollArea className="flex-1 -mx-1">
          <div className="space-y-4 px-5 pb-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label>Empresa <span className="text-destructive">*</span></Label>
                <Input placeholder="Nome da empresa" value={empresa} onChange={e => setEmpresa(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Comprador (contato)</Label>
                <Input placeholder="Nome do contato" value={comprador} onChange={e => setComprador(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>CNPJ</Label>
                <Input placeholder="00.000.000/0000-00" value={cnpj} onChange={e => setCnpj(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Telefone</Label>
                <Input placeholder="(00) 00000-0000" value={telefone} onChange={e => setTelefone(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>E-mail</Label>
                <Input type="email" placeholder="contato@empresa.com" value={email} onChange={e => setEmail(e.target.value)} />
              </div>

              <div className="space-y-1.5">
                <Label>Cidade</Label>
                <Input placeholder="Cidade" value={cidade} onChange={e => setCidade(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Estado</Label>
                <Select value={estado} onValueChange={setEstado}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {ESTADOS.map(uf => <SelectItem key={uf} value={uf}>{uf}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label>Volume estimado/mês (kg)</Label>
                <Input type="number" min="0" placeholder="0" value={volume} onChange={e => setVolume(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Condição de pagamento</Label>
                <Input placeholder="Ex.: 7/14/21/28" value={condicao} onChange={e => setCondicao(e.target.value)} />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Materiais que compra</Label>
                <div className="flex flex-wrap gap-1.5">
                  {MATERIAIS.map(m => {
                    const ativo = materiais.includes(m);
                    return (
                      <button key={m} type="button"
                        onClick={() => toggleMaterial(m)}
                        className={cn(
                          'text-[11px] font-medium px-2.5 py-1 rounded-full border transition-colors',
                          ativo
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'border-border text-muted-foreground hover:text-foreground hover:border-foreground/30'
                        )}>
                        {m}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label>Observações</Label>
                <Textarea rows={3} placeholder="Anotações sobre o lead..." value={observacoes} onChange={e => setObservacoes(e.target.value)} />
              </div>
            </div>
          </div>
        </ScrollArea>

        <DialogFooter className="border-t border-border pt-4">
          <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)} disabled={salvando}>Cancelar</Button>
          <Button className="flex-1" onClick={salvar} disabled={salvando}>
            {salvando ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Salvando...</> : 'Adicionar lead'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Visão "Clientes" do Representante Externo ───────────────────────────────
// Coluna única, centralizada, com o portfólio de leads do representante
// (inclui leads em identificação, qualificados, em negociação e ativos).
export default function LeadsClientes() {
  const { currentUser, data } = useApp();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Lead | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const me = currentUser?.id || '';

  const clientes = useMemo(() => {
    return data.leads
      .filter(l => l.responsavelId === me)
      .filter(l => !l.marcadoX && !l.solto)
      .filter(l => l.status === 'identificacao' || l.qualificado === true || l.status === 'negociacao' || l.vendaFechada === true)
      .filter(l => !search.trim() || l.empresa.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
  }, [data.leads, me, search]);

  // Resumo por estágio
  const totais = useMemo(() => {
    const t: Record<ClienteEstagio, number> = { identificacao: 0, qualificado: 0, negociacao: 0, ativo: 0 };
    data.leads
      .filter(l => l.responsavelId === me && !l.marcadoX && !l.solto)
      .filter(l => l.status === 'identificacao' || l.qualificado || l.status === 'negociacao' || l.vendaFechada)
      .forEach(l => { t[estagioDoCliente(l)]++; });
    return t;
  }, [data.leads, me]);

  return (
    <div className="flex flex-col h-full">
      {/* Cabeçalho */}
      <div className="px-6 py-5 border-b border-border bg-card shrink-0">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground leading-tight">Clientes</h1>
              <p className="text-muted-foreground text-xs mt-0.5">
                {clientes.length} lead{clientes.length !== 1 ? 's' : ''} no seu portfólio
              </p>
            </div>
          </div>

          <Button onClick={() => setFormOpen(true)} className="gap-2">
            <Plus className="w-4 h-4" /> Novo lead
          </Button>
        </div>

        {/* Resumo por estágio */}
        <div className="hidden sm:flex items-center gap-2 mt-4 flex-wrap">
          {(['identificacao', 'qualificado', 'negociacao', 'ativo'] as ClienteEstagio[]).map(k => (
            <div key={k} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background">
              <span className={cn('w-2 h-2 rounded-full', statusInfo[k].dot)} />
              <span className="text-xs font-medium text-foreground tabular-nums">{totais[k]}</span>
              <span className="text-xs text-muted-foreground">{statusInfo[k].label}</span>
            </div>
          ))}
        </div>

        {/* Busca */}
        <div className="relative mt-4 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Buscar cliente por empresa..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Lista — coluna única, centralizada e elegante */}
      <div className="flex-1 overflow-y-auto p-6">
        {clientes.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-16">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-primary/70" />
            </div>
            <h3 className="text-base font-semibold text-foreground">
              {search.trim() ? 'Nenhum cliente encontrado' : 'Nenhum lead ainda'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              {search.trim()
                ? 'Tente buscar por outro nome de empresa.'
                : 'Clique em "Novo lead" para cadastrar a primeira empresa do seu portfólio.'}
            </p>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto space-y-3">
            {clientes.map(l => {
              const estagio = estagioDoCliente(l);
              const info = statusInfo[estagio];
              return (
                <Card
                  key={l.id}
                  className="hover:shadow-md hover:border-primary/40 transition-all cursor-pointer group"
                  onClick={() => setSelected(l)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                          <Building2 className="w-5 h-5 text-primary" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-foreground truncate">{l.empresa}</p>
                            {l.vendaFechada && (
                              <span title="Cliente ativo com venda" className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-violet-600 text-white">
                                <Star className="w-3 h-3 fill-white" /> Ativo
                              </span>
                            )}
                          </div>
                          {l.comprador && (
                            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1 truncate">
                              <User className="w-3 h-3 shrink-0" /> {l.comprador}
                            </p>
                          )}
                          {l.cidade && (
                            <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                              <MapPin className="w-3 h-3 shrink-0" /> {l.cidade}/{l.estado}
                            </p>
                          )}
                        </div>
                      </div>
                      <Badge className={cn('shrink-0', info.className)}>{info.label}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 pt-3 border-t border-border/60">
                      {l.telefone && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Phone className="w-3 h-3" /> {l.telefone}
                        </span>
                      )}
                      {l.email && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1 truncate max-w-[200px]">
                          <Mail className="w-3 h-3 shrink-0" /> {l.email}
                        </span>
                      )}
                      {l.volumeEstimado > 0 && (
                        <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto">
                          <Package className="w-3 h-3" /> {formatKg(l.volumeEstimado)}/mês
                        </span>
                      )}
                    </div>

                    {l.materiais.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-3">
                        {l.materiais.slice(0, 5).map(m => (
                          <span key={m} className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                            {m}
                          </span>
                        ))}
                        {l.materiais.length > 5 && (
                          <span className="text-[10px] text-muted-foreground">+{l.materiais.length - 5}</span>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Formulário de novo lead */}
      <NovoLeadForm open={formOpen} onOpenChange={setFormOpen} onSalvo={() => setFormOpen(false)} />

      {/* Detalhe do cliente (somente leitura) */}
      <Dialog open={!!selected} onOpenChange={open => { if (!open) setSelected(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-primary" /> {selected?.empresa}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 pr-2">
                <div>
                  <Badge className={statusInfo[estagioDoCliente(selected)].className}>
                    {statusInfo[estagioDoCliente(selected)].label}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div><p className="text-xs text-muted-foreground">Comprador</p><p className="font-medium">{selected.comprador || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Cidade/Estado</p><p className="font-medium">{selected.cidade}/{selected.estado}</p></div>
                  <div><p className="text-xs text-muted-foreground">Telefone</p><p className="font-medium">{selected.telefone || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Email</p><p className="font-medium truncate">{selected.email || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Pagamento</p><p className="font-medium">{selected.condicaoPagamento || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Volume Est.</p><p className="font-medium">{selected.volumeEstimado > 0 ? `${selected.volumeEstimado.toLocaleString('pt-BR')} kg/mês` : '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Análise Crédito</p><p className="font-medium capitalize">{selected.analiseCredito.replace(/_/g, ' ')}</p></div>
                  <div><p className="text-xs text-muted-foreground">Tipo</p><p className="font-medium">{selected.clienteNovo ? 'Novo' : 'Base'}</p></div>
                </div>
                {selected.cnpj && (
                  <div className="flex items-center gap-2 text-sm">
                    <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                    <span className="text-muted-foreground">CNPJ:</span>
                    <span className="font-medium text-foreground">{selected.cnpj}</span>
                  </div>
                )}
                {selected.materiais.length > 0 && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1.5">Materiais</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selected.materiais.map(m => (
                        <span key={m} className="text-xs bg-primary/10 text-primary px-2 py-1 rounded-full">{m}</span>
                      ))}
                    </div>
                  </div>
                )}
                {selected.observacoes && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1"><FileText className="w-3 h-3" /> Observações</p>
                    <p className="text-sm bg-muted rounded-lg p-3 whitespace-pre-wrap">{selected.observacoes}</p>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-border">
                  <div><p className="text-xs text-muted-foreground">Último contato</p><p className="font-medium">{selected.ultimoContato || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Próxima ação</p><p className="font-medium">{selected.proximaAcao || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Data de retorno</p><p className="font-medium">{selected.dataRetorno || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Atualizado em</p><p className="font-medium">{selected.atualizadoEm || '—'}</p></div>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}