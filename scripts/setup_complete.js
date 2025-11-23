#!/usr/bin/env node

/**
 * Complete setup script for Tile CRM
 * Checks migrations, creates admin user, seeds data
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env.server
function loadEnvServer() {
  const envServerPath = join(__dirname, '../.env.server');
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
    console.warn('⚠️  .env.server file not found');
  }
}

loadEnvServer();

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error('❌ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

async function checkMigrations() {
  console.log('🔍 Checking database migrations...\n');
  
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    if (error && error.code === 'PGRST205') {
      console.log('❌ Migrations not applied\n');
      console.log('📋 ACTION REQUIRED: Apply migrations via Supabase Dashboard\n');
      console.log('1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor');
      console.log('2. Open SQL Editor');
      console.log('3. Apply all files from supabase/migrations/ in order');
      console.log('4. Then run this script again\n');
      return false;
    }
    
    console.log('✅ Migrations applied\n');
    return true;
  } catch (err) {
    console.log('❌ Error checking migrations:', err.message);
    return false;
  }
}

async function setupAdminUser() {
  console.log('👤 Setting up admin user...\n');
  
  const adminEmail = 'admin@example.com';
  const adminPassword = 'Admin@123';
  
  try {
    const { data: users, error: listError } = await supabase.auth.admin.listUsers();
    
    if (listError) {
      console.error('❌ Error listing users:', listError.message);
      return false;
    }
    
    const existingUser = users?.users?.find((u) => u.email === adminEmail);
    
    if (existingUser) {
      console.log(`✅ User ${adminEmail} exists`);
      
      // Update role
      const { error: updateError } = await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', existingUser.id);
      
      if (updateError) {
        console.warn('⚠️  Could not update role (may need manual update)');
      } else {
        console.log('✅ Role set to admin');
      }
      return true;
    }
    
    // Create user
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: { name: 'Admin User', role: 'admin' },
    });
    
    if (createError) {
      console.error('❌ Error creating user:', createError.message);
      return false;
    }
    
    console.log(`✅ Created user: ${adminEmail}`);
    
    // Wait for trigger
    await new Promise((resolve) => setTimeout(resolve, 1500));
    
    // Update role
    const { error: updateError } = await supabase
      .from('users')
      .update({ role: 'admin' })
      .eq('id', newUser.user.id);
    
    if (updateError) {
      console.warn('⚠️  Could not update role automatically');
      console.log('💡 Run: UPDATE users SET role = \'admin\' WHERE email = \'admin@example.com\';');
    } else {
      console.log('✅ Role set to admin');
    }
    
    console.log(`\n📋 Login: ${adminEmail} / ${adminPassword}\n`);
    return true;
  } catch (err) {
    console.error('❌ Error:', err.message);
    return false;
  }
}

async function seedData() {
  console.log('🌱 Seeding demo data...\n');
  
  try {
    // Import and run seed script
    const { execSync } = await import('child_process');
    execSync('node supabase/seeds/seed_demo_data.js', { stdio: 'inherit' });
    return true;
  } catch (err) {
    console.error('❌ Seeding failed:', err.message);
    return false;
  }
}

async function main() {
  console.log('🚀 Tile CRM Setup\n');
  console.log('='.repeat(50) + '\n');
  
  const migrationsOk = await checkMigrations();
  if (!migrationsOk) {
    console.log('⏸️  Setup paused - apply migrations first');
    process.exit(1);
  }
  
  const adminOk = await setupAdminUser();
  if (!adminOk) {
    console.log('⚠️  Admin user setup had issues');
  }
  
  const seedOk = await seedData();
  if (!seedOk) {
    console.log('⚠️  Seeding had issues');
  }
  
  console.log('\n' + '='.repeat(50));
  console.log('✅ Setup complete!');
  console.log('\n📱 Next steps:');
  console.log('1. Start dev server: npm run dev');
  console.log('2. Open: http://localhost:5173');
  console.log('3. Login: admin@example.com / Admin@123\n');
}

main().catch((err) => {
  console.error('❌ Setup failed:', err);
  process.exit(1);
});

