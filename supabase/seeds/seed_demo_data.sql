-- Seed demo data for Tile CRM
-- This file can be run via: supabase db seed or psql

-- Note: Users should be created via Supabase Auth API first, then this seed will link to them
-- For local development, you can create users manually or use the Node.js seed script

-- Insert demo users (assuming auth.users entries exist)
-- In production, create users via Supabase Auth API first, then run this seed

-- Demo Products
INSERT INTO public.products (sku, name, size, finish, price, stock, created_by)
VALUES
  ('TILE-001', 'Premium Ceramic Tile', '12x12', 'Matte', 45.00, 500, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-002', 'Porcelain Floor Tile', '24x24', 'Glossy', 85.00, 300, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-003', 'Mosaic Backsplash', '2x2', 'Metallic', 120.00, 200, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-004', 'Natural Stone Tile', '18x18', 'Polished', 150.00, 150, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-005', 'Bathroom Wall Tile', '6x12', 'Satin', 35.00, 600, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-006', 'Outdoor Patio Tile', '16x16', 'Textured', 55.00, 400, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-007', 'Glass Mosaic', '1x1', 'Transparent', 200.00, 100, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-008', 'Subway Tile', '3x6', 'Glossy', 25.00, 800, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-009', 'Hexagon Tile', '4x4', 'Matte', 40.00, 350, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1)),
  ('TILE-010', 'Large Format Tile', '36x36', 'Polished', 180.00, 80, (SELECT id FROM public.users WHERE role = 'admin' LIMIT 1))
ON CONFLICT (sku) DO NOTHING;

-- Demo Contacts
DO $$
DECLARE
  admin_user_id uuid;
  sales_user_id uuid;
  contact_ids uuid[] := ARRAY[]::uuid[];
  lead_ids uuid[] := ARRAY[]::uuid[];
  opp_ids uuid[] := ARRAY[]::uuid[];
  product_ids uuid[];
  i integer;
