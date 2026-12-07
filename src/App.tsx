import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from '@/contexts/AppContext';
import { Spinner } from '@/components/ui/spinner';
import { Toaster } from '@/components/ui/sonner';
import { DiagnosticBanner } from '@/components/DiagnosticBanner';

const Layout = lazy(() => import('@/components/Layout'));
const Login = lazy(() => import('@/pages/Login'));
const Metas = lazy(() => import('@/pages/Metas'));
const Leads = lazy(() => import('@/pages/Leads'));
const Clientes = lazy(() => import('@/pages/Clientes'));
const LeadsClientes = lazy(() => import('@/pages/LeadsClientes'));
const Vendas = lazy(() => import('@/pages/Vendas'));
const Gestao = lazy(() => import('@/pages/Gestao'));
const Visitas = lazy(() => import('@/pages/Visitas'));
const Scripit = lazy(() => import('@/pages/Scripit'));
const TarefasIA = lazy(() => import('@/pages/TarefasIA'));
const GeradorPedidos = lazy(() => import('@/pages/GeradorPedidos'));
const Prospeccao = lazy(() => import('@/pages/Prospeccao'));
const LeadsSoltos = lazy(() => import('@/pages/LeadsSoltos'));
const AnaliseCredito = lazy(() => import('@/pages/AnaliseCredito'));

const PageLoader = () => (
  <div className="flex h-screen w-full items-center justify-center">
    <Spinner className="size-8 text-primary" />
  </div>
);

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

// O Representante Externo vê uma coluna única de "Clientes" no lugar do quadro de Leads.
function LeadsRoute() {
  const { currentUser } = useApp();
  return currentUser?.role === 'representante_externo' ? <LeadsClientes /> : <Leads />;
}

function AppRoutes() {
  const { currentUser } = useApp();

  return (
    <Routes>
      <Route path="/login" element={currentUser ? <Navigate to="/" replace /> : <Login />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Metas />} />
        <Route path="leads" element={<LeadsRoute />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="vendas" element={<Vendas />} />
        <Route path="visitas" element={<Visitas />} />
        <Route path="gestao" element={<Gestao />} />
        <Route path="tarefas" element={<TarefasIA />} />
        <Route path="scripit" element={<Scripit />} />
        <Route path="pedidos" element={<GeradorPedidos />} />
        <Route path="prospeccao" element={<Prospeccao />} />
        <Route path="leads-soltos" element={<LeadsSoltos />} />
        <Route path="analise-credito" element={<AnaliseCredito />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Suspense fallback={<PageLoader />}>
        <AppRoutes />
      </Suspense>
      <DiagnosticBanner />
      <Toaster richColors position="top-center" />
    </AppProvider>
  );
}
