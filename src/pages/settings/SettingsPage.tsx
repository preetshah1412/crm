import { NavLink, Outlet } from 'react-router-dom';
import { User, Shield, Users, Building2, Settings as SettingsIcon } from 'lucide-react';
import clsx from 'clsx';

import { useAuth } from '@/utils/auth';

const SettingsPage = () => {
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const settingsLinks = [
    { path: '/settings/profile', label: 'Profile', icon: User },
    { path: '/settings/preferences', label: 'Preferences', icon: SettingsIcon },
    { path: '/settings/security', label: 'Security', icon: Shield },
    ...(isAdmin
      ? [
          { path: '/settings/users', label: 'Users', icon: Users },
          { path: '/settings/organization', label: 'Organization', icon: Building2 },
        ]
      : []),
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Sidebar Navigation */}
      <aside className="lg:col-span-1">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900 mb-4">Settings</h2>
          <nav className="space-y-1">
            {settingsLinks.map((link) => {
              const Icon = link.icon;
              return (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-brand-50 text-brand-700'
                        : 'text-slate-600 hover:bg-slate-50'
                    )
                  }
                >
                  <Icon className="h-4 w-4" />
                  {link.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:col-span-3">
        <Outlet />
      </main>
    </div>
  );
};

export default SettingsPage;