BEGIN
  -- Get user IDs
  SELECT id INTO admin_user_id FROM public.users WHERE role = 'admin' LIMIT 1;
  SELECT id INTO sales_user_id FROM public.users WHERE role = 'sales' LIMIT 1;
  
  -- If no users exist, exit
  IF admin_user_id IS NULL OR sales_user_id IS NULL THEN
    RAISE NOTICE 'No users found. Please create users via Supabase Auth API first.';
    RETURN;
  END IF;

  -- Get product IDs
  SELECT ARRAY_AGG(id) INTO product_ids FROM public.products LIMIT 10;

  -- Create Contacts
  INSERT INTO public.contacts (name, company, type, email, phone, city, notes, owner_id)
  VALUES
    ('John Smith', 'Smith Construction', 'customer', 'john@smithconstruction.com', '+1-555-0101', 'Mumbai', 'Prefers premium tiles', sales_user_id),
    ('Sarah Johnson', 'Johnson Homes', 'customer', 'sarah@johnsonhomes.com', '+1-555-0102', 'Delhi', 'Budget conscious', sales_user_id),
    ('Michael Chen', 'Chen Architecture', 'architect', 'michael@chenarch.com', '+1-555-0103', 'Bangalore', 'Luxury projects', admin_user_id),
    ('Emily Davis', 'Davis Builders', 'customer', 'emily@davisbuilders.com', '+1-555-0104', 'Pune', 'Bulk orders', sales_user_id),
    ('Robert Wilson', 'Wilson Design', 'architect', 'robert@wilsondesign.com', '+1-555-0105', 'Hyderabad', 'Modern aesthetic', admin_user_id),
    ('Lisa Anderson', 'Anderson Properties', 'customer', 'lisa@andersonprops.com', '+1-555-0106', 'Chennai', 'Quick turnaround', sales_user_id),
    ('David Brown', 'Brown Construction', 'customer', 'david@brownconst.com', '+1-555-0107', 'Kolkata', 'Long-term client', sales_user_id),
    ('Jennifer Taylor', 'Taylor Homes', 'customer', 'jennifer@taylorhomes.com', '+1-555-0108', 'Ahmedabad', 'Eco-friendly focus', sales_user_id),
    ('James Martinez', 'Martinez Architects', 'architect', 'james@martinezarch.com', '+1-555-0109', 'Jaipur', 'Traditional designs', admin_user_id),
    ('Amanda White', 'White Builders', 'customer', 'amanda@whitebuilders.com', '+1-555-0110', 'Surat', 'Commercial projects', sales_user_id),
    ('Christopher Lee', 'Lee Construction', 'customer', 'chris@leeconst.com', '+1-555-0111', 'Lucknow', 'Residential focus', sales_user_id),
    ('Jessica Harris', 'Harris Design Studio', 'architect', 'jessica@harrisdesign.com', '+1-555-0112', 'Nagpur', 'Minimalist style', admin_user_id),
    ('Daniel Clark', 'Clark Builders', 'customer', 'daniel@clarkbuilders.com', '+1-555-0113', 'Indore', 'Fast delivery needed', sales_user_id),
    ('Michelle Lewis', 'Lewis Properties', 'customer', 'michelle@lewisprops.com', '+1-555-0114', 'Thane', 'Premium segment', sales_user_id),
    ('Matthew Walker', 'Walker Construction', 'customer', 'matthew@walkerconst.com', '+1-555-0115', 'Bhopal', 'Mid-range projects', sales_user_id),
    ('Ashley Hall', 'Hall Architecture', 'architect', 'ashley@hallarch.com', '+1-555-0116', 'Visakhapatnam', 'Sustainable design', admin_user_id),
    ('Andrew Allen', 'Allen Builders', 'customer', 'andrew@allenbuilders.com', '+1-555-0117', 'Patna', 'Bulk purchasing', sales_user_id),
    ('Stephanie Young', 'Young Homes', 'customer', 'stephanie@younghomes.com', '+1-555-0118', 'Vadodara', 'Custom designs', sales_user_id),
    ('Kevin King', 'King Construction', 'customer', 'kevin@kingconst.com', '+1-555-0119', 'Ghaziabad', 'Timeline sensitive', sales_user_id),
    ('Nicole Wright', 'Wright Design', 'architect', 'nicole@wrightdesign.com', '+1-555-0120', 'Ludhiana', 'Contemporary style', admin_user_id)
  RETURNING id INTO contact_ids;

  -- Create Leads
  INSERT INTO public.leads (contact_id, source, status, assigned_to, created_by)
  SELECT 
    unnest(contact_ids[1:20]),
    CASE (random() * 4)::int
      WHEN 0 THEN 'website'
      WHEN 1 THEN 'referral'
      WHEN 2 THEN 'trade_show'
      ELSE 'cold_call'
    END,
    CASE (random() * 5)::int
      WHEN 0 THEN 'new'
      WHEN 1 THEN 'contacted'
      WHEN 2 THEN 'qualified'
      WHEN 3 THEN 'proposal'
      ELSE 'won'
    END,
    CASE WHEN random() > 0.3 THEN sales_user_id ELSE admin_user_id END,
    sales_user_id
  RETURNING id INTO lead_ids;

  -- Create Opportunities
  INSERT INTO public.opportunities (lead_id, title, stage, expected_close_date, total_amount, assigned_to, created_by)
  SELECT 
    unnest(lead_ids[1:40]),
    'Tile Installation Project - ' || (row_number() OVER ())::text,
    CASE (random() * 5)::int
      WHEN 0 THEN 'New'
      WHEN 1 THEN 'Contacted'
      WHEN 2 THEN 'Quote Sent'
      WHEN 3 THEN 'Negotiation'
      ELSE 'Won'
    END,
    CURRENT_DATE + (random() * 90)::int,
    (random() * 500000 + 10000)::numeric(12,2),
    CASE WHEN random() > 0.3 THEN sales_user_id ELSE admin_user_id END,
    sales_user_id
  RETURNING id INTO opp_ids;

  -- Create Opportunity Items
  FOR i IN 1..40 LOOP
    INSERT INTO public.opportunity_items (opportunity_id, product_id, qty, unit_price)
    SELECT 
      opp_ids[i],
      product_ids[1 + (random() * (array_length(product_ids, 1) - 1))::int],
      (random() * 100 + 10)::int,
      (SELECT price FROM public.products WHERE id = product_ids[1 + (random() * (array_length(product_ids, 1) - 1))::int])
    FROM generate_series(1, (random() * 3 + 1)::int);
  END LOOP;

  -- Create Orders (from won opportunities)
  INSERT INTO public.orders (opportunity_id, order_date, status, total_amount, user_id, created_by)
  SELECT 
    o.id,
    o.expected_close_date,
    CASE (random() * 3)::int
      WHEN 0 THEN 'draft'
      WHEN 1 THEN 'confirmed'
      ELSE 'shipped'
    END,
    o.total_amount,
    o.assigned_to,
    o.created_by
  FROM public.opportunities o
  WHERE o.stage = 'Won'
  LIMIT 10;

  -- Create Calls (last 30 days)
  INSERT INTO public.calls (user_id, lead_id, opportunity_id, title, datetime, duration_seconds, type, direction, notes)
  SELECT 
    CASE WHEN random() > 0.5 THEN sales_user_id ELSE admin_user_id END,
    CASE WHEN random() > 0.3 THEN unnest(lead_ids[1:20]) ELSE NULL END,
    CASE WHEN random() > 0.5 THEN unnest(opp_ids[1:40]) ELSE NULL END,
    CASE 
      WHEN random() > 0.5 THEN 'Follow-up call'
      ELSE 'Initial consultation'
    END,
    CURRENT_TIMESTAMP - (random() * 30)::int * INTERVAL '1 day' - (random() * 23)::int * INTERVAL '1 hour',
    (random() * 1800 + 60)::int,
    CASE WHEN random() > 0.7 THEN 'meeting' ELSE 'call' END,
    CASE WHEN random() > 0.5 THEN 'outbound' ELSE 'inbound' END,
    'Demo call notes - ' || (row_number() OVER ())::text
  FROM generate_series(1, 30);

  RAISE NOTICE 'Seed data inserted successfully!';
END $$;

