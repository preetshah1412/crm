# Tile CRM

A modern, full-featured CRM system built for tile companies to manage leads, opportunities, orders, products, calls, and more.

## 🚀 Features

- **Dashboard**: Real-time KPIs, revenue charts, pipeline visualization
- **Leads Management**: Complete CRUD with timeline, attachments, and status tracking
- **Opportunities**: Kanban board view with drag-and-drop stage management
- **Products**: Catalog management with images, pricing, and inventory
- **Orders**: Order creation from opportunities with full order tracking
- **Calls & Calendar**: Call logging with weekly calendar view
- **Reports**: Analytics, charts, and CSV exports
- **Settings**: User management, preferences, organization settings (admin)
- **Authentication**: Secure auth with Supabase, role-based access control (RBAC)

## 🛠 Tech Stack

- **Frontend**: React 18, TypeScript, Vite
- **Styling**: Tailwind CSS
- **State Management**: Zustand, React Query
- **Routing**: React Router DOM
- **Backend**: Supabase (PostgreSQL, Auth, Storage, Realtime)
- **Charts**: Recharts
- **Testing**: Vitest, React Testing Library
- **Deployment**: Vercel (frontend), Supabase (backend)

## 📋 Prerequisites

- Node.js 18+ and npm
- Supabase account (https://supabase.com)
- Git

## 🏃 Quick Start

### 1. Clone and Install

```bash
git clone <repository-url>
cd crm
npm install
```

### 2. Set Up Environment Variables

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Edit `.env` and add your Supabase credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

Get these from your Supabase project dashboard: **Settings** → **API**

### 3. Set Up Supabase

#### Option A: Local Development (Supabase CLI)

```bash
# Install Supabase CLI
npm install -g supabase

# Login
supabase login

# Start local Supabase (includes PostgreSQL, Auth, Storage)
supabase start

# Link to your project (or use local)
supabase link --project-ref your-project-ref

# Run migrations
supabase db push
```

#### Option B: Remote Supabase

```bash
# Link to remote project
supabase link --project-ref your-project-ref

# Push migrations
supabase db push
```

### 4. Seed Demo Data (Optional)

```bash
# Using Node.js script (requires SUPABASE_SERVICE_ROLE_KEY in .env)
npm run seed:local

# Or using SQL seed
supabase db seed
```

### 5. Run Development Server

```bash
npm run dev
```

Open http://localhost:5173

### 6. Create Your First User

1. Go to http://localhost:5173/auth/login
2. Click "Sign up" or use Supabase dashboard to create a user
3. After signup, update the user's role in Supabase:
   - Go to **Table Editor** → `users`
   - Set `role = 'admin'` for admin access

## 📜 Available Scripts

```bash
# Development
npm run dev              # Start dev server
npm run build            # Build for production
npm run preview          # Preview production build

# Code Quality
npm run lint             # Run ESLint
npm run format           # Format code with Prettier
npm run typecheck        # TypeScript type checking

# Testing
npm run test             # Run tests
npm run test:watch       # Run tests in watch mode
npm run test:coverage    # Run tests with coverage

# Production
npm run check:build      # Verify production build succeeds

# Seeding
npm run seed:local       # Seed local database
npm run seed:remote      # Seed remote database

# CI/CD
npm run ci:smoke         # Run smoke tests
```

## 🗂 Project Structure

```
crm/
├── src/
│   ├── api/              # Supabase client configuration
│   ├── components/       # React components
│   │   ├── auth/         # Authentication components
│   │   ├── dashboard/    # Dashboard widgets
│   │   ├── leads/        # Lead management components
│   │   ├── settings/     # Settings components
│   │   └── shared/       # Shared components (ErrorBoundary, etc.)
│   ├── hooks/            # Custom React hooks
│   ├── pages/            # Page components
│   ├── types/            # TypeScript type definitions
│   ├── utils/            # Utility functions
│   └── styles/           # Global styles
├── supabase/
│   ├── migrations/       # Database migrations
│   └── seeds/            # Seed data scripts
├── scripts/              # Utility scripts
│   ├── smoke_test.sh     # Smoke testing
│   └── run_a11y_and_perf.sh  # Accessibility & performance checks
├── public/               # Static assets
└── .github/workflows/    # CI/CD workflows
```

## 🔐 Authentication & Authorization

### User Roles

- **admin**: Full access to all features, user management, organization settings
- **sales**: Access to assigned leads/opportunities, can create calls, view products

### Row Level Security (RLS)

The database uses Supabase RLS policies to enforce data access:

- Users can only access their own data (contacts, calls, tasks)
- Sales reps can access leads/opportunities assigned to them
- Admins have full access to all data
- Products and organization settings are readable by all authenticated users

See [SUPABASE_RLS_GUIDE.md](./SUPABASE_RLS_GUIDE.md) for details.

## 🧪 Testing

### Run Tests

```bash
npm test
```

### Run Smoke Tests

```bash
# Start preview server first
npm run preview

# In another terminal
./scripts/smoke_test.sh http://localhost:4173
```

### Run Accessibility & Performance Checks

```bash
# Start dev server first
npm run dev

# In another terminal
./scripts/run_a11y_and_perf.sh http://localhost:5173
```

## 🐳 Docker

### Production Build

```bash
# Build image
docker build -t tile-crm .

# Run container
docker run -p 3000:3000 \
  -e VITE_SUPABASE_URL=your-url \
  -e VITE_SUPABASE_ANON_KEY=your-key \
  tile-crm
```

### Local Development with Docker Compose

```bash
docker-compose up -d
```

See [docker-compose.yml](./docker-compose.yml) for configuration.

## 🚢 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Deploy!

See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions.

### Apply RLS Policies

After deploying, apply RLS policies to your production database:

```bash
supabase link --project-ref your-production-ref
supabase db push
```

Or run `supabase/migrations/20241202_rls_audit_suggestions.sql` manually in Supabase SQL Editor.

## 📚 Documentation

- [DEPLOYMENT.md](./DEPLOYMENT.md) - Detailed deployment guide
- [SUPABASE_RLS_GUIDE.md](./SUPABASE_RLS_GUIDE.md) - RLS policies documentation
- [.env.example](./.env.example) - Environment variables template

## 🔧 Configuration

### Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `VITE_SUPABASE_URL` | Supabase project URL | Yes |
| `VITE_SUPABASE_ANON_KEY` | Supabase anonymous key | Yes |
| `SUPABASE_SERVICE_ROLE_KEY` | Service role key (serverless only) | No |

⚠️ **Never expose `SUPABASE_SERVICE_ROLE_KEY` in frontend code!**

### Supabase Storage Buckets

The following storage buckets are created automatically via migrations:

- `avatars` (public) - User profile pictures
- `organization-logos` (public) - Company logos
- `drawings` (private) - Project drawings
- `call-recordings` (private) - Call recordings
- `product-images` (public) - Product images

## 🐛 Troubleshooting

### "Invalid API key" errors

- Verify `.env` file has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Restart dev server after changing `.env`
- Check Supabase project is active

### RLS policy violations

- Review [SUPABASE_RLS_GUIDE.md](./SUPABASE_RLS_GUIDE.md)
- Check user roles in `users` table
- Verify policies are applied: `supabase db push`

### Build fails

- Check Node.js version: `node --version` (should be 18+)
- Clear cache: `rm -rf node_modules package-lock.json && npm install`
- Check for TypeScript errors: `npm run typecheck`

### Storage upload fails

- Verify storage bucket exists in Supabase dashboard
- Check storage policies allow uploads
- Ensure user is authenticated

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- Follow TypeScript strict mode
- Write tests for new features
- Follow existing code style
- Update documentation as needed

## 📝 License

This project is private and proprietary.

## 🙏 Acknowledgments

- [Supabase](https://supabase.com) for the amazing backend platform
- [Vercel](https://vercel.com) for seamless deployment
- [React](https://react.dev) and the React ecosystem

## 📞 Support

For issues or questions:
- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment issues
- Check [SUPABASE_RLS_GUIDE.md](./SUPABASE_RLS_GUIDE.md) for RLS issues
- Open an issue on GitHub
- Contact the maintainer

---

Built with ❤️ for tile companies
