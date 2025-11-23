# 🚀 Tile CRM - Quick Start Guide

## ⚡ Fastest Path to Running CRM

### Step 1: Apply Migrations (ONE TIME)

**Option A: Via Supabase Dashboard (Recommended)**

1. Open: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor
2. Click **"SQL Editor"** in left sidebar
3. Click **"New query"**
4. Open `MIGRATIONS_COMBINED.sql` in this project
5. **Copy the ENTIRE file** (all ~1200 lines)
6. **Paste into SQL Editor**
7. Click **"Run"** (or press Cmd/Ctrl + Enter)
8. Wait for "Success" message

**Option B: Individual Files (If combined fails)**

Apply each file from `supabase/migrations/` in order:
1. `20241123_init.sql`
2. `20241124_dashboard_leads.sql`
3. `20241125_leads_enhancements.sql`
4. `20241126_lead_detail_enhancements.sql`
5. `20241127_products_enhancements.sql`
6. `20241128_create_order_items.sql`
7. `20241128_create_order_logs.sql`
8. `20241128_create_orders.sql`
9. `20241129_create_calls.sql`
10. `20241130_reports_views.sql`
11. `20241201_settings_enhancements.sql`
12. `20241202_rls_audit_suggestions.sql` (optional - apply after testing)

### Step 2: Run Setup Script

```bash
./scripts/quick_setup.sh
```

Or manually:
```bash
# Create admin user
node scripts/create_admin_user.js

# Seed demo data
node supabase/seeds/seed_demo_data.js
```

### Step 3: Start the App

```bash
npm run dev
```

### Step 4: Login

1. Open: http://localhost:5173
2. Login with:
   - **Email**: `admin@example.com`
   - **Password**: `Admin@123`

## ✅ What You'll See

### Dashboard
- Revenue charts
- Pipeline visualization
- Top products
- Recent leads

### Leads
- List of all leads
- Create new leads
- View lead details
- Upload attachments
- Timeline of activities

### Opportunities (Kanban)
- Drag & drop between stages
- Real-time updates
- Deal amounts
- Expected close dates

### Products
- Product catalog
- Add/edit/delete products
- Image uploads
- Pricing & inventory

### Orders
- Convert opportunities to orders
- Order tracking
- Order details

### Calls & Calendar
- Log calls
- Weekly calendar view
- Call recordings (stub)

### Reports
- Revenue analytics
- Pipeline charts
- Product performance
- CSV exports

### Settings
- Profile management
- User management (admin)
- Organization settings
- Preferences

## 🎯 Verification Checklist

After setup, verify:

- [ ] Can login with admin@example.com
- [ ] Dashboard shows charts
- [ ] Can create a lead
- [ ] Can view lead detail
- [ ] Kanban board loads opportunities
- [ ] Can drag & drop in Kanban
- [ ] Can create a product
- [ ] Can upload product image
- [ ] Can convert opportunity to order
- [ ] Can create a call
- [ ] Calendar shows calls
- [ ] Reports page loads charts
- [ ] Settings pages work

## 🐛 Troubleshooting

### "Table not found" errors
→ Migrations not applied. Apply `MIGRATIONS_COMBINED.sql` in Supabase Dashboard.

### "Invalid API key"
→ Check `.env` file has correct `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`

### "RLS policy violation"
→ Apply `20241202_rls_audit_suggestions.sql` migration, or temporarily disable RLS for testing

### Seed script fails
→ Ensure migrations are applied first, then run seed script again

### Admin user can't login
→ Check user exists in Supabase Auth, and role is set to 'admin' in users table

## 📞 Support

- Check `SETUP_INSTRUCTIONS.md` for detailed setup
- Check `DEPLOYMENT.md` for deployment guide
- Check `README.md` for general documentation

---

**Ready to go!** 🎉

