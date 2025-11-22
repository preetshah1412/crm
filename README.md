# Tile CRM

Modern tile company CRM built with Vite + React + TypeScript, TailwindCSS, React Router, React Query, Zustand, and Supabase.

## Getting started

```bash
npm install
npm run dev
# open http://localhost:5173

# production check
npm run check:build

# tests
npm run test
```

Make sure `.env` contains `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Supabase CLI quick links:

```bash
supabase login
supabase link --project-ref ivavqvktexwwohhpspge
supabase start
supabase db push
```

## App shell routes

- `/auth/login`, `/auth/forgot`
- `/dashboard`
- `/leads`
- `/opportunities`
- `/products`
- `/orders`
- `/projects`
- `/calls`
- `/reports`
- `/settings` (admin only)

Each route currently renders a typed placeholder view wired into the global layout. Auth state is managed via Supabase + Zustand, ProtectedRoute guards enforce login/roles, and the AppShell provides responsive sidebar/header scaffolding for future modules.
