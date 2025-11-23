# 🚀 Tile CRM - Remote Supabase Setup (No Docker)

Complete step-by-step instructions to set up Tile CRM using **Remote Supabase only** (no Docker).

## ✅ Prerequisites

- Node.js 18+ installed
- Supabase CLI installed: `npm install -g supabase`
- Supabase project created at: https://supabase.com
- `.env.server` file with your credentials

## 📋 Step-by-Step Setup

### Step A: Reset Remote Database (Supabase Dashboard)

1. **Open Supabase Dashboard**
   - Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor

2. **Open SQL Editor**
   - Click "SQL Editor" in the left sidebar
   - Click "New query"

3. **Run Reset Script**
   - Open `supabase/reset_remote.sql` in your project
   - Copy the **entire contents** of the file
   - Paste into the SQL Editor
   - Click "Run" (or press Cmd/Ctrl + Enter)
   - Wait for "Success" message

   **What this does:**
   - Drops `public` schema (removes all tables, views, functions)
   - Drops `storage` schema (removes all storage buckets)
   - Recreates both schemas clean
   - Grants necessary permissions

   ⚠️ **WARNING:** This deletes ALL existing data!

### Step B: Link Supabase Project (Local Terminal)

1. **Login to Supabase CLI**
   ```bash
   supabase login
   ```

2. **Link Your Project**
   ```bash
   supabase link --project-ref ivavqvktexwwohhpspge
   ```

   If you get an error, you may need to provide the database password. In that case, you can skip this step and apply the migration manually (see Step B Alternative below).

### Step C: Apply Clean Migration (Local Terminal)

**Option 1: Using Supabase CLI (Recommended)**

```bash
supabase db push
```

This will:
- Apply the migration from `supabase/migrations/00000000000000_full_schema.sql`
- Create all tables, views, functions, triggers, and RLS policies
- Create all storage buckets

**Option 2: Manual Application (If CLI Fails)**

If `supabase db push` fails with password errors:

1. Go to Supabase Dashboard → SQL Editor
2. Open `supabase/migrations/00000000000000_full_schema.sql`
3. Copy the **entire file** (all ~1300 lines)
4. Paste into SQL Editor
5. Click "Run"
6. Wait for "Success" message

### Step D: Seed Demo Data (Local Terminal)

```bash
node supabase/seeds/seed_demo_data.js
```

This will create:
- ✅ 2 admin users (admin@example.com, admin2@example.com)
- ✅ 3 sales users (sales1@example.com, sales2@example.com, sales3@example.com)
- ✅ 20 leads with contacts
- ✅ 10 opportunities
- ✅ 10 products
- ✅ 5 orders with order items
- ✅ 10 calls
- ✅ 3 projects

**Expected Output:**
```
🌱 Starting seed data insertion...

👥 Creating users...
  ✅ Created admin: admin@example.com
  ✅ Created admin: admin2@example.com
  ✅ Created sales: sales1@example.com
  ✅ Created sales: sales2@example.com
  ✅ Created sales: sales3@example.com

✅ Created 5 users

📦 Seeding products...
✅ Inserted 10 products

👥 Seeding contacts...
✅ Inserted 20 contacts

🎯 Seeding leads...
✅ Inserted 20 leads

💼 Seeding opportunities...
✅ Inserted 10 opportunities

📋 Seeding opportunity items...
✅ Inserted 25 opportunity items

📦 Seeding orders...
✅ Inserted 5 orders

📋 Seeding order items...
✅ Inserted 15 order items

📞 Seeding calls...
✅ Inserted 10 calls

🏗️  Seeding projects...
✅ Inserted 3 projects

✨ Seed data insertion completed successfully!

📊 Summary:
  - Users: 5 (2 admin, 3 sales)
  - Products: 10
  - Contacts: 20
  - Leads: 20
  - Opportunities: 10
  - Opportunity Items: 25
  - Orders: 5
  - Order Items: 15
  - Calls: 10
  - Projects: 3

🔑 Login Credentials:
  Admin: admin@example.com / Admin@123
  Sales: sales1@example.com / Sales@123
```

