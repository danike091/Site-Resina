import { useState, useEffect } from 'react';
import { NavLink, useNavigate, Outlet, useLocation } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import {
  Target, Users, ShoppingCart, BarChart3, Building2,
  LogOut, Menu, X, ChevronRight, MapPin,
  BookOpen, Sparkles,
  FileText, CircleDollarSign, Telescope, Unlink,
  Sun, Moon, Monitor, ShieldCheck, Package, Layers
} from 'lucide-react';
import { useTheme } from 'next-themes';
import GastosModal from '@/components/GastosModal';
import RelatorioPessoalButton from '@/components/RelatorioPessoalButton';
import { AzulPackDialog } from '@/components/AzulPackDialog';
import { PPDialog } from '@/components/PPDialog';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent, DropdownMenuRadioGroup, DropdownMenuRadioItem } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

const navSections = [
  {
    title: 'Painel',
    items: [
      { path: '/', label: 'Metas', icon: Target, roles: ['vendedor', 'gestor', 'representante_externo', 'vendedor_restrito'] },
      { path: '/gestao', label: 'Gestão', icon: BarChart3, roles: ['gestor'] },
    ],
  },
  {
    title: 'Carteira',
    items: [
      { path: '/clientes', label: 'Clientes', icon: Building2, roles: ['vendedor', 'gestor', 'representante_externo', 'vendedor_restrito'] },
      { path: '/leads', label: 'Leads', icon: Users, roles: ['vendedor', 'gestor', 'representante_externo'] },
    ],
  },
  {
    title: 'Comercial',
    items: [
      { path: '/visitas', label: 'Visitas', icon: MapPin, roles: ['vendedor', 'gestor'] },
      { path: '/vendas', label: 'Vendas', icon: ShoppingCart, roles: ['vendedor', 'gestor', 'representante_externo', 'vendedor_restrito'] },
      { path: '/pedidos', label: 'Gerador de Pedidos', icon: FileText, roles: ['vendedor', 'gestor'] },
      { path: '/analise-credito', label: 'Crédito (revisão)', icon: ShieldCheck, roles: ['gestor'] },
      { path: '/analise-credito', label: 'Análise de Crédito', icon: ShieldCheck, roles: ['representante_externo'] },
    ],
  },
];

