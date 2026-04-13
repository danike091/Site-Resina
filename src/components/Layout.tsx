import { useState } from 'react';
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useApp } from '@/contexts/AppContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Target, Users, UserCheck, ShoppingCart, BarChart3,
  LogOut, Package, Menu, X, Bell, ChevronRight, Phone
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/', label: 'Metas', icon: Target, roles: ['vendedor', 'gestor', 'admin'] },
  { path: '/leads', label: 'Leads', icon: Users, roles: ['vendedor', 'gestor', 'admin'] },
  { path: '/clientes', label: 'Meus Clientes', icon: UserCheck, roles: ['vendedor', 'gestor', 'admin'] },
  { path: '/vendas', label: 'Vendas', icon: ShoppingCart, roles: ['vendedor', 'gestor', 'admin'] },
  { path: '/ligacoes', label: 'Ligações', icon: Phone, roles: ['vendedor', 'gestor', 'admin'] },
  { path: '/gestao', label: 'Gestão', icon: BarChart3, roles: ['gestor', 'admin'] },
];

export default function Layout() {
  const { currentUser, logout, data } = useApp();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const userLeads = data.leads.filter(l =>
    currentUser?.role === 'admin' || currentUser?.role === 'gestor'
      ? true
      : l.responsavelId === currentUser?.id
  );

  const pendingFollowups = userLeads.filter(l => {
    if (!l.dataRetorno) return false;
    return new Date(l.dataRetorno) <= new Date();
  }).length;

  const filteredNav = navItems.filter(item =>
    currentUser ? item.roles.includes(currentUser.role) : false
  );

  const roleLabel = currentUser?.role === 'admin' ? 'Administrador' :
    currentUser?.role === 'gestor' ? 'Gestor' : 'Vendedor';

  const roleBadgeColor = currentUser?.role === 'admin' ? 'bg-destructive/10 text-destructive' :
    currentUser?.role === 'gestor' ? 'bg-accent text-accent-foreground' :
    'bg-primary/10 text-primary';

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
            <div className="min-w-0">
              <p className="text-sidebar-foreground text-sm font-semibold truncate">{currentUser?.name}</p>
              <span className={cn("text-xs px-1.5 py-0.5 rounded font-medium", roleBadgeColor)}>
                {roleLabel}
              </span>
            </div>
          </div>
        </div>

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
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-destructive/10 text-destructive text-xs font-medium">
              <Bell className="w-3.5 h-3.5" />
              {pendingFollowups} follow-up{pendingFollowups > 1 ? 's' : ''} atrasado{pendingFollowups > 1 ? 's' : ''}
            </div>
          )}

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
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
