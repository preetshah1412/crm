# Tile CRM Deployment Guide

This guide walks you through deploying Tile CRM to production using Vercel (frontend) and Supabase (backend).

## Prerequisites

- Node.js 18+ installed locally
- A Supabase account (https://supabase.com)
- A Vercel account (https://vercel.com)
- Git repository for your project

## Step 1: Set Up Supabase Project

### 1.1 Create Supabase Project

1. Go to https://app.supabase.com
2. Click **New Project**
3. Fill in:
   - **Name**: `tile-crm` (or your preferred name)
   - **Database Password**: Generate a strong password (save it securely!)
   - **Region**: Choose closest to your users
4. Click **Create new project**
5. Wait for project initialization (~2 minutes)

### 1.2 Get Supabase Credentials

1. In your Supabase project dashboard, go to **Settings** → **API**
2. Copy the following:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon/public key** (starts with `eyJ...`)
   - **service_role key** (⚠️ Keep this secret! Never expose in frontend)

### 1.3 Run Database Migrations

```bash
# Install Supabase CLI (if not already installed)
npm install -g supabase

# Login to Supabase
supabase login

# Link to your project
supabase link --project-ref your-project-ref

# Push all migrations
supabase db push
```

**Alternative**: Use Supabase Dashboard SQL Editor:
1. Go to **SQL Editor** in Supabase dashboard
2. Run each migration file from `supabase/migrations/` in order

### 1.4 Set Up Storage Buckets

The migrations should create storage buckets automatically. Verify in **Storage** section:

- ✅ `avatars` (public)
- ✅ `organization-logos` (public)
- ✅ `drawings` (private)
- ✅ `call-recordings` (private)
- ✅ `product-images` (public, if created)

### 1.5 Configure Storage Policies (Optional)

For public buckets, you may want to add policies:

```sql
-- Allow public read access to avatars
CREATE POLICY "Public Avatar Access"
ON storage.objects FOR SELECT
USING (bucket_id = 'avatars');

-- Allow authenticated users to upload avatars
CREATE POLICY "Authenticated Avatar Upload"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'avatars' AND auth.role() = 'authenticated');
```

Repeat for other buckets as needed.

### 1.6 Create Initial Users

**Option A: Via Supabase Dashboard**
1. Go to **Authentication** → **Users**
2. Click **Add user** → **Create new user**
3. Enter email and password
4. After creation, go to **Table Editor** → `users`
5. Update the user's `role` to `'admin'` or `'sales'`

**Option B: Via SQL**
```sql
-- Create user via Supabase Auth (use Supabase dashboard or API)
-- Then update role in users table:
UPDATE public.users SET role = 'admin' WHERE email = 'admin@example.com';
```

### 1.7 Seed Demo Data (Optional)

```bash
# Set service role key
export SUPABASE_SERVICE_ROLE_KEY=your-service-role-key

# Run seed script
npm run seed:remote
```

Or use SQL seed:
```bash
supabase db seed
```

## Step 2: Set Up Vercel Project

### 2.1 Install Vercel CLI (Optional)

```bash
npm install -g vercel
```

### 2.2 Deploy via Vercel Dashboard

1. Go to https://vercel.com
2. Click **Add New Project**
3. Import your Git repository
4. Configure:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Install Command**: `npm install`

### 2.3 Configure Environment Variables

In Vercel project settings → **Environment Variables**, add:

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

⚠️ **Do NOT add `SUPABASE_SERVICE_ROLE_KEY` here** - it should only be used in serverless functions.

### 2.4 Deploy

Click **Deploy** and wait for build to complete.

## Step 3: Configure Custom Domain (Optional)

1. In Vercel project settings → **Domains**
2. Add your custom domain
3. Follow DNS configuration instructions
4. Wait for SSL certificate provisioning

## Step 4: Set Up Serverless Functions (Optional)

For admin operations that require service role key:

### 4.1 Create Vercel Function

Create `api/admin/seed.ts`:

```typescript
import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verify admin authorization (implement your auth check)
  const authHeader = req.headers.authorization;
  if (!authHeader || authHeader !== `Bearer ${process.env.ADMIN_SECRET}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = createClient(
    process.env.VITE_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );

  // Run seed operations
  // ... seed logic here

  res.json({ success: true });
}
```

### 4.2 Add Environment Variables

In Vercel, add:
- `SUPABASE_SERVICE_ROLE_KEY` (for serverless functions only)
- `ADMIN_SECRET` (for protecting admin endpoints)

## Step 5: Apply RLS Policies

```bash
# Link to production project
supabase link --project-ref your-production-project-ref

# Push RLS migration
supabase db push
```

Or manually run `supabase/migrations/20241202_rls_audit_suggestions.sql` in Supabase SQL Editor.

**Important**: Test RLS policies in a staging environment first!

## Step 6: Post-Deployment Checklist

- [ ] Verify all environment variables are set in Vercel
- [ ] Test user authentication (login/logout)
- [ ] Test CRUD operations for each module
- [ ] Verify file uploads work (avatars, product images)
- [ ] Check that RLS policies are working (users can't access others' data)
- [ ] Test admin operations (user management, product CRUD)
- [ ] Verify API responses and error handling
- [ ] Check console for errors
- [ ] Test on mobile devices
- [ ] Verify analytics/tracking (if implemented)

## Step 7: Monitoring & Maintenance

### 7.1 Set Up Error Monitoring

Consider integrating:
- **Sentry** for error tracking
- **LogRocket** for session replay
- **Vercel Analytics** for performance monitoring

### 7.2 Database Backups

Supabase automatically backs up your database. Verify in **Settings** → **Database** → **Backups**.

### 7.3 Regular Updates

```bash
# Update dependencies
npm update

# Run tests
npm test

# Check for security vulnerabilities
npm audit

# Deploy updates
vercel --prod
```

## Troubleshooting

### Issue: "Invalid API key" errors

**Solution**: 
- Verify `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are correct
- Check that environment variables are set in Vercel
- Redeploy after adding environment variables

### Issue: CORS errors

**Solution**: 
- Check Supabase project settings → **API** → **CORS**
- Add your Vercel domain to allowed origins

### Issue: RLS policy violations

**Solution**: 
- Review `SUPABASE_RLS_GUIDE.md`
- Test policies in development first
- Check user roles in `users` table

### Issue: Storage upload fails

**Solution**: 
- Verify storage bucket exists
- Check storage policies allow uploads
- Ensure user is authenticated

### Issue: Build fails on Vercel

**Solution**: 
- Check build logs in Vercel dashboard
- Verify `package.json` scripts are correct
- Ensure all dependencies are in `package.json` (not just devDependencies for production)

## Security Best Practices

1. **Never expose service role key** in frontend code or client-side environment variables
2. **Use environment variables** for all secrets
3. **Enable RLS** on all tables
4. **Regularly rotate** API keys and passwords
5. **Use HTTPS** (Vercel provides this automatically)
6. **Implement rate limiting** (consider Vercel Edge Config or Upstash)
7. **Monitor for suspicious activity** in Supabase dashboard

## Rollback Procedure

### Rollback Database Migration

```bash
# List migrations
supabase migration list

# Rollback last migration
supabase migration repair --status reverted <migration-timestamp>
```

### Rollback Vercel Deployment

1. Go to Vercel project → **Deployments**
2. Find previous deployment
3. Click **⋯** → **Promote to Production**

## Support

For issues:
- **Supabase**: https://supabase.com/docs
- **Vercel**: https://vercel.com/docs
- **Project Issues**: Check GitHub issues or contact maintainer

## Additional Resources

- [Supabase Documentation](https://supabase.com/docs)
- [Vercel Documentation](https://vercel.com/docs)
- [RLS Guide](./SUPABASE_RLS_GUIDE.md)
- [README](./README.md)

