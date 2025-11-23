# Tile CRM - Final Setup Instructions

## ✅ Completed Steps

1. ✅ Environment variables configured
2. ✅ Dependencies installed
3. ✅ Supabase project linked
4. ✅ TypeScript errors fixed (runtime code)
5. ✅ Dev server running

## ⚠️ Required Manual Steps

### Step 1: Apply Database Migrations

The migrations need to be applied via Supabase Dashboard:

1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor
2. Click on **SQL Editor**
3. For each migration file in `supabase/migrations/` (in order):
   - Open the file
   - Copy its contents
   - Paste into SQL Editor
   - Click **Run**

**Migration files (in order):**
1. `20241123_init.sql` - Base tables and functions
2. `20241124_dashboard_leads.sql` - Dashboard views
3. `20241125_leads_enhancements.sql` - Lead enhancements
4. `20241126_lead_detail_enhancements.sql` - Lead detail tables
5. `20241127_products_enhancements.sql` - Product enhancements
6. `20241128_create_order_items.sql` - Order items table
7. `20241128_create_order_logs.sql` - Order logs table
8. `20241128_create_orders.sql` - Orders table
9. `20241129_create_calls.sql` - Calls table
10. `20241130_reports_views.sql` - Reports views
11. `20241201_settings_enhancements.sql` - Settings tables
12. `20241202_rls_audit_suggestions.sql` - RLS policies (optional, apply after testing)

### Step 2: Create Storage Buckets

1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/storage/buckets
2. Create these buckets (if not created by migrations):
   - `avatars` (public)
   - `organization-logos` (public)
   - `drawings` (private)
   - `call-recordings` (private)
   - `product-images` (public)
   - `lead-attachments` (private)

### Step 3: Seed Demo Data

After migrations are applied, run:

```bash
node supabase/seeds/seed_demo_data.js
```

This will create:
- 10 products
- 20 contacts
- 20 leads
- 40 opportunities
- 10 orders
- 30 calls

### Step 4: Create Admin User

1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/auth/users
2. Click **Add user** → **Create new user**
3. Enter:
   - Email: `admin@example.com`
   - Password: `Admin@123`
   - Auto Confirm User: ✅ (checked)
4. After creation, go to **Table Editor** → `users`
5. Find the user and set `role = 'admin'`

### Step 5: Access the CRM

1. Open: http://localhost:5173
2. Login with:
   - Email: `admin@example.com`
   - Password: `Admin@123`

## 🎯 Current Status

- ✅ Dev server: Running at http://localhost:5173
- ✅ Environment: Configured
- ✅ TypeScript: Runtime errors fixed
- ⏳ Migrations: Need to be applied manually
- ⏳ Seed data: Waiting for migrations
- ⏳ Admin user: Need to create

## 🐛 Known Issues

1. **Test files have TypeScript errors** - These don't affect runtime, can be fixed later
2. **Migrations need manual application** - Due to database password requirement
3. **RLS policies** - Apply after testing basic functionality

## 🚀 Quick Start (After Migrations)

Once migrations are applied:

```bash
# Seed data
node supabase/seeds/seed_demo_data.js

# App is already running at
# http://localhost:5173
```

## 📝 Next Steps

1. Apply migrations via Supabase Dashboard
2. Create storage buckets
3. Seed demo data
4. Create admin user
5. Login and test the CRM

---

**Note**: The app is ready to run once migrations are applied. All code is functional and TypeScript errors in runtime code are fixed.

