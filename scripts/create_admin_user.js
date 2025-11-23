#!/usr/bin/env node

/**
 * Create admin user using Supabase Auth API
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

async function createAdminUser() {
  console.log('👤 Creating admin user...\n');

  const adminEmail = 'admin@example.com';
  const adminPassword = 'Admin@123';

  try {
    // Check if user already exists
    const { data: existingUsers, error: checkError } = await supabase.auth.admin.listUsers();
    
    if (checkError) {
      console.error('❌ Error checking users:', checkError.message);
      return false;
    }

    const existingUser = existingUsers?.users?.find((u) => u.email === adminEmail);

    if (existingUser) {
      console.log(`✅ User ${adminEmail} already exists`);
      
      // Update role in users table
      const { error: updateError } = await supabase
        .from('users')
        .update({ role: 'admin' })
        .eq('id', existingUser.id);

      if (updateError) {
        console.warn('⚠️  Could not update user role:', updateError.message);
        console.log('💡 Manually set role=admin in users table for this user');
      } else {
        console.log('✅ User role set to admin');
      }
      return true;
    }

    // Create new user
    const { data: newUser, error: createError } = await supabase.auth.admin.createUser({
      email: adminEmail,
      password: adminPassword,
      email_confirm: true,
      user_metadata: {
        name: 'Admin User',
        role: 'admin',
      },
    });

    if (createError) {
      console.error('❌ Error creating user:', createError.message);
      return false;
    }

    if (!newUser.user) {
      console.error('❌ User creation returned no user data');
      return false;
    }

    console.log(`✅ Created user: ${adminEmail}`);

    // Wait a moment for trigger to create profile
    await new Promise((resolve) => setTimeout(resolve, 1000));

    // Update role in users table
    const { error: updateError } = await supabase
      .from('users')
      .update({ role: 'admin' })
      .eq('id', newUser.user.id);

    if (updateError) {
      console.warn('⚠️  Could not update user role:', updateError.message);
      console.log('💡 Manually set role=admin in users table');
    } else {
      console.log('✅ User role set to admin');
    }

    console.log('\n📋 Login credentials:');
    console.log(`   Email: ${adminEmail}`);
    console.log(`   Password: ${adminPassword}\n`);

    return true;
  } catch (err) {
    console.error('❌ Error:', err.message);
    return false;
  }
}

createAdminUser().then((success) => {
  if (success) {
    console.log('✅ Admin user setup complete!');
    process.exit(0);
  } else {
    console.log('❌ Failed to create admin user');
    process.exit(1);
  }
});

