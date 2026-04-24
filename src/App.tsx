import { Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp } from '@/contexts/AppContext';
import Layout from '@/components/Layout';
import Login from '@/pages/Login';
import Metas from '@/pages/Metas';
import Leads from '@/pages/Leads';
import Vendas from '@/pages/Vendas';
import Gestao from '@/pages/Gestao';
import Visitas from '@/pages/Visitas';
import Scripit from '@/pages/Scripit';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { currentUser } = useApp();
  if (!currentUser) return <Navigate to="/login" replace />;
  return <>{children}</>;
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
        <Route path="leads" element={<Leads />} />
        <Route path="vendas" element={<Vendas />} />
        <Route path="visitas" element={<Visitas />} />
        <Route path="gestao" element={<Gestao />} />
        <Route path="scripit" element={<Scripit />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <AppProvider>
      <AppRoutes />
    </AppProvider>
  );
}
