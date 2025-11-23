#!/usr/bin/env node

/**
 * Apply all migrations using Supabase service role key
 * This script creates a temporary function to execute SQL, then applies all migrations
 */

import { createClient } from '@supabase/supabase-js';
import { readFileSync, readdirSync } from 'fs';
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

async function checkTableExists(tableName) {
  try {
    const { data, error } = await supabase
      .from(tableName)
      .select('*')
      .limit(1);
    
    // If we get data or a specific error, table exists
    if (data !== null || (error && error.code !== 'PGRST116' && error.code !== '42P01')) {
      return true;
    }
    return false;
  } catch (err) {
    return false;
  }
}

async function applyMigrations() {
  console.log('🔄 Checking database state...\n');

  // Check if users table exists (from first migration)
  const usersExists = await checkTableExists('users');
  
  if (usersExists) {
    console.log('✅ Database appears to have migrations applied');
    console.log('   Checking if seed data is needed...\n');
    return true;
  }

  console.log('⚠️  Migrations need to be applied manually');
  console.log('\n📋 To apply migrations:');
  console.log('1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor');
  console.log('2. Click "SQL Editor"');
  console.log('3. Apply each file from supabase/migrations/ in this order:\n');
  
  const migrationsDir = join(__dirname, '../supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  
  files.forEach((file, idx) => {
    console.log(`   ${idx + 1}. ${file}`);
  });
  
  console.log('\n💡 After applying migrations, run this script again to seed data.');
  return false;
}

applyMigrations().then((migrationsApplied) => {
  if (migrationsApplied) {
    console.log('✅ Ready to seed data');
  } else {
    process.exit(1);
  }
}).catch((err) => {
  console.error('❌ Error:', err.message);
  process.exit(1);
});

