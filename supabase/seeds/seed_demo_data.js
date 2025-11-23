#!/usr/bin/env node

/**
 * Seed demo data using Supabase JS client
 * 
 * ⚠️ This script uses SUPABASE_SERVICE_ROLE_KEY from .env.server
 * NEVER expose service role key in frontend code!
 * 
 * Usage:
 *   node supabase/seeds/seed_demo_data.js
 */

import { createClient } from '@supabase/supabase-js';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.server file
function loadEnvServer() {
  const envServerPath = join(__dirname, '../../.env.server');
  try {
    const envFile = readFileSync(envServerPath, 'utf-8');
    envFile.split('\n').forEach((line) => {
      if (line.trim().startsWith('#') || !line.trim()) return;
      const match = line.match(/^([^#=]+)=(.*)$/);
      if (match) {
        const key = match[1].trim();
        const value = match[2].trim().replace(/^["']|["']$/g, '');
        if (!process.env[key] && value) {
          process.env[key] = value;
        }
      }
    });
  } catch (err) {
    console.warn('⚠️  .env.server file not found. Using environment variables only.');
  }
}

loadEnvServer();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing required environment variables:');
  console.error('   SUPABASE_URL (from .env.server)');
  console.error('   SUPABASE_SERVICE_ROLE_KEY (from .env.server)');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

// Helper to create user via Auth API
async function createUser(email, password, name, role) {
  try {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, role },
    });

    if (error) {
      // Check for "User already exists" error (code 'email_exists' or message)
      if (error.code === 'email_exists' || error.message?.includes('already registered')) {
        console.log(`  ℹ️  User ${email} already exists, syncing profile...`);

        // User exists, get it
        const { data: existing } = await supabase.auth.admin.listUsers();
        const user = existing?.users.find(u => u.email === email);

        if (user) {
          // Update user metadata
          await supabase.auth.admin.updateUserById(user.id, {
            user_metadata: { name, role },
          });
          // Ensure role in public.users table (idempotent upsert)
          await supabase
            .from('users')
            .upsert({ id: user.id, email, name, role }, { onConflict: 'id' });
          return { user: { id: user.id, email } };
        }
      }
      throw error;
    }

    // Ensure role in public.users table
    if (data.user) {
      await supabase
        .from('users')
        .upsert({ id: data.user.id, email, name, role }, { onConflict: 'id' });
    }

    return data;
  } catch (err) {
    console.error(`Error creating user ${email}:`, err.message);
    throw err;
  }
}

async function seedData() {
  console.log('🌱 Starting seed data insertion...\n');

  try {
    // Step 1: Create users
    console.log('👥 Creating users...');

    const usersToCreate = [
      { email: 'admin@example.com', password: 'Admin@123', name: 'Admin User', role: 'admin' },
      { email: 'admin2@example.com', password: 'Admin@123', name: 'Secondary Admin', role: 'admin' },
      { email: 'sales1@example.com', password: 'Sales@123', name: 'John Sales', role: 'sales' },
      { email: 'sales2@example.com', password: 'Sales@123', name: 'Sarah Sales', role: 'sales' },
      { email: 'sales3@example.com', password: 'Sales@123', name: 'Mike Sales', role: 'sales' },
    ];

    let createdUsers = [];
    let manualMode = false;

    try {
      for (const userData of usersToCreate) {
        const result = await createUser(
          userData.email,
          userData.password,
          userData.name,
          userData.role
        );
        createdUsers.push({ ...userData, id: result.user.id });
        console.log(`  ✅ Created ${userData.role}: ${userData.email}`);
      }
    } catch (err) {
      console.warn('\n⚠️  Automated user creation failed (likely due to permissions or rate limits).');
      console.warn('   Switching to MANUAL USER DETECTION mode.\n');
      manualMode = true;
    }

    if (manualMode) {
      console.log('🔍 Checking for existing users...');
      const { data: existingUsers, error: listError } = await supabase.auth.admin.listUsers();

      if (listError) {
        console.error('❌ Failed to list users:', listError.message);
        console.error('   Cannot proceed without users.');
        process.exit(1);
      }

      // Map existing users to our expected roles
      createdUsers = usersToCreate.map(u => {
        const existing = existingUsers.users.find(eu => eu.email === u.email);
        if (existing) {
          return { ...u, id: existing.id };
        }
        return null;
      }).filter(Boolean);

      if (createdUsers.length < usersToCreate.length) {
        console.log('\n⚠️  MISSING USERS! Please create the following users manually in Supabase Auth:');
        usersToCreate.forEach(u => {
          const exists = createdUsers.find(cu => cu.email === u.email);
          if (!exists) {
            console.log(`   - ${u.email} (Password: ${u.password})`);
          }
        });
        console.log('\nAfter creating them, run this script again.');
        console.log('For now, we will proceed with the users found: ' + createdUsers.length);
      }

      // Upsert profiles for found users
      for (const user of createdUsers) {
        await supabase
          .from('users')
          .upsert({ id: user.id, email: user.email, name: user.name, role: user.role }, { onConflict: 'id' });
      }
    }

    if (createdUsers.length === 0) {
      console.error('❌ No users found or created. Aborting.');
      process.exit(1);
    }

    const adminUsers = createdUsers.filter(u => u.role === 'admin');
    const salesUsers = createdUsers.filter(u => u.role === 'sales');

    // Fallbacks if we don't have enough users
    const adminUser = adminUsers[0] || createdUsers[0];
    const salesUser1 = salesUsers[0] || createdUsers[0];
    const salesUser2 = salesUsers[1] || createdUsers[0];
    const salesUser3 = salesUsers[2] || createdUsers[0];

    console.log(`\n✅ Proceeding with ${createdUsers.length} users\n`);

    // Step 2: Seed Products
    console.log('📦 Seeding products...');
    const products = [
      { sku: 'TILE-001', name: 'Premium Ceramic Tile', size: '12x12', finish: 'Matte', price: 45.00, stock: 500, description: 'High-quality ceramic tile perfect for indoor use' },
      { sku: 'TILE-002', name: 'Porcelain Floor Tile', size: '24x24', finish: 'Glossy', price: 85.00, stock: 300, description: 'Durable porcelain tile for high-traffic areas' },
      { sku: 'TILE-003', name: 'Mosaic Backsplash', size: '2x2', finish: 'Metallic', price: 120.00, stock: 200, description: 'Elegant mosaic tiles for kitchen backsplashes' },
      { sku: 'TILE-004', name: 'Natural Stone Tile', size: '18x18', finish: 'Polished', price: 150.00, stock: 150, description: 'Premium natural stone with polished finish' },
      { sku: 'TILE-005', name: 'Bathroom Wall Tile', size: '6x12', finish: 'Satin', price: 35.00, stock: 600, description: 'Moisture-resistant tiles for bathrooms' },
      { sku: 'TILE-006', name: 'Outdoor Patio Tile', size: '16x16', finish: 'Textured', price: 55.00, stock: 400, description: 'Weather-resistant tiles for outdoor patios' },
      { sku: 'TILE-007', name: 'Glass Mosaic', size: '1x1', finish: 'Transparent', price: 200.00, stock: 100, description: 'Luxury glass mosaic tiles' },
      { sku: 'TILE-008', name: 'Subway Tile', size: '3x6', finish: 'Glossy', price: 25.00, stock: 800, description: 'Classic subway tile design' },
      { sku: 'TILE-009', name: 'Hexagon Tile', size: '4x4', finish: 'Matte', price: 40.00, stock: 350, description: 'Modern hexagon pattern tiles' },
      { sku: 'TILE-010', name: 'Large Format Tile', size: '36x36', finish: 'Polished', price: 180.00, stock: 80, description: 'Large format tiles for modern spaces' },
    ];

    const { data: insertedProducts, error: productsError } = await supabase
      .from('products')
      .upsert(products.map((p) => ({ ...p, created_by: adminUser.id })), { onConflict: 'sku' })
      .select();

    if (productsError) throw productsError;
    console.log(`✅ Inserted ${insertedProducts?.length || 0} products\n`);

    // Step 3: Seed Contacts
    console.log('👥 Seeding contacts...');
    const contacts = [
      { name: 'Rajesh Kumar', company: 'Kumar Construction', type: 'customer', email: 'rajesh@kumarconst.com', phone: '+91-98765-43210', city: 'Mumbai', owner_id: salesUser1.id },
      { name: 'Priya Sharma', company: 'Sharma Homes', type: 'customer', email: 'priya@sharmahomes.com', phone: '+91-98765-43211', city: 'Delhi', owner_id: salesUser1.id },
      { name: 'Amit Patel', company: 'Patel Architecture', type: 'architect', email: 'amit@patelarch.com', phone: '+91-98765-43212', city: 'Bangalore', owner_id: adminUser.id },
      { name: 'Sneha Desai', company: 'Desai Builders', type: 'customer', email: 'sneha@desaibuilders.com', phone: '+91-98765-43213', city: 'Pune', owner_id: salesUser2.id },
      { name: 'Vikram Singh', company: 'Singh Design', type: 'architect', email: 'vikram@singhdesign.com', phone: '+91-98765-43214', city: 'Hyderabad', owner_id: adminUser.id },
      { name: 'Anjali Reddy', company: 'Reddy Properties', type: 'customer', email: 'anjali@reddyprops.com', phone: '+91-98765-43215', city: 'Chennai', owner_id: salesUser2.id },
      { name: 'Rahul Mehta', company: 'Mehta Construction', type: 'customer', email: 'rahul@mehtaconst.com', phone: '+91-98765-43216', city: 'Kolkata', owner_id: salesUser3.id },
      { name: 'Kavita Nair', company: 'Nair Homes', type: 'customer', email: 'kavita@nairhomes.com', phone: '+91-98765-43217', city: 'Ahmedabad', owner_id: salesUser3.id },
      { name: 'Arjun Iyer', company: 'Iyer Architects', type: 'architect', email: 'arjun@iyerarch.com', phone: '+91-98765-43218', city: 'Jaipur', owner_id: adminUser.id },
      { name: 'Divya Joshi', company: 'Joshi Builders', type: 'customer', email: 'divya@joshibuilders.com', phone: '+91-98765-43219', city: 'Surat', owner_id: salesUser1.id },
      { name: 'Suresh Menon', company: 'Menon Construction', type: 'customer', email: 'suresh@menonconst.com', phone: '+91-98765-43220', city: 'Lucknow', owner_id: salesUser2.id },
      { name: 'Meera Krishnan', company: 'Krishnan Design Studio', type: 'architect', email: 'meera@krishnandesign.com', phone: '+91-98765-43221', city: 'Nagpur', owner_id: adminUser.id },
      { name: 'Nikhil Agarwal', company: 'Agarwal Builders', type: 'customer', email: 'nikhil@agarwalbuilders.com', phone: '+91-98765-43222', city: 'Indore', owner_id: salesUser3.id },
      { name: 'Pooja Verma', company: 'Verma Properties', type: 'customer', email: 'pooja@vermaprops.com', phone: '+91-98765-43223', city: 'Thane', owner_id: salesUser1.id },
      { name: 'Aditya Malhotra', company: 'Malhotra Construction', type: 'customer', email: 'aditya@malhotraconst.com', phone: '+91-98765-43224', city: 'Bhopal', owner_id: salesUser2.id },
      { name: 'Riya Kapoor', company: 'Kapoor Architecture', type: 'architect', email: 'riya@kapoorarch.com', phone: '+91-98765-43225', city: 'Visakhapatnam', owner_id: adminUser.id },
      { name: 'Karan Bhatia', company: 'Bhatia Builders', type: 'customer', email: 'karan@bhatiabuilders.com', phone: '+91-98765-43226', city: 'Patna', owner_id: salesUser3.id },
      { name: 'Neha Gupta', company: 'Gupta Homes', type: 'customer', email: 'neha@guptahomes.com', phone: '+91-98765-43227', city: 'Vadodara', owner_id: salesUser1.id },
      { name: 'Rohit Chawla', company: 'Chawla Construction', type: 'customer', email: 'rohit@chawlaconst.com', phone: '+91-98765-43228', city: 'Ghaziabad', owner_id: salesUser2.id },
      { name: 'Shreya Dutta', company: 'Dutta Design', type: 'architect', email: 'shreya@duttadesign.com', phone: '+91-98765-43229', city: 'Ludhiana', owner_id: adminUser.id },
    ];

    const { data: insertedContacts, error: contactsError } = await supabase
      .from('contacts')
      .upsert(contacts, { onConflict: 'email' })
      .select();

    if (contactsError) throw contactsError;
    console.log(`✅ Inserted ${insertedContacts?.length || 0} contacts\n`);

    // Step 4: Seed Leads
    console.log('🎯 Seeding leads...');
    const leadStatuses = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
    const sources = ['website', 'referral', 'trade_show', 'cold_call', 'social_media'];
    const leads = insertedContacts?.slice(0, 20).map((contact, idx) => ({
      contact_id: contact.id,
      source: sources[idx % sources.length],
      status: leadStatuses[idx % leadStatuses.length],
      assigned_to: contact.owner_id,
      created_by: contact.owner_id === adminUser.id ? adminUser.id : salesUser1.id,
      notes: idx % 3 === 0 ? `Initial contact made. Interested in ${contact.type === 'architect' ? 'commercial projects' : 'residential tiles'}.` : null,
    })) || [];

    const { data: insertedLeads, error: leadsError } = await supabase
      .from('leads')
      .insert(leads)
      .select();

    if (leadsError) throw leadsError;
    console.log(`✅ Inserted ${insertedLeads?.length || 0} leads\n`);

    // Step 5: Seed Opportunities
    console.log('💼 Seeding opportunities...');
    const stages = ['New', 'Contacted', 'Quote Sent', 'Negotiation', 'Won', 'Lost'];
    // Ensure at least 5 opportunities are "Won" so we can create orders
    const opportunities = insertedLeads?.slice(0, 10).map((lead, idx) => {
      const daysFromNow = Math.floor(Math.random() * 90) + 1;
      const closeDate = new Date();
      closeDate.setDate(closeDate.getDate() + daysFromNow);

      // First 5 should be "Won" to ensure we have orders
      const stage = idx < 5 ? 'Won' : stages[idx % stages.length];

      return {
        lead_id: lead.id,
        title: `Tile Installation Project - ${insertedContacts?.find(c => c.id === lead.contact_id)?.company || 'Client'}`,
        stage: stage,
        expected_close_date: closeDate.toISOString().split('T')[0],
        total_amount: Math.floor(Math.random() * 500000 + 50000),
        assigned_to: lead.assigned_to,
        created_by: lead.created_by,
      };
    }) || [];

    const { data: insertedOpps, error: oppsError } = await supabase
      .from('opportunities')
      .insert(opportunities)
      .select();

    if (oppsError) throw oppsError;
    console.log(`✅ Inserted ${insertedOpps?.length || 0} opportunities\n`);

    // Step 6: Seed Opportunity Items
    console.log('📋 Seeding opportunity items...');
    const oppItems = [];
    insertedOpps?.forEach((opp) => {
      const itemCount = Math.floor(Math.random() * 3) + 1;
      for (let i = 0; i < itemCount; i++) {
        const product = insertedProducts?.[Math.floor(Math.random() * insertedProducts.length)];
        if (product) {
          oppItems.push({
            opportunity_id: opp.id,
            product_id: product.id,
            qty: Math.floor(Math.random() * 200) + 50,
            unit_price: product.price,
          });
        }
      }
    });

    const { data: insertedItems, error: itemsError } = await supabase
      .from('opportunity_items')
      .insert(oppItems)
      .select();

    if (itemsError) throw itemsError;
    console.log(`✅ Inserted ${insertedItems?.length || 0} opportunity items\n`);

    // Step 7: Seed Orders (from won opportunities)
    console.log('📦 Seeding orders...');
    let wonOpps = insertedOpps?.filter((o) => o.stage === 'Won').slice(0, 5) || [];

    if (wonOpps.length === 0) {
      console.log('📝 Updating first 5 opportunities to "Won" stage for orders...');
      const firstOpps = insertedOpps?.slice(0, 5) || [];
      // Update them to "Won" stage
      for (const opp of firstOpps) {
        const { error: updateError } = await supabase
          .from('opportunities')
          .update({ stage: 'Won' })
          .eq('id', opp.id);
        if (updateError) {
          console.warn(`⚠️  Failed to update opportunity ${opp.id}:`, updateError.message);
        }
      }
      // Refresh wonOpps
      wonOpps = insertedOpps?.slice(0, 5).map(o => ({ ...o, stage: 'Won' })) || [];
    }

    const orderStatuses = ['draft', 'confirmed', 'shipped', 'completed'];
    const orders = wonOpps.slice(0, 5).map((opp) => {
      // Convert date string to ISO timestamp for timestamptz column
      const orderDate = opp.expected_close_date
        ? new Date(opp.expected_close_date).toISOString()
        : new Date().toISOString();

      return {
        opportunity_id: opp.id,
        order_date: orderDate,
        status: orderStatuses[Math.floor(Math.random() * orderStatuses.length)],
        total_amount: opp.total_amount,
        user_id: opp.assigned_to,
        created_by: opp.created_by,
        currency: 'INR',
        notes: `Order converted from opportunity ${opp.title}`,
      };
    });

    let insertedOrders = [];
    if (orders.length === 0) {
      console.warn('⚠️  No orders to create. Skipping...');
    } else {
      const { data, error: ordersError } = await supabase
        .from('orders')
        .insert(orders)
        .select();

      if (ordersError) throw ordersError;
      insertedOrders = data || [];
      console.log(`✅ Inserted ${insertedOrders.length} orders\n`);
    }

    // Step 8: Seed Order Items
    console.log('📋 Seeding order items...');
    const orderItems = [];
    if (insertedOrders && insertedOrders.length > 0) {
      insertedOrders.forEach((order) => {
        const opp = wonOpps.find(o => o.id === order.opportunity_id);
        if (opp) {
          const oppItemsForOrder = oppItems.filter(oi => oi.opportunity_id === opp.id);
          oppItemsForOrder.forEach(oppItem => {
            const product = insertedProducts?.find(p => p.id === oppItem.product_id);
            if (product) {
              orderItems.push({
                order_id: order.id,
                product_id: product.id,
                sku: product.sku,
                name: product.name,
                qty: oppItem.qty,
                unit_price: oppItem.unit_price,
                line_total: oppItem.qty * oppItem.unit_price,
              });
            }
          });
        }
      });
    }

    let insertedOrderItems = [];
    if (orderItems.length > 0) {
      const { data, error: orderItemsError } = await supabase
        .from('order_items')
        .insert(orderItems)
        .select();

      if (orderItemsError) throw orderItemsError;
      insertedOrderItems = data || [];
      console.log(`✅ Inserted ${insertedOrderItems.length} order items\n`);
    } else {
      console.log('⚠️  No order items to create (no orders created).\n');
    }

    // Step 9: Seed Calls
    console.log('📞 Seeding calls...');
    const calls = [];
    for (let i = 0; i < 10; i++) {
      const daysAgo = Math.floor(Math.random() * 30);
      const hoursAgo = Math.floor(Math.random() * 23);
      const datetime = new Date();
      datetime.setDate(datetime.getDate() - daysAgo);
      datetime.setHours(datetime.getHours() - hoursAgo);
      datetime.setMinutes(Math.floor(Math.random() * 60));

      const user = [salesUser1, salesUser2, salesUser3][Math.floor(Math.random() * 3)];
      const lead = insertedLeads?.[Math.floor(Math.random() * insertedLeads.length)];
      const opp = insertedOpps?.[Math.floor(Math.random() * insertedOpps.length)];

      calls.push({
        user_id: user.id,
        lead_id: lead?.id || null,
        opportunity_id: opp?.id || null,
        title: ['Follow-up call', 'Initial consultation', 'Product demo', 'Quote discussion'][Math.floor(Math.random() * 4)],
        datetime: datetime.toISOString(),
        duration_seconds: Math.floor(Math.random() * 1800) + 300,
        type: Math.random() > 0.7 ? 'meeting' : 'call',
        direction: Math.random() > 0.5 ? 'outbound' : 'inbound',
        notes: `Call notes: Discussed ${lead ? 'lead requirements' : 'opportunity details'}. Follow-up scheduled.`,
      });
    }

    const { data: insertedCalls, error: callsError } = await supabase
      .from('calls')
      .insert(calls)
      .select();

    if (callsError) throw callsError;
    console.log(`✅ Inserted ${insertedCalls?.length || 0} calls\n`);

    // Step 10: Seed Projects
    console.log('🏗️  Seeding projects...');
    const architectureFirms = insertedContacts?.filter(c => c.type === 'architect').slice(0, 3) || [];
    const projects = architectureFirms.map((firm, idx) => ({
      title: `${firm.company} - Commercial Project ${idx + 1}`,
      architecture_firm_id: null, // We don't have architecture_firms table seeded, so null for now
      address: `${firm.city}, India`,
      tags: ['commercial', 'tiles', 'modern'],
      drawings: [],
      status: ['planning', 'in_progress', 'completed'][idx % 3],
      created_by: adminUser.id,
    }));

    const { data: insertedProjects, error: projectsError } = await supabase
      .from('projects')
      .insert(projects)
      .select();

    if (projectsError) throw projectsError;
    console.log(`✅ Inserted ${insertedProjects?.length || 0} projects\n`);

    // Summary
    console.log('✨ Seed data insertion completed successfully!\n');
    console.log('📊 Summary:');
    console.log(`  - Users: ${createdUsers.length} (${adminUsers.length} admin, ${salesUsers.length} sales)`);
    console.log(`  - Products: ${insertedProducts?.length || 0}`);
    console.log(`  - Contacts: ${insertedContacts?.length || 0}`);
    console.log(`  - Leads: ${insertedLeads?.length || 0}`);
    console.log(`  - Opportunities: ${insertedOpps?.length || 0}`);
    console.log(`  - Opportunity Items: ${insertedItems?.length || 0}`);
    console.log(`  - Orders: ${insertedOrders?.length || 0}`);
    console.log(`  - Order Items: ${insertedOrderItems?.length || 0}`);
    console.log(`  - Calls: ${insertedCalls?.length || 0}`);
    console.log(`  - Projects: ${insertedProjects?.length || 0}\n`);
    console.log('🔑 Login Credentials:');
    console.log('  Admin: admin@example.com / Admin@123');
    console.log('  Sales: sales1@example.com / Sales@123\n');
  } catch (error) {
    console.error('❌ Error seeding data:', error);
    console.error('Details:', error.message);
    process.exit(1);
  }
}

seedData();
