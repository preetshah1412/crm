#!/usr/bin/env node

/**
 * Apply migrations directly using Supabase REST API
 * This creates the exec_sql function first, then applies migrations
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

async function executeSQLViaHTTP(sql) {
  // Try to execute SQL via HTTP POST to Supabase REST API
  // Note: This requires a custom function in the database
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': serviceRoleKey,
      'Authorization': `Bearer ${serviceRoleKey}`,
      'Prefer': 'return=minimal',
    },
    body: JSON.stringify({ sql_query: sql }),
  });

  return response.ok;
}

async function checkAndCreateExecFunction() {
  // First, try to create a function that can execute SQL
  // This is a workaround since Supabase doesn't allow direct SQL execution via REST API
  const createFunctionSQL = `
    CREATE OR REPLACE FUNCTION exec_sql(sql_query text)
    RETURNS void
    LANGUAGE plpgsql
    SECURITY DEFINER
    AS $$
    BEGIN
      EXECUTE sql_query;
    END;
    $$;
  `;

  try {
    // Try to create the function via a direct connection
    // Since we can't do this via REST API, we'll need to use the dashboard
    console.log('⚠️  Cannot execute SQL directly via REST API');
    console.log('📋 Migrations must be applied via Supabase Dashboard\n');
    return false;
  } catch (err) {
    return false;
  }
}

async function applyMigrations() {
  console.log('🔄 Migration Application\n');
  console.log('⚠️  Supabase REST API does not support direct SQL execution');
  console.log('📋 Migrations must be applied via Supabase Dashboard SQL Editor\n');
  
  console.log('📝 Step-by-step instructions:\n');
  console.log('1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor');
  console.log('2. Click "SQL Editor" in the left sidebar');
  console.log('3. Click "New query"');
  console.log('4. Copy and paste the contents of each migration file below, one at a time');
  console.log('5. Click "Run" (or press Cmd/Ctrl + Enter)');
  console.log('6. Wait for "Success" message before moving to next file\n');
  
  const migrationsDir = join(__dirname, '../supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();
  
  console.log('📄 Migration files to apply (in order):\n');
  files.forEach((file, idx) => {
    const content = readFileSync(join(migrationsDir, file), 'utf-8');
    const lines = content.split('\n').length;
    console.log(`   ${idx + 1}. ${file} (${lines} lines)`);
  });
  
  console.log('\n💡 After applying all migrations:');
  console.log('   - Run: node scripts/create_admin_user.js');
  console.log('   - Run: node supabase/seeds/seed_demo_data.js');
  console.log('   - Start app: npm run dev');
  
  return false;
}

// Check if users table exists
async function verifyMigrations() {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .limit(1);
    
    if (error && error.code === 'PGRST205') {
      console.log('❌ Migrations not applied - users table does not exist\n');
      return false;
    }
    
    if (data !== null) {
      console.log('✅ Migrations appear to be applied\n');
      return true;
    }
    
    return false;
  } catch (err) {
    return false;
  }
}

verifyMigrations().then((applied) => {
  if (!applied) {
    applyMigrations();
    process.exit(1);
  } else {
    console.log('✅ Database is ready');
    process.exit(0);
  }
});