### Step E: Start the App (Local Terminal)

```bash
npm run dev
```

The app will start at: **http://localhost:5173**

## 🔑 Login Credentials

After seeding, login with:

**Admin:**
- Email: `admin@example.com`
- Password: `Admin@123`

**Sales:**
- Email: `sales1@example.com`
- Password: `Sales@123`

## ✅ Verify Everything Works

After logging in, verify:

1. **Dashboard** (`/dashboard`)
   - ✅ Revenue charts load
   - ✅ Pipeline visualization shows data
   - ✅ Top products list visible
   - ✅ Recent leads shown
   - ✅ Upcoming calls displayed

2. **Leads** (`/leads`)
   - ✅ List shows 20 leads
   - ✅ Can click to view lead detail
   - ✅ Can create new lead
   - ✅ Timeline shows activities

3. **Opportunities** (`/opportunities`)
   - ✅ Kanban board shows 10 opportunities
   - ✅ Can drag & drop between stages
   - ✅ Real-time updates work

4. **Products** (`/products`)
   - ✅ List shows 10 products
   - ✅ Can view product detail
   - ✅ Can create/edit products

5. **Orders** (`/orders`)
   - ✅ List shows 5 orders
   - ✅ Can view order detail
   - ✅ Order items visible

6. **Calls & Calendar** (`/calls`, `/calendar`)
   - ✅ Calls list shows 10 calls
   - ✅ Calendar view works
   - ✅ Can create new call

7. **Reports** (`/reports`)
   - ✅ Charts render with data
   - ✅ Revenue charts show data
   - ✅ Pipeline charts show data
   - ✅ CSV export works

8. **Settings** (`/settings`)
   - ✅ Profile settings work
   - ✅ User management (admin only)
   - ✅ Organization settings (admin only)

## 🐛 Troubleshooting

### Issue: `supabase db push` fails with password error

**Solution:** Apply migration manually via Supabase Dashboard (see Step C Option 2)

### Issue: Seed script fails with "table not found"

**Solution:** 
1. Make sure migration was applied successfully
2. Check Supabase Dashboard → Table Editor to verify tables exist
3. Re-run seed script: `node supabase/seeds/seed_demo_data.js`

### Issue: Seed script fails with "user already exists"

**Solution:** This is normal if you've run the script before. The script handles existing users gracefully.

### Issue: App shows "Database tables not found"

**Solution:**
1. Verify migration was applied: Check Supabase Dashboard → Table Editor
2. Check `.env` file has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Restart dev server: `npm run dev`

### Issue: Can't login

**Solution:**
1. Make sure seed script ran successfully
2. Check Supabase Dashboard → Authentication → Users
3. Verify users exist with correct emails
4. Try resetting password in Supabase Dashboard

### Issue: RLS policies blocking access

**Solution:**
1. Verify RLS policies were applied (check migration file)
2. Make sure you're logged in with a valid user
3. Check browser console for specific RLS errors

## 📁 Files Reference

- **Migration:** `supabase/migrations/00000000000000_full_schema.sql`
- **Reset Script:** `supabase/reset_remote.sql`
- **Seed Script:** `supabase/seeds/seed_demo_data.js`
- **Environment:** `.env` (frontend) and `.env.server` (backend)

## 🎉 Success!

Once everything is set up, you'll have:

- ✅ Fully functional CRM at http://localhost:5173
- ✅ All modules working (Dashboard, Leads, Opportunities, Products, Orders, Calls, Reports, Settings)
- ✅ Realistic mock data (20 leads, 10 opportunities, 10 products, 5 orders, 10 calls, 3 projects)
- ✅ 5 users ready to login (2 admin, 3 sales)
- ✅ Complete RLS security policies
- ✅ All views and charts rendering with data

## 🔄 Resetting Everything

To start fresh:

1. Run `supabase/reset_remote.sql` in Supabase Dashboard
2. Run `supabase db push` (or apply migration manually)
3. Run `node supabase/seeds/seed_demo_data.js`

---

**That's it!** Your CRM is now fully set up using Remote Supabase only (no Docker). 🎊

