import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import {
  Target, Users, ShoppingCart, BarChart3,
  LogOut, Package, Menu, X, Bell, ChevronRight, MapPin,
  Clock, AlertTriangle, Building2, CalendarClock, BookOpen,
  Tag, ChevronDown, ChevronUp, Umbrella, FileText, CircleDollarSign
} from 'lucide-react';
import GastosModal from '@/components/GastosModal';
import { cn } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import { ThemeToggle } from '@/components/theme-toggle';

const MATERIAIS_LISTA = ['LINEAR', 'CONVENCIONAL', 'METALOCENO', 'INDUSTRIAL', 'ALTA', 'CRISTAL', 'LEITOSO', 'COLORIDO', 'EVA', 'PP', 'STRETCH', 'PIGMENTO', 'CANELA'];

interface PrecoSidebar {
  material: string;
  tipo: 'nacional' | 'importado';
  preco: number;
}

function PrecosSemana() {
  const [precos, setPrecos] = useState<PrecoSidebar[]>([]);
  const [publicacao, setPublicacao] = useState<string | null>(null);
  const [aberto, setAberto] = useState(true);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        const [{ data: rows }, { data: pub }] = await Promise.all([
          supabase.from('precos_semana').select('material, tipo, preco').order('material'),
          supabase.from('precos_semana_publicacao').select('publicado_em').eq('id', 1).maybeSingle(),
        ]);
        const lista: PrecoSidebar[] = [];
        MATERIAIS_LISTA.forEach(m => {
          const nac = (rows || []).find(r => r.material === m && r.tipo === 'nacional');
          const imp = (rows || []).find(r => r.material === m && r.tipo === 'importado');
          if (nac && Number(nac.preco) > 0) lista.push({ material: m, tipo: 'nacional', preco: Number(nac.preco) });
          if (imp && Number(imp.preco) > 0) lista.push({ material: m, tipo: 'importado', preco: Number(imp.preco) });
        });
        setPrecos(lista);
        if (pub?.publicado_em) setPublicacao(pub.publicado_em);
      } catch {
        // silencioso
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, []);

  const formatR = (v: number) =>
    `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const materiaisComPreco = MATERIAIS_LISTA.filter(m =>
    precos.some(p => p.material === m)
  );

  return (
    <div className="px-3 pb-3">
      <div className="rounded-xl border border-sidebar-border bg-sidebar-accent/30 overflow-hidden">
        {/* Header clicável */}
        <button
          onClick={() => setAberto(a => !a)}
          className="w-full flex items-center justify-between px-3 py-2.5 hover:bg-sidebar-accent/50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Tag className="w-3.5 h-3.5 text-sidebar-primary shrink-0" />
            <span className="text-xs font-semibold text-sidebar-foreground">Preços da Semana</span>
          </div>
          {aberto ? (
            <ChevronUp className="w-3 h-3 text-sidebar-foreground/50" />
          ) : (
            <ChevronDown className="w-3 h-3 text-sidebar-foreground/50" />
          )}
        </button>

        {aberto && (
          <div className="border-t border-sidebar-border">
            {loading ? (
              <div className="flex items-center justify-center py-3">
                <div className="w-3 h-3 border border-sidebar-primary border-t-transparent rounded-full animate-spin" />
              </div>
            ) : materiaisComPreco.length === 0 ? (
              <p className="text-xs text-sidebar-foreground/40 text-center px-3 py-3">Nenhum preço publicado</p>
            ) : (
              <div className="divide-y divide-sidebar-border/50">
                {materiaisComPreco.map(m => {
                  const nac = precos.find(p => p.material === m && p.tipo === 'nacional');
                  const imp = precos.find(p => p.material === m && p.tipo === 'importado');
                  return (
                    <div key={m} className="px-3 py-2">
                      <span className="text-xs font-semibold text-sidebar-primary block mb-1">{m}</span>
                      <div className="space-y-0.5">
                        {nac && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-sidebar-foreground/50 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-sidebar-primary/60 inline-block" />
                              Nac.
                            </span>
                            <span className="text-xs font-semibold text-sidebar-foreground">{formatR(nac.preco)}</span>
                          </div>
                        )}
                        {imp && (
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-sidebar-foreground/50 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-400/80 inline-block" />
                              Imp.
                            </span>
                            <span className="text-xs font-semibold text-amber-400">{formatR(imp.preco)}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {publicacao && (
              <div className="px-3 py-2 border-t border-sidebar-border/50">
                <p className="text-xs text-sidebar-foreground/40">
                  Atualizado em {new Date(publicacao).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

const navItems = [
  { path: '/', label: 'Metas', icon: Target, roles: ['vendedor', 'gestor'] },
  { path: '/leads', label: 'Leads', icon: Users, roles: ['vendedor', 'gestor'] },
  { path: '/vendas', label: 'Vendas', icon: ShoppingCart, roles: ['vendedor', 'gestor'] },
  { path: '/visitas', label: 'Visitas', icon: MapPin, roles: ['vendedor', 'gestor'] },
  { path: '/gestao', label: 'Gestão', icon: BarChart3, roles: ['gestor'] },
  { path: '/pedidos', label: 'Gerador de Pedidos', icon: FileText, roles: ['vendedor', 'gestor'] },
];

export default function Layout() {
  const { currentUser, logout, data } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const [followupOpen, setFollowupOpen] = useState(false);
  const followupRef = useRef<HTMLDivElement>(null);
  const [gastosOpen, setGastosOpen] = useState(false);

  const userLeads = data.leads.filter(l =>
    currentUser?.role === 'gestor' ? true : l.responsavelId === currentUser?.id
  );

  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);

  const followupsAtrasados = userLeads
    .filter(l => {
      if (!l.dataRetorno) return false;
      const d = new Date(l.dataRetorno + 'T00:00:00');
      return d <= hoje;
    })
    .map(l => {
      const d = new Date(l.dataRetorno + 'T00:00:00');
      const diffMs = hoje.getTime() - d.getTime();
      const diasAtraso = Math.floor(diffMs / (1000 * 60 * 60 * 24));
      const responsavel = data.users.find(u => u.id === l.responsavelId);
      return { ...l, diasAtraso, responsavelNome: responsavel?.name ?? '—' };
    })
    .sort((a, b) => b.diasAtraso - a.diasAtraso);

  const pendingFollowups = followupsAtrasados.length;

  // Fecha o popover ao clicar fora
  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (followupRef.current && !followupRef.current.contains(e.target as Node)) {
        setFollowupOpen(false);
      }
    }
    if (followupOpen) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [followupOpen]);

  const filteredNav = navItems.filter(item =>
    currentUser ? item.roles.includes(currentUser.role) : false
  );

  const roleLabel = currentUser?.role === 'gestor' ? 'Gestor' : 'Vendedor';

  const roleBadgeColor = currentUser?.role === 'gestor'
    ? 'bg-accent text-accent-foreground'
    : 'bg-primary/10 text-primary';

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-foreground/50 z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:relative z-30 h-full flex flex-col bg-sidebar transition-transform duration-300",
        "w-64 shrink-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-sidebar-border">
          <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-sidebar-primary">
            <Package className="w-5 h-5 text-sidebar-primary-foreground" />
          </div>
          <div>
            <p className="text-sidebar-foreground font-bold text-base leading-tight">BlueResin</p>
            <p className="text-sidebar-foreground/50 text-xs">CRM Comercial</p>
          </div>
          <button
            className="ml-auto lg:hidden text-sidebar-foreground/70"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User info */}
        <div className="px-4 py-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3 p-3 rounded-lg bg-sidebar-accent">
            <div className="w-9 h-9 rounded-full bg-sidebar-primary flex items-center justify-center shrink-0">
              <span className="text-sidebar-primary-foreground font-bold text-sm">
                {currentUser?.name.charAt(0)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sidebar-foreground text-sm font-semibold truncate">{currentUser?.name}</p>
              <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium", roleBadgeColor)}>
                {roleLabel}
              </span>
            </div>
            <button
              title="Registrar gasto"
              onClick={() => setGastosOpen(true)}
              className="shrink-0 w-7 h-7 flex items-center justify-center rounded-md text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-border transition-colors"
            >
              <CircleDollarSign className="w-4 h-4" />
            </button>
          </div>
        </div>

        {currentUser && (
          <GastosModal
            open={gastosOpen}
            onClose={() => setGastosOpen(false)}
            userId={currentUser.id}
            userName={currentUser.name}
          />
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {filteredNav.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              {({ isActive }) => (
                <>
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Preços da Semana */}
        <PrecosSemana />

        {/* Botão SCRIPIT */}
        <div className="px-3 pb-3">
          <NavLink
            to="/scripit"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => cn(
              "flex items-center gap-2.5 w-full px-3 py-3 rounded-xl font-bold text-sm transition-all relative overflow-hidden",
              isActive
                ? "bg-green-500 text-white shadow-lg shadow-green-500/40"
                : "bg-green-500/15 text-green-400 hover:bg-green-500 hover:text-white hover:shadow-lg hover:shadow-green-500/40"
            )}
          >
            {({ isActive }) => (
              <>
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="flex-1 tracking-wide">SCRIPIT</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 opacity-60" />}
              </>
            )}
          </NavLink>
        </div>

        {/* Footer */}
        <div className="px-3 py-4 border-t border-sidebar-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2 text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent"
            onClick={handleLogout}
          >
            <LogOut className="w-4 h-4" />
            Sair do sistema
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 bg-card border-b border-border flex items-center px-4 gap-3 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>

          <div className="flex-1" />

          {pendingFollowups > 0 && (
            <div className="relative" ref={followupRef}>
              <button
                onClick={() => setFollowupOpen(o => !o)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                {pendingFollowups} follow-up{pendingFollowups > 1 ? 's' : ''} atrasado{pendingFollowups > 1 ? 's' : ''}
              </button>

              {followupOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-popover border border-border rounded-xl shadow-xl z-50 overflow-hidden">
                  {/* Header */}
                  <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-destructive/5">
                    <AlertTriangle className="w-4 h-4 text-destructive shrink-0" />
                    <p className="text-sm font-semibold text-foreground">
                      {pendingFollowups} follow-up{pendingFollowups > 1 ? 's' : ''} em atraso
                    </p>
                  </div>

                  {/* Lista */}
                  <div className="max-h-80 overflow-y-auto divide-y divide-border">
                    {followupsAtrasados.map(l => (
                      <div key={l.id} className="px-4 py-3 hover:bg-muted/40 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Building2 className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                            <p className="text-sm font-semibold text-foreground truncate">{l.empresa}</p>
                          </div>
                          <span className={cn(
                            "text-xs px-1.5 py-0.5 rounded-full font-medium shrink-0",
                            l.diasAtraso === 0
                              ? "bg-yellow-400/15 text-yellow-700"
                              : l.diasAtraso <= 3
                              ? "bg-orange-400/15 text-orange-700"
                              : "bg-destructive/10 text-destructive"
                          )}>
                            {l.diasAtraso === 0 ? 'hoje' : `${l.diasAtraso}d atraso`}
                          </span>
                        </div>

                        {l.proximaAcao && (
                          <div className="flex items-start gap-1.5 mt-1.5">
                            <CalendarClock className="w-3 h-3 text-muted-foreground shrink-0 mt-0.5" />
                            <p className="text-xs text-muted-foreground leading-snug line-clamp-2">{l.proximaAcao}</p>
                          </div>
                        )}

                        <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                          {currentUser?.role === 'gestor' && (
                            <span className="flex items-center gap-1">
                              <Users className="w-3 h-3" /> {l.responsavelNome}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {new Date(l.dataRetorno + 'T00:00:00').toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <ThemeToggle />

          <div className="flex items-center gap-3">
            <NavLink
              to="/ferias"
              title="Férias"
              className={({ isActive }) => cn(
                "w-8 h-8 rounded-full flex items-center justify-center transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Umbrella className="w-4 h-4" />
            </NavLink>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-xs">
                  {currentUser?.name.charAt(0)}
                </span>
              </div>
              <div className="hidden sm:block text-right">
                <p className="text-xs font-semibold text-foreground leading-tight">{currentUser?.name.split(' ')[0]}</p>
                <p className="text-xs text-muted-foreground">{roleLabel}</p>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
