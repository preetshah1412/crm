import { useEffect } from 'react';

import AppShell from '@/components/layout/AppShell';
import OpportunitiesKanban from '@/components/kanban/OpportunitiesKanban';
import { useAuth } from '@/utils/auth';

const KanbanDemo = () => {
  const { user, setMockUser } = useAuth();

  useEffect(() => {
    if (!user) {
      setMockUser({
        id: 'demo-kanban-user',
        email: 'demo@tilecrm.com',
        name: 'Demo Admin',
        role: 'admin',
      });
    }
  }, [user, setMockUser]);

  return (
    <AppShell>
      <section className="space-y-4">
        <header>
          <h1 className="text-2xl font-semibold text-slate-900">Opportunities Kanban (Demo)</h1>
          <p className="text-sm text-slate-500">
            This read-only environment seeds a mock admin session so you can explore the pipeline without logging in.
          </p>
        </header>
        <OpportunitiesKanban />
      </section>
    </AppShell>
  );
};

export default KanbanDemo;
