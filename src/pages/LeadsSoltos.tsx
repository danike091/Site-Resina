import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useApp } from '@/contexts/AppContext';
import { Lead, Material } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  Unlink, MapPin, User, Search, X, Filter, Hand, Users,
  Building2, ArrowLeftRight,
} from 'lucide-react';

const MATERIAIS: Material[] = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];

export default function LeadsSoltos() {
  const navigate = useNavigate();
  const { currentUser, data, updateLead } = useApp();
  const isAdmin = currentUser?.role === 'gestor';

  const [searchEmpresa, setSearchEmpresa] = useState('');
  const [filterMaterial, setFilterMaterial] = useState('');
  const [filterCidade, setFilterCidade] = useState('');

  // ── Pegar lead / transferir para outro vendedor ──────────────────────────────
  const [pegarOpen, setPegarOpen] = useState(false);
  const [leadPegar, setLeadPegar] = useState<Lead | null>(null);
  const [destinoId, setDestinoId] = useState(''); // vazio = pegar para mim

  const vendedores = data.users.filter(u => u.role === 'vendedor' || u.role === 'gestor');

  const cidadesDisponiveis = useMemo(
    () => Array.from(new Set(data.leads.map(l => l.cidade?.trim()).filter(Boolean))).sort() as string[],
    [data.leads],
  );

  const leadsSoltos = useMemo(() => {
    return data.leads
      .filter(l => l.solto)
      .filter(l => {
        if (searchEmpresa.trim() && !l.empresa.toLowerCase().includes(searchEmpresa.toLowerCase())) return false;
        if (filterMaterial && !l.materiais.includes(filterMaterial as Material)) return false;
        if (filterCidade && l.cidade?.trim().toLowerCase() !== filterCidade.toLowerCase()) return false;
        return true;
      })
      .sort((a, b) => (a.atualizadoEm < b.atualizadoEm ? 1 : -1));
  }, [data.leads, searchEmpresa, filterMaterial, filterCidade]);

  const nomeUsuario = (id: string) =>
    data.users.find(u => u.id === id)?.name || '—';

  const abrirPegar = (lead: Lead) => {
    setLeadPegar(lead);
    setDestinoId(isAdmin ? '' : currentUser?.id || '');
    setPegarOpen(true);
  };

  const confirmarPegar = () => {
    if (!leadPegar) return;
    const alvo = isAdmin ? (destinoId || currentUser?.id || '') : (currentUser?.id || '');
    if (!alvo) {
      toast.error('Não foi possível identificar o vendedor de destino.');
      return;
    }
    const paraMim = alvo === currentUser?.id;
    updateLead(leadPegar.id, { solto: false, responsavelId: alvo });
    toast.success(
      paraMim ? 'Lead pego! Ele voltou para o seu pipeline.' : `Lead enviado para ${nomeUsuario(alvo)}.`,
      { description: `"${leadPegar.empresa}" saiu da área de Leads Soltos.` },
    );
    setPegarOpen(false);
    setLeadPegar(null);
    setDestinoId('');
    if (paraMim) navigate('/leads');
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-6 py-4 border-b border-border bg-card shrink-0 space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Unlink className="w-5 h-5 text-amber-500" />
              Leads Soltos
            </h1>
            <p className="text-muted-foreground text-xs mt-0.5">
              {leadsSoltos.length} lead{leadsSoltos.length !== 1 ? 's' : ''} solto{leadsSoltos.length !== 1 ? 's' : ''} disponíve{leadsSoltos.length !== 1 ? 'is' : 'l'} — qualquer vendedor pode pegar
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={() => navigate('/leads')}>
            Ver meu pipeline
          </Button>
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

          {(searchEmpresa || filterMaterial || filterCidade) && (
            <button
              onClick={() => { setSearchEmpresa(''); setFilterMaterial(''); setFilterCidade(''); }}
              className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-2 py-1 rounded-lg border border-border hover:bg-muted"
            >
              <X className="w-3 h-3" /> Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Lista de leads soltos */}
      <div className="flex-1 overflow-y-auto p-4">
        {leadsSoltos.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center py-16 px-4">
            <div className="flex items-center justify-center w-14 h-14 rounded-full bg-amber-100 dark:bg-amber-900/30 mb-4">
              <Unlink className="w-7 h-7 text-amber-500" />
            </div>
            <p className="text-sm font-medium text-foreground">Nenhum lead solto por aqui</p>
            <p className="text-xs text-muted-foreground mt-1 max-w-xs">
              Quando alguém solta um lead do pipeline dele, ele aparece aqui para qualquer vendedor pegar.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {leadsSoltos.map(lead => {
              const soltoPor = nomeUsuario(lead.responsavelId);
              return (
                <div
                  key={lead.id}
                  className="group rounded-xl p-3.5 border border-amber-300 dark:border-amber-700/60 bg-amber-50/60 dark:bg-amber-950/20 hover:shadow-md transition-all flex flex-col"
                >
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                      <p className="text-sm font-semibold text-foreground truncate">{lead.empresa}</p>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 shrink-0">
                      <Unlink className="w-3 h-3" /> Solto
                    </span>
                  </div>

                  {lead.comprador && (
                    <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                      <User className="w-3 h-3" />{lead.comprador}
                    </p>
                  )}
                  <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3" />{lead.cidade}/{lead.estado}
                  </p>

                  {lead.materiais.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {lead.materiais.slice(0, 3).map(m => (
                        <span key={m} className="text-xs px-1.5 py-0.5 rounded bg-primary/10 text-primary">{m}</span>
                      ))}
                      {lead.materiais.length > 3 && (
                        <span className="text-xs text-muted-foreground">+{lead.materiais.length - 3}</span>
                      )}
                    </div>
                  )}

                  {lead.volumeEstimado > 0 && (
                    <p className="text-xs text-primary font-medium mt-1.5">
                      {(lead.volumeEstimado / 1000).toFixed(1)}t/mês estimado
                    </p>
                  )}

                  <p className="text-xs text-muted-foreground mt-2 flex items-center gap-1">
                    <Users className="w-3 h-3" /> Solto por {soltoPor}
                  </p>

                  <Button
                    size="sm"
                    className="mt-3 w-full"
                    onClick={() => abrirPegar(lead)}
                  >
                    <Hand className="w-4 h-4 mr-1.5" /> Pegar lead
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dialog — Pegar lead */}
      <Dialog open={pegarOpen} onOpenChange={setPegarOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Hand className="w-5 h-5 text-primary" />
              Pegar lead
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <p className="text-muted-foreground">
              {isAdmin
                ? <>Escolha quem vai ficar com <strong className="text-foreground">{leadPegar?.empresa}</strong>. O lead volta ao pipeline e sai daqui.</>
                : <>Você vai pegar <strong className="text-foreground">{leadPegar?.empresa}</strong>. Ele volta para o seu pipeline e sai da área de Leads Soltos.</>}
            </p>
            {isAdmin && (
              <Select value={destinoId || 'none'} onValueChange={v => setDestinoId(v === 'none' ? '' : v)}>
                <SelectTrigger><SelectValue placeholder="Selecionar vendedor" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">Selecionar vendedor</SelectItem>
                  {vendedores.map(u => (
                    <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setPegarOpen(false)}>Cancelar</Button>
            <Button onClick={confirmarPegar} disabled={isAdmin && !destinoId}>
              <ArrowLeftRight className="w-4 h-4 mr-1.5" />
              {isAdmin ? 'Atribuir lead' : 'Pegar lead'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