export default function Layout() {
  const { currentUser, logout } = useApp();
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const [gastosOpen, setGastosOpen] = useState(false);
  const [relOpen, setRelOpen] = useState(false);
  const [azulPackOpen, setAzulPackOpen] = useState(false);
  const [ppOpen, setPpOpen] = useState(false);

  const visibleSections = navSections
    .map(section => ({
      title: section.title,
      items: section.items.filter(item => currentUser ? item.roles.includes(currentUser.role) : false),
    }))
    .filter(section => section.items.length > 0);

  const roleLabel =
    currentUser?.role === 'gestor' ? 'Gestor' :
    currentUser?.role === 'representante_externo' ? 'Rep. Externo' :
    currentUser?.role === 'vendedor_restrito' ? 'Vendedor' :
    'Vendedor';

  const isRepExterno = currentUser?.role === 'representante_externo';
  const isRestrito = currentUser?.role === 'vendedor_restrito';

  // Usuário restrito só pode acessar Metas, Clientes e Vendas. Qualquer outra
  // rota digitada diretamente na URL é redirecionada de volta para o início.
  const location = useLocation();
  useEffect(() => {
    if (!isRestrito) return;
    const permitidas = ['/', '/clientes', '/vendas'];
    if (!permitidas.includes(location.pathname)) {
      navigate('/', { replace: true });
    }
  }, [isRestrito, location.pathname, navigate]);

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
            <span className="text-primary-foreground font-bold text-sm">PC</span>
          </div>
          <div className="flex flex-col leading-none">
            <p className="text-sidebar-foreground font-bold text-[15px] tracking-tight">Proconnect</p>
            <p className="text-sidebar-foreground/45 text-[11px] mt-0.5">CRM Comercial</p>
          </div>
          <button
            className="ml-auto lg:hidden text-sidebar-foreground/60 hover:text-sidebar-foreground transition-colors"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {currentUser && !isRestrito && (
          <GastosModal
            open={gastosOpen}
            onClose={() => setGastosOpen(false)}
            userId={currentUser.id}
            userName={currentUser.name}
          />
        )}

        {/* Navigation */}
        <nav className="flex-1 px-3 pt-4 pb-2 space-y-10 overflow-y-auto">
          {visibleSections.map(section => (
            <div key={section.title} className="space-y-0.5">
              <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-sidebar-foreground/40">
                {section.title}
              </p>
              {section.items.map(item => (
                <NavLink
                  key={item.path + item.label}
                  to={item.path}
                  end={item.path === '/'}
                  onClick={() => setSidebarOpen(false)}
                  className={({ isActive }) => cn(
                    "group relative flex items-center gap-3 px-3 py-2 rounded-lg text-[13px] font-medium transition-all border",
                    isActive
                      ? "bg-sidebar-accent text-sidebar-accent-foreground border-sidebar-primary/60 ring-1 ring-sidebar-primary/30 shadow-sm shadow-sidebar-primary/10"
                      : "border-sidebar-border text-sidebar-foreground/65 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground hover:border-sidebar-primary/40 hover:ring-1 hover:ring-sidebar-primary/20"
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
            </div>
          ))}
        </nav>

        {/* Botão Quadro de Tarefas (IA) */}
        {!isRepExterno && !isRestrito && (
        <div className="px-3 pb-2">
          <NavLink
            to="/tarefas"
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) => cn(
              "flex items-center gap-2.5 w-full px-3 py-2.5 rounded-xl font-semibold text-[13px] transition-all",
              isActive
                ? "bg-indigo-500 text-white shadow-sm shadow-indigo-500/30"
                : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-500 hover:text-white"
            )}
          >
            {() => (
              <>
                <Sparkles className="w-4 h-4 shrink-0" />
                <span className="flex-1 tracking-wide">Quadro de Tarefas</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
              </>
            )}
          </NavLink>
        </div>
        )}

        {/* Botão SCRIPIT */}
        {!isRepExterno && !isRestrito && (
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
        )}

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

          {!isRepExterno && !isRestrito && (
            <>
          {/* Botão Azul Pack (solicitação de material) */}
          <button
            onClick={() => setAzulPackOpen(true)}
            className="group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500 hover:text-white ring-1 ring-blue-500/30"
          >
            <Package className="w-3.5 h-3.5" />
            Azul Pack
          </button>

          {/* Botão PP (quadro de clientes que usam PP) */}
          <button
            onClick={() => setPpOpen(true)}
            className="group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500 hover:text-white ring-1 ring-amber-500/30"
          >
            <Layers className="w-3.5 h-3.5" />
            PP
          </button>

          {/* Botão chamativo de Prospecção */}
          <NavLink
            to="/prospeccao"
            className={({ isActive }) => cn(
              "group relative flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all",
              isActive
                ? "bg-primary text-primary-foreground shadow-sm"
                : "bg-primary/10 text-primary hover:bg-primary/20 ring-1 ring-primary/30"
            )}
          >
            {({ isActive }) => (
              <>
                <span className="relative flex h-2 w-2">
                  {!isActive && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-60" />
                  )}
                  <span className={cn(
                    "relative inline-flex rounded-full h-2 w-2",
                    isActive ? "bg-primary-foreground" : "bg-primary"
                  )} />
                </span>
                <Telescope className="w-3.5 h-3.5" />
                Prospecção
              </>
            )}
          </NavLink>

          {/* Botão Leads Soltos */}
          <NavLink
            to="/leads-soltos"
            className={({ isActive }) => cn(
              "flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all",
              isActive
                ? "bg-amber-500 text-white shadow-sm"
                : "bg-amber-500/10 text-amber-600 dark:text-amber-400 hover:bg-amber-500/20 ring-1 ring-amber-500/30"
            )}
          >
            {() => (
              <>
                <Unlink className="w-3.5 h-3.5" />
                Leads Soltos
              </>
            )}
          </NavLink>
            </>
          )}

          {/* Botão "Ver relatório pessoal" (notificação, quando o gestor envia) */}
          {currentUser?.role === 'vendedor' && (
            <RelatorioPessoalButton externalOpen={relOpen} onExternalOpenChange={setRelOpen} />
          )}

          <div className="flex items-center gap-3 pl-2 ml-1 border-l border-border">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/40 transition-colors hover:bg-accent/50 -mr-1 pr-1">
                  <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center overflow-hidden">
                    {currentUser?.avatar ? (
                      <img src={currentUser.avatar} alt={currentUser.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-primary-foreground font-semibold text-xs">
                        {currentUser?.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <div className="hidden sm:block text-right leading-tight">
                    <p className="text-[13px] font-semibold text-foreground">{currentUser?.name.split(' ')[0]}</p>
                    <p className="text-[11px] text-muted-foreground">{roleLabel}</p>
                  </div>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{currentUser?.name}</p>
                    <p className="text-xs leading-none text-muted-foreground">{roleLabel}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {!isRestrito && (
                <DropdownMenuItem
                  className="cursor-pointer gap-2"
                  onSelect={(e) => { e.preventDefault(); setGastosOpen(true); }}
                >
                  <CircleDollarSign className="w-4 h-4" />
                  Registrar gastos
                </DropdownMenuItem>
                )}
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer gap-2">
                    {theme === 'dark' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
                    Tema
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent>
                    <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                      <DropdownMenuRadioItem value="light" className="cursor-pointer gap-2">
                        <Sun className="w-4 h-4" /> Claro
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="dark" className="cursor-pointer gap-2">
                        <Moon className="w-4 h-4" /> Escuro
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="system" className="cursor-pointer gap-2">
                        <Monitor className="w-4 h-4" /> Sistema
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
                {currentUser?.role === 'vendedor' && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      className="cursor-pointer gap-2 text-primary focus:text-primary"
                      onSelect={(e) => { e.preventDefault(); setRelOpen(true); }}
                    >
                      <FileText className="w-4 h-4" />
                      Meus relatórios
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  className="cursor-pointer gap-2 text-destructive focus:text-destructive"
                  onSelect={(e) => { e.preventDefault(); handleLogout(); }}
                >
                  <LogOut className="w-4 h-4" />
                  Sair do sistema
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>

      {/* Azul Pack — solicitação de material */}
      {currentUser && !isRepExterno && !isRestrito && (
        <AzulPackDialog open={azulPackOpen} onOpenChange={setAzulPackOpen} />
      )}

      {/* PP — quadro de clientes que usam PP */}
      {currentUser && !isRepExterno && !isRestrito && (
        <PPDialog open={ppOpen} onOpenChange={setPpOpen} />
      )}

    </div>
  );
}
