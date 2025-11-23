# 🚀 Tile CRM - Clean Migration Setup Guide

This guide will help you set up the Tile CRM with a clean, single migration file and comprehensive seed data.

## 📋 Prerequisites

- Node.js 18+ installed
- Supabase CLI installed (`npm install -g supabase`)
- Supabase project created
- `.env.server` file with your credentials

## 🎯 Quick Setup (3 Commands)

```bash
# 1. Reset database and apply clean migration
supabase db reset

# 2. Push migration to remote (if using remote Supabase)
supabase db push

# 3. Seed demo data
node supabase/seeds/seed_demo_data.js
```

## 📝 Detailed Steps

### Step 1: Link Your Supabase Project

```bash
supabase login
supabase link --project-ref ivavqvktexwwohhpspge
```

### Step 2: Reset Database (Local)

If using local Supabase:

```bash
supabase db reset
```

This will:
- Drop all existing tables
- Apply the clean migration from `supabase/migrations/00000000000000_full_schema.sql`
- Create all tables, views, functions, triggers, and RLS policies

### Step 3: Push to Remote (If Using Remote Supabase)

If you're using a remote Supabase project:

```bash
supabase db push
```

**Note**: If you get password errors, you may need to apply the migration manually via Supabase Dashboard:
1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor
2. Click "SQL Editor"
3. Copy contents of `supabase/migrations/00000000000000_full_schema.sql`
4. Paste and run

### Step 4: Seed Demo Data

```bash
node supabase/seeds/seed_demo_data.js
```

This will create:
- ✅ 2 admin users
- ✅ 3 sales users
- ✅ 20 leads with contacts
- ✅ 10 opportunities
- ✅ 10 products
- ✅ 5 orders with order items
- ✅ 10 calls
- ✅ 3 projects

### Step 5: Start the App

```bash
npm run dev
```

Then open: http://localhost:5173

## 🔑 Default Login Credentials

After seeding, you can login with:

**Admin:**
- Email: `admin@example.com`
- Password: `Admin@123`

**Sales:**
- Email: `sales1@example.com`
- Password: `Sales@123`

## ✅ What's Included in the Migration

### Tables
- ✅ `users` - User profiles linked to auth.users
- ✅ `contacts` - Customer and architect contacts
- ✅ `leads` - Sales leads
- ✅ `lead_attachments` - File attachments for leads
- ✅ `lead_projects` - Lead-project relationships
- ✅ `opportunities` - Sales opportunities
- ✅ `opportunity_items` - Products in opportunities
- ✅ `products` - Product catalog
- ✅ `orders` - Customer orders
- ✅ `order_items` - Items in orders
- ✅ `order_logs` - Order history
- ✅ `calls` - Call and meeting logs
- ✅ `call_logs` - Legacy call logs (for compatibility)
- ✅ `tasks` - Task management
- ✅ `projects` - Project tracking
- ✅ `architecture_firms` - Architecture firm directory
- ✅ `organization` - Organization settings
- ✅ `user_preferences` - User preferences

### Views
- ✅ `dashboard_monthly_revenue_view` - Monthly revenue for dashboard
- ✅ `dashboard_pipeline_view` - Pipeline stages for dashboard
- ✅ `dashboard_top_products_view` - Top products for dashboard
- ✅ `revenue_monthly_view` - Revenue reports
- ✅ `pipeline_stage_view` - Pipeline reports
- ✅ `product_performance_view` - Product performance
- ✅ `lead_funnel_view` - Lead conversion funnel
- ✅ `user_activity_view` - User activity metrics
- ✅ `calls_summary_view` - Call summaries
- ✅ `lead_call_logs_view` - Lead timeline helper
- ✅ `call_calendar_view` - Calendar view for calls

### Storage Buckets
- ✅ `product-images` - Product images (public)
- ✅ `lead-attachments` - Lead file attachments (private)
- ✅ `order-documents` - Order documents (private)
- ✅ `call-recordings` - Call recordings (private)
- ✅ `drawings` - Project drawings (private)
- ✅ `avatars` - User avatars (public)
- ✅ `organization-logos` - Organization logos (public)

### RLS Policies
- ✅ Complete RLS policies for all tables
- ✅ Admin full access
- ✅ Sales users can only access their own data
- ✅ Proper isolation and security

### Functions & Triggers
- ✅ `handle_updated_at()` - Auto-update timestamps
- ✅ `is_admin()` - Check if user is admin
- ✅ `create_profile_for_auth()` - Auto-create user profiles
- ✅ Triggers for all tables with `updated_at` fields

## 🐛 Troubleshooting

### Migration Fails

If `supabase db push` fails with password errors:

1. **Apply manually via Dashboard:**
   - Go to Supabase Dashboard → SQL Editor
   - Copy `supabase/migrations/00000000000000_full_schema.sql`
   - Paste and run

2. **Check your `.env.server` file:**
   ```env
   SUPABASE_URL=https://ivavqvktexwwohhpspge.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
   ```

### Seed Data Fails

If seed script fails:

1. **Check users exist:**
   - The script creates users automatically
   - If it fails, check Supabase Auth dashboard

2. **Check RLS policies:**
   - Make sure RLS is enabled but policies allow service role
   - Service role key bypasses RLS

3. **Check console output:**
   - The script shows detailed error messages
   - Look for specific table/column errors

### App Doesn't Load

1. **Check migrations applied:**
   ```bash
   # Check if tables exist
   supabase db diff
   ```

2. **Check environment variables:**
   - `.env` file has `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   - `.env.server` has `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`

3. **Check browser console:**
   - Look for Supabase connection errors
   - Check for missing table errors

## 🎉 Success!

Once everything is set up, you should see:

- ✅ Dashboard with revenue charts
- ✅ Leads list with 20 leads
- ✅ Opportunities Kanban with 10 opportunities
- ✅ Products catalog with 10 products
- ✅ Orders list with 5 orders
- ✅ Calls & Calendar with 10 calls
- ✅ Reports with charts and data
- ✅ Settings with user management

## 📚 Next Steps

1. **Customize seed data:**
   - Edit `supabase/seeds/seed_demo_data.js`
   - Add your own products, contacts, etc.

2. **Add more users:**
   - Use Supabase Auth dashboard
   - Or extend the seed script

3. **Configure organization:**
   - Go to Settings → Organization
   - Add your company details

4. **Upload product images:**
   - Go to Products
   - Upload images for each product

## 🔄 Resetting Everything

To start fresh:

```bash
# Reset database
supabase db reset

# Re-seed data
node supabase/seeds/seed_demo_data.js
```

---

**That's it!** Your CRM is now fully set up with clean migrations and realistic demo data. 🎊

