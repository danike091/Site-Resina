import { useState, useRef, useEffect } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import {
  Target, Users, ShoppingCart, BarChart3,
  LogOut, Menu, X, Bell, ChevronRight, MapPin,
  Clock, AlertTriangle, Building2, CalendarClock, BookOpen,
  Umbrella, FileText, CircleDollarSign, Telescope
} from 'lucide-react';
import GastosModal from '@/components/GastosModal';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';

const navItems = [
  { path: '/', label: 'Metas', icon: Target, roles: ['vendedor', 'gestor'] },
  { path: '/leads', label: 'Leads', icon: Users, roles: ['vendedor', 'gestor'] },
  { path: '/vendas', label: 'Vendas', icon: ShoppingCart, roles: ['vendedor', 'gestor'] },
  { path: '/visitas', label: 'Visitas', icon: MapPin, roles: ['vendedor', 'gestor'] },
  { path: '/gestao', label: 'Gestão', icon: BarChart3, roles: ['gestor'] },
  { path: '/pedidos', label: 'Gerador de Pedidos', icon: FileText, roles: ['vendedor', 'gestor'] },
  { path: '/prospeccao', label: 'Prospecção', icon: Telescope, roles: ['vendedor', 'gestor'] },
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
          className="fixed inset-0 bg-foreground/40 backdrop-blur-sm z-20 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={cn(
        "fixed lg:relative z-30 h-full flex flex-col bg-sidebar border-r border-sidebar-border transition-transform duration-300",
        "w-[260px] shrink-0",
        sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
      )}>
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-5 h-16 border-b border-sidebar-border">
          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-primary">
            <span className="text-primary-foreground font-bold text-sm">BR</span>
          </div>
          <div className="flex flex-col leading-none">
            <p className="text-sidebar-foreground font-bold text-[15px] tracking-tight">BlueResin</p>
            <p className="text-sidebar-foreground/45 text-[11px] mt-0.5">CRM Comercial</p>
          </div>
          <button
            className="ml-auto lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User info */}
        <div className="px-3 pt-4">
          <div className="flex items-center gap-2.5 px-2.5 py-2.5 rounded-xl border border-sidebar-border bg-sidebar-accent/40">
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shrink-0">
              <span className="text-primary-foreground font-semibold text-xs">
                {currentUser?.name.charAt(0)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sidebar-foreground text-[13px] font-semibold truncate leading-tight">{currentUser?.name}</p>
              <span className={cn("text-[10px] px-1.5 py-0.5 rounded-md font-medium mt-0.5 inline-block", roleBadgeColor)}>
                {roleLabel}
              </span>
            </div>
            <button
              title="Registrar gasto"
              onClick={() => setGastosOpen(true)}
              className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg text-sidebar-foreground/50 hover:text-sidebar-accent-foreground hover:bg-sidebar-accent transition-colors"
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
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-0.5 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
            Menu
          </p>
          {filteredNav.map(item => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) => cn(
                "group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground"
              )}
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-[3px] rounded-full bg-sidebar-primary" />
                  )}
                  <item.icon className={cn("w-4 h-4 shrink-0 transition-colors", isActive ? "text-sidebar-primary" : "text-sidebar-foreground/50 group-hover:text-sidebar-foreground/80")} />
                  <span className="flex-1">{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Botão SCRIPIT */}
        <div className="px-3 pb-3">
          <NavLink
            to="/scripit"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => cn(
              "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl font-semibold text-[13px] transition-all",
              isActive
                ? "bg-emerald-500 text-white shadow-sm shadow-emerald-500/30"
                : "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white"
            )}
          >
            {() => (
              <>
                <BookOpen className="w-4 h-4 shrink-0" />
                <span className="flex-1 tracking-wide">SCRIPIT</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
              </>
            )}
          </NavLink>
        </div>

        {/* Footer */}
        <div className="px-3 py-3 border-t border-sidebar-border">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start gap-2.5 h-9 text-[13px] text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent"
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
        <header className="h-16 bg-card/70 backdrop-blur-xl border-b border-border flex items-center px-4 sm:px-6 gap-3 shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden -ml-1"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="w-5 h-5" />
          </Button>

          <div className="flex-1" />

          {pendingFollowups > 0 && (
            <div className="relative" ref={followupRef}>
              <button
                onClick={() => setFollowupOpen(o => !o)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/15 transition-colors"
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

          <div className="flex items-center gap-3 pl-2 ml-1 border-l border-border">
            <NavLink
              to="/ferias"
              title="Férias"
              className={({ isActive }) => cn(
                "w-8 h-8 rounded-lg flex items-center justify-center transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              <Umbrella className="w-4 h-4" />
            </NavLink>

            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-semibold text-xs">
                  {currentUser?.name.charAt(0)}
                </span>
              </div>
              <div className="hidden sm:block text-right leading-tight">
                <p className="text-[13px] font-semibold text-foreground">{currentUser?.name.split(' ')[0]}</p>
                <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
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
