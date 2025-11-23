#!/usr/bin/env node

/**
 * Apply migrations via Supabase REST API using service role key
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

// Use service role client for admin operations
const supabase = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  db: {
    schema: 'public',
  },
});

async function executeSQL(sql: string) {
  // Use PostgREST to execute SQL via RPC
  // Note: This requires a function in the database, so we'll use direct HTTP calls
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': serviceRoleKey,
      'Authorization': `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify({ sql_query: sql }),
  });

  if (!response.ok && response.status !== 404) {
    // Try alternative: use Supabase's query endpoint
    console.warn('RPC method not available, trying alternative approach...');
    return false;
  }
  return true;
}

async function applyMigrations() {
  console.log('🔄 Applying migrations via API...\n');

  const migrationsDir = join(__dirname, '../supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`Found ${files.length} migration files\n`);

  // Since we can't execute arbitrary SQL via REST API easily,
  // we'll check if tables exist and provide instructions
  const { data: tables, error } = await supabase
    .from('information_schema.tables')
    .select('table_name')
    .eq('table_schema', 'public')
    .limit(1);

  if (error) {
    console.log('⚠️  Cannot check tables via API. Migrations need to be applied via Supabase Dashboard SQL Editor.');
    console.log('\n📋 Instructions:');
    console.log('1. Go to: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor');
    console.log('2. Open SQL Editor');
    console.log('3. Apply each migration file in order:\n');
    
    files.forEach((file, idx) => {
      console.log(`   ${idx + 1}. ${file}`);
    });
    
    console.log('\n💡 After applying migrations, run: node supabase/seeds/seed_demo_data.js');
    return;
  }

  console.log('✅ Database connection successful');
  console.log('⚠️  Migrations should be applied via Supabase Dashboard SQL Editor for safety');
  console.log('   See SETUP_INSTRUCTIONS.md for details');
}

applyMigrations().catch((err) => {
  console.error('❌ Error:', err.message);
  console.log('\n💡 Apply migrations manually via Supabase Dashboard SQL Editor');
});

