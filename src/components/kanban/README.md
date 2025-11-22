# Opportunities Kanban

Interactive pipeline board for the Tile CRM opportunities module. Built with React, TypeScript, TailwindCSS, React Query, Supabase realtime, and `@hello-pangea/dnd`.

## Features

- Six CRM stages (New → Lost) with drag & drop reordering
- Optimistic stage updates with rollback + toast feedback
- Realtime Supabase subscriptions keep multiple tabs in sync
- Responsively-styled cards showing KPIs (value, close date, tiles, actions)
- Fully typed data model aligned with the Supabase schema

## Required Providers / Context

Wrap the component with the same top-level providers used by the app shell:

- `QueryClientProvider` (react-query) configured with the shared query client
- `BrowserRouter` (React Router v6) for internal links/actions
- `useAuth`/Zustand store seeded with a logged-in Supabase user (see demo)
- Tailwind base styles imported once (e.g., `src/styles/index.css`)

Example setup:

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import OpportunitiesKanban from '@/components/kanban/OpportunitiesKanban';
import { useAuth } from '@/utils/auth';

const queryClient = new QueryClient();

const Pipeline = () => {
  const { setMockUser } = useAuth();

  useEffect(() => {
    setMockUser({
      id: crypto.randomUUID(),
      email: 'demo@tilecrm.com',
      name: 'Demo Admin',
      role: 'admin',
    });
  }, [setMockUser]);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <OpportunitiesKanban />
      </BrowserRouter>
    </QueryClientProvider>
  );
};
```

## Realtime + Optimistic Notes

- Dragging a card immediately updates the React Query cache for snappy UI.
- If the Supabase mutation fails, the cache is restored and a toast offers a retry.
- A Supabase channel listens for `INSERT`, `UPDATE`, and `DELETE` events on the `opportunities` table to keep the cache (and therefore the UI) current across browser tabs.

## Demo Page

Visit `/opportunities/kanban-demo` while running `npm run dev` to see the board without signing in. The demo page seeds a mock admin user via `useAuth().setMockUser()` and renders the board inside `AppShell`.

## Testing

`src/components/kanban/OpportunitiesKanban.test.tsx` contains Vitest + React Testing Library coverage for rendering, drag & drop, optimistic rollbacks, and realtime updates. Run `npm run test` to execute the suite.
