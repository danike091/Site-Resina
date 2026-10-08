import { useState, useMemo } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Lead } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Search, Users, User, MapPin, Phone, Mail, Package,
  Building2, Star, X, ShieldCheck,
} from 'lucide-react';
import { cn } from '@/lib/utils';

// ─── Tipos de cliente (estágios que viraram cliente) ──────────────────────────
type ClienteEstagio = 'qualificado' | 'negociacao' | 'ativo';

const statusInfo: Record<ClienteEstagio, { label: string; className: string }> = {
  qualificado: {
    label: 'Qualificado',
    className: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  },
  negociacao: {
    label: 'Em negociação',
    className: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  },
  ativo: {
    label: 'Cliente ativo',
    className: 'bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300',
  },
};

function formatKg(v: number) {
  if (v >= 1000) return `${(v / 1000).toFixed(1)}t`;
  return `${v.toLocaleString('pt-BR')} kg`;
}

function estagioDoCliente(lead: Lead): ClienteEstagio {
  if (lead.vendaFechada) return 'ativo';
  if (lead.status === 'negociacao') return 'negociacao';
  return 'qualificado';
}

// ─── Visão "Clientes" do Representante Externo ───────────────────────────────
// Uma única coluna, centralizada e bonita, mostrando o portfólio de clientes
// do representante (leads qualificados, em negociação ou ativos).
export default function LeadsClientes() {
  const { currentUser, data } = useApp();
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Lead | null>(null);

  const me = currentUser?.id || '';

  const clientes = useMemo(() => {
    return data.leads
      .filter(l => l.responsavelId === me)
      .filter(l => !l.marcadoX && !l.solto)
      .filter(l => l.qualificado === true || l.status === 'negociacao' || l.vendaFechada === true)
      .filter(l => !search.trim() || l.empresa.toLowerCase().includes(search.toLowerCase()))
      .sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
  }, [data.leads, me, search]);

  // Resumo por estágio
  const totais = useMemo(() => {
    const t = { qualificado: 0, negociacao: 0, ativo: 0 };
    data.leads
      .filter(l => l.responsavelId === me && !l.marcadoX && !l.solto)
      .filter(l => l.qualificado || l.status === 'negociacao' || l.vendaFechada)
      .forEach(l => { t[estagioDoCliente(l)]++; });
    return t;
  }, [data.leads, me]);

  return (
    <div className="flex flex-col h-full">
      {/* Cabeçalho */}
      <div className="px-6 py-5 border-b border-border bg-card shrink-0">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground leading-tight">Clientes</h1>
              <p className="text-muted-foreground text-xs mt-0.5">
                {clientes.length} cliente{clientes.length !== 1 ? 's' : ''} no seu portfólio
              </p>
            </div>
          </div>

          {/* Resumo por estágio */}
          <div className="hidden sm:flex items-center gap-2">
            {(['qualificado', 'negociacao', 'ativo'] as ClienteEstagio[]).map(k => (
              <div key={k} className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-border bg-background">
                <span className={cn('w-2 h-2 rounded-full',
                  k === 'qualificado' ? 'bg-emerald-500' :
                  k === 'negociacao' ? 'bg-amber-500' : 'bg-violet-500')} />
                <span className="text-xs font-medium text-foreground tabular-nums">{totais[k]}</span>
                <span className="text-xs text-muted-foreground">{statusInfo[k].label}</span>
              </div>
            ))}
          </div>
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
              {search.trim() ? 'Nenhum cliente encontrado' : 'Nenhum cliente ainda'}
            </h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              {search.trim()
                ? 'Tente buscar por outro nome de empresa.'
                : 'Seus clientes qualificados aparecerão aqui assim que forem atribuídos a você.'}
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
                    <p className="text-xs text-muted-foreground mb-1">Observações</p>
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
