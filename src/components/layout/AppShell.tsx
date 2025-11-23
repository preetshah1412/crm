import { type ReactNode, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut } from 'lucide-react';
import clsx from 'clsx';

import { useAuth, type UserRole } from '@/utils/auth';
import ToastViewport from '@/components/shared/ToastViewport';

interface NavigationItem {
  label: string;
  path: string;
  roles: UserRole[];
}

const navigation: NavigationItem[] = [
  { label: 'Dashboard', path: '/dashboard', roles: ['admin', 'sales'] },
  { label: 'Leads', path: '/leads', roles: ['admin', 'sales'] },
  { label: 'Opportunities', path: '/opportunities', roles: ['admin', 'sales'] },
  { label: 'Products', path: '/products', roles: ['admin', 'sales'] },
  { label: 'Orders', path: '/orders', roles: ['admin', 'sales'] },
  { label: 'Projects', path: '/projects', roles: ['admin', 'sales'] },
  { label: 'Calls', path: '/calls', roles: ['admin', 'sales'] },
  { label: 'Calendar', path: '/calendar', roles: ['admin', 'sales'] },
  { label: 'Reports', path: '/reports', roles: ['admin', 'sales'] },
  { label: 'Settings', path: '/settings/profile', roles: ['admin', 'sales'] },
];

interface AppShellProps {
  children?: ReactNode;
}

const AppShell = ({ children }: AppShellProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const { user, role, signOut } = useAuth();

  const allowedNavigation = navigation.filter((nav) => !role || nav.roles.includes(role));

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth/login');
  };

  return (
    <div className="flex min-h-screen bg-slate-100 text-slate-900">
      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-30 w-64 transform border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0',
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        )}
        aria-label="Primary"
      >
        <div className="flex h-16 items-center gap-2 border-b border-slate-200 px-6">
          <div className="h-10 w-10 rounded-xl bg-brand-600 text-white flex items-center justify-center font-semibold">
            TC
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">Tile CRM</p>
            <p className="text-xs text-slate-500">Sales productivity</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 p-4">
          {allowedNavigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                clsx(
                  'rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                )
              }
              onClick={() => setSidebarOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-4 shadow-sm lg:px-8">
          <button
            type="button"
            className="rounded-md border border-slate-200 p-2 text-slate-600 lg:hidden"
            aria-label="Toggle navigation"
            aria-pressed={sidebarOpen}
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
          <div className="flex flex-1 items-center justify-end gap-4">
            {user && (
              <div className="hidden text-right text-sm lg:block">
                <p className="font-semibold text-slate-800">{user.user_metadata?.name ?? user.email}</p>
                <p className="text-slate-500">{role ? role.toUpperCase() : 'Sales'}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              <LogOut className="h-4 w-4" />
              Logout
            </button>
          </div>
        </header>

        <main className="flex flex-1 flex-col gap-4 p-4 lg:p-8">
          <div className="text-sm text-slate-500">Breadcrumbs coming soon</div>
          <div className="flex-1 rounded-2xl border border-slate-200 bg-white p-6 shadow-card">
            {children ?? <Outlet />}
          </div>
        </main>
      </div>
      <ToastViewport />
    </div>
  );
};

export default AppShell;
