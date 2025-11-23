import { Navigate, Route, Routes } from 'react-router-dom';

import ProtectedRoute from '@/components/auth/ProtectedRoute';
import AppShell from '@/components/layout/AppShell';
import ForgotPassword from '@/pages/auth/ForgotPassword';
import Login from '@/pages/auth/Login';
import CallsPage from '@/pages/calls/CallsPage';
import CallDetail from '@/pages/calls/CallDetail';
import DashboardPage from '@/pages/dashboard/DashboardPage';
import LeadsPage from '@/pages/leads/LeadsPage';
import LeadDetail from '@/pages/leads/LeadDetail';
import OpportunitiesPage from '@/pages/opportunities/OpportunitiesPage';
import KanbanDemo from '@/pages/opportunities/KanbanDemo';
import OrdersPage from '@/pages/orders/OrdersPage';
import OrderDetail from '@/pages/orders/OrderDetail';
import ProductsPage from '@/pages/products/ProductsPage';
import ProductDetail from '@/pages/products/ProductDetail';
import CalendarPage from '@/pages/calls/CalendarPage';
import ProjectsPage from '@/pages/projects/ProjectsPage';
import ReportsPage from '@/pages/reports/ReportsPage';
import SettingsPage from '@/pages/settings/SettingsPage';
import ProfileSettingsPage from '@/pages/settings/ProfileSettingsPage';
import AccountSecurityPage from '@/pages/settings/AccountSecurityPage';
import PreferencesPage from '@/pages/settings/PreferencesPage';
import AdminUsersPage from '@/pages/settings/AdminUsersPage';
import OrganizationSettingsPage from '@/pages/settings/OrganizationSettingsPage';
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
        <Route path="/leads/:id" element={<LeadDetail />} />
        <Route path="/opportunities" element={<OpportunitiesPage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/orders" element={<OrdersPage />} />
        <Route path="/orders/:id" element={<OrderDetail />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/calls" element={<CallsPage />} />
        <Route path="/calls/:id" element={<CallDetail />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/reports" element={<ReportsPage />} />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="profile" replace />} />
              <Route path="profile" element={<ProfileSettingsPage />} />
              <Route path="preferences" element={<PreferencesPage />} />
              <Route path="security" element={<AccountSecurityPage />} />
              <Route
                path="users"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <AdminUsersPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="organization"
                element={
                  <ProtectedRoute requiredRole="admin">
                    <OrganizationSettingsPage />
                  </ProtectedRoute>
                }
              />
            </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default App;
