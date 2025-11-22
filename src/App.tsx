import { Navigate, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '@/components/auth/ProtectedRoute';
import AppShell from '@/components/layout/AppShell';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import Login from '@/pages/auth/Login';
import CallsPage from '@/pages/calls/CallsPage';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import LeadsPage from '@/pages/leads/LeadsPage';
import OpportunitiesPage from '@/pages/opportunities/OpportunitiesPage';
import KanbanDemo from '@/pages/opportunities/KanbanDemo';
import OrdersPage from '@/pages/orders/OrdersPage';
import ProductsPage from '@/pages/products/ProductsPage';
import ProjectsPage from '@/pages/projects/ProjectsPage';
import ReportsPage from '@/pages/reports/ReportsPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import HomeRedirect from '@/pages/HomeRedirect';

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />

      <Route path="/auth">
        <Route path="login" element={<Login />} />
        <Route path="forgot" element={<ForgotPassword />} />
      </Route>

      <Route path="/opportunities/kanban-demo" element={<KanbanDemo />} />

      <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/leads" element={<LeadsPage />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/calls" element={<CallsPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route
          path="/settings"
          element={
            <ProtectedRoute requiredRole="admin">
              <SettingsPage />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
