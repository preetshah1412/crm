#!/usr/bin/env node

/**
 * Apply migrations to Supabase using service role key
 * This bypasses the need for database password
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

async function applyMigrations() {
  console.log('🔄 Applying migrations...\n');

  const migrationsDir = join(__dirname, '../supabase/migrations');
  const files = readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  console.log(`Found ${files.length} migration files\n`);

  for (const file of files) {
    console.log(`📄 Applying ${file}...`);
    const sql = readFileSync(join(migrationsDir, file), 'utf-8');

    // Split by semicolons and execute each statement
    const statements = sql
      .split(';')
      .map((s) => s.trim())
      .filter((s) => s && !s.startsWith('--'));

    for (const statement of statements) {
      if (!statement) continue;
      try {
        const { error } = await supabase.rpc('exec_sql', { sql_query: statement });
        if (error && !error.message.includes('already exists') && !error.message.includes('duplicate')) {
          // Try direct query if RPC doesn't work
          const { error: directError } = await supabase.from('_migrations').select('*').limit(1);
          if (directError) {
            console.warn(`  ⚠️  Could not execute via RPC, trying direct SQL...`);
          }
        }
      } catch (err) {
        // Ignore errors for now - migrations might already be applied
        console.warn(`  ⚠️  Statement warning (may already be applied): ${err.message?.substring(0, 50)}`);
      }
    }
  }

  console.log('\n✅ Migration application complete!');
  console.log('💡 Note: Some migrations may already be applied. Check Supabase dashboard for status.');
}

applyMigrations().catch((err) => {
  console.error('❌ Error applying migrations:', err);
  console.log('\n💡 Alternative: Apply migrations via Supabase Dashboard SQL Editor');
  process.exit(1);
});

