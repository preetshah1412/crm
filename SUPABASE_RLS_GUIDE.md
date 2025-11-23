# Supabase RLS (Row Level Security) Guide

This guide explains the RLS policies implemented in Tile CRM, how to apply them, test them, and rollback if needed.

## Overview

Row Level Security (RLS) ensures that users can only access data they're authorized to see. Our policies enforce:

- **User Isolation**: Users can only access their own data (contacts, calls, tasks)
- **Assignment-Based Access**: Sales reps can access leads/opportunities assigned to them
- **Admin Override**: Admins have full access to all data
- **Public Read**: Some tables (products, organization) are readable by all authenticated users

## Policy Structure

### Role-Based Access

1. **Sales Role**: Can read/update data assigned to them or created by them
2. **Admin Role**: Full CRUD access to all tables
3. **Self-Service**: Users can always read/update their own profile and preferences

### Key Policies by Table

| Table | Read Access | Write Access |
|-------|------------|--------------|
| `users` | Own profile + Admins (all) | Own profile (limited) + Admins (all) |
| `contacts` | Own contacts + Admins (all) | Own contacts + Admins (all) |
| `leads` | Assigned leads + Admins (all) | Assigned leads + Admins (all) |
| `opportunities` | Assigned opps + Admins (all) | Assigned opps + Admins (all) |
| `products` | All authenticated users | Admins only |
| `orders` | Own orders + Related opps + Admins (all) | Own orders + Admins (all) |
| `calls` | Own calls + Admins (all) | Own calls + Admins (all) |
| `organization` | All authenticated users | Admins only |

## Applying RLS Policies

### Option 1: Via Supabase CLI (Recommended)

```bash
# Make sure you're linked to your project
supabase link --project-ref your-project-ref

# Apply the migration
supabase db push
```

### Option 2: Via Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **SQL Editor**
3. Copy the contents of `supabase/migrations/20241202_rls_audit_suggestions.sql`
4. Paste and run the SQL

### Option 3: Via psql

```bash
psql "postgresql://postgres:[password]@[host]:5432/postgres" < supabase/migrations/20241202_rls_audit_suggestions.sql
```

## Testing RLS Policies

### Test as Sales User

1. Create a test sales user via Supabase Auth
2. Sign in as that user in your app
3. Verify:
   - ✅ Can read own profile
   - ✅ Can read contacts assigned to them
   - ✅ Can read leads assigned to them
   - ✅ Cannot read other users' data
   - ✅ Cannot update products (admin only)

### Test as Admin User

1. Create a test admin user (set `role = 'admin'` in `users` table)
2. Sign in as that user
3. Verify:
   - ✅ Can read all users
   - ✅ Can read all leads/opportunities
   - ✅ Can update products
   - ✅ Can update organization settings

### Manual SQL Testing

```sql
-- Test as a specific user (replace with actual user ID)
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'user-uuid-here';

-- Try to read leads
SELECT * FROM public.leads;

-- Try to read products (should work for all authenticated)
SELECT * FROM public.products;

-- Try to update a product (should fail for non-admin)
UPDATE public.products SET price = 100 WHERE id = 'product-id';
```

## Common Issues

### Issue: "Policy violation" errors

**Cause**: RLS is enabled but no policies match the query.

**Solution**: 
1. Check if the user has the correct role
2. Verify the policy conditions match your query
3. Ensure `auth.uid()` is available (user is authenticated)

### Issue: Users can't see their own data

**Cause**: Policy condition doesn't match the data structure.

**Solution**: 
1. Check if `assigned_to` or `owner_id` matches `auth.uid()`
2. Verify the user ID in the table matches the authenticated user ID

### Issue: Admins can't access all data

**Cause**: `is_admin()` function not working correctly.

**Solution**:
```sql
-- Test the function
SELECT public.is_admin('admin-user-id-here');

-- If it returns false, check the users table
SELECT id, role FROM public.users WHERE id = 'admin-user-id-here';
```

## Rolling Back RLS Policies

### Option 1: Disable RLS (Not Recommended for Production)

```sql
-- Disable RLS on all tables (use with caution!)
ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.contacts DISABLE ROW LEVEL SECURITY;
-- ... repeat for all tables
```

### Option 2: Drop Specific Policies

```sql
-- List all policies
SELECT schemaname, tablename, policyname 
FROM pg_policies 
WHERE schemaname = 'public';

-- Drop a specific policy
DROP POLICY "Users can read own profile" ON public.users;
```

### Option 3: Create Rollback Migration

Create a new migration file that drops all policies:

```sql
-- supabase/migrations/20241202_rollback_rls.sql
DROP POLICY IF EXISTS "Users can read own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
-- ... drop all policies
```

## Best Practices

1. **Test in Development First**: Always test RLS policies in a development environment before applying to production.

2. **Use Service Role Key Carefully**: The service role key bypasses RLS. Only use it in:
   - Serverless functions/edge functions
   - Admin operations (seeding, migrations)
   - Never expose it in frontend code

3. **Monitor Policy Performance**: RLS policies can impact query performance. Use indexes on columns used in policy conditions (e.g., `assigned_to`, `owner_id`).

4. **Document Custom Policies**: If you add custom policies, document them in this guide.

5. **Regular Audits**: Periodically review RLS policies to ensure they match your business requirements.

## Debugging Queries

### Check Current User Context

```sql
-- In Supabase SQL Editor, this shows the current authenticated user
SELECT auth.uid(), auth.role();
```

### Test Policy Conditions

```sql
-- Test if a user is admin
SELECT public.is_admin(auth.uid());

-- Test if a lead is assigned to current user
SELECT id, assigned_to, assigned_to = auth.uid() as is_assigned
FROM public.leads
LIMIT 10;
```

### View All Policies

```sql
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```

## Security Notes

⚠️ **Important**: 

- RLS policies are enforced at the database level, but you should also implement authorization checks in your application code.
- Never expose the `SUPABASE_SERVICE_ROLE_KEY` in frontend code or client-side environment variables.
- Regularly rotate service role keys.
- Use the anon key for all frontend operations; use service role key only in serverless functions.

## Support

For issues or questions:
1. Check Supabase RLS documentation: https://supabase.com/docs/guides/auth/row-level-security
2. Review the migration file: `supabase/migrations/20241202_rls_audit_suggestions.sql`
3. Test policies in development before applying to production

