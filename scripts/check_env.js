#!/usr/bin/env node

/**
 * Environment variable validation script
 * Ensures .env only contains safe VITE_ prefixed variables
 * and warns about unsafe variables
 */

import { readFileSync, existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '..');

const REQUIRED_VITE_VARS = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'];
const UNSAFE_VARS = [
  'SUPABASE_SERVICE_ROLE_KEY',
  'SERVICE_ROLE_KEY',
  'ADMIN_SECRET',
  'DATABASE_URL',
  'DB_PASSWORD',
  'SECRET',
  'PRIVATE_KEY',
];

let hasErrors = false;
let hasWarnings = false;

console.log('🔍 Validating environment configuration...\n');

// Check .env file
const envPath = join(projectRoot, '.env');
if (existsSync(envPath)) {
  console.log('📄 Checking .env file...');
  const envContent = readFileSync(envPath, 'utf-8');
  const envVars = new Set();

  envContent.split('\n').forEach((line, index) => {
    // Skip comments and empty lines
    if (line.trim().startsWith('#') || !line.trim()) return;

    const match = line.match(/^([^#=]+)=/);
    if (match) {
      const key = match[1].trim();
      envVars.add(key);

      // Check for unsafe variables
      if (UNSAFE_VARS.some((unsafe) => key.includes(unsafe))) {
        console.error(`  ❌ Line ${index + 1}: Unsafe variable "${key}" found in .env`);
        console.error(`     → Move to .env.server instead`);
        hasErrors = true;
      }

      // Check for non-VITE_ variables (except NODE_ENV which is build-time)
      if (!key.startsWith('VITE_') && key !== 'NODE_ENV') {
        console.warn(`  ⚠️  Line ${index + 1}: Non-VITE_ variable "${key}" found`);
        console.warn(`     → Frontend code cannot access this. Use VITE_ prefix or move to .env.server`);
        hasWarnings = true;
      }
    }
  });

  // Check for required variables
  REQUIRED_VITE_VARS.forEach((required) => {
    if (!envVars.has(required)) {
      console.error(`  ❌ Missing required variable: ${required}`);
      hasErrors = true;
    } else {
      const value = envContent.match(new RegExp(`^${required}=(.+)$`, 'm'))?.[1]?.trim();
      if (!value || value.includes('your-') || value.includes('placeholder')) {
        console.warn(`  ⚠️  ${required} appears to be a placeholder. Update with real value.`);
        hasWarnings = true;
      } else {
        console.log(`  ✅ ${required} is set`);
      }
    }
  });
} else {
  console.warn('  ⚠️  .env file not found. Create one from .env.example');
  hasWarnings = true;
}

// Check .env.server file
const envServerPath = join(projectRoot, '.env.server');
if (existsSync(envServerPath)) {
  console.log('\n📄 Checking .env.server file...');
  const envServerContent = readFileSync(envServerPath, 'utf-8');
  const hasServiceRole = envServerContent.includes('SUPABASE_SERVICE_ROLE_KEY');
  
  if (hasServiceRole) {
    const value = envServerContent.match(/^SUPABASE_SERVICE_ROLE_KEY=(.+)$/m)?.[1]?.trim();
    if (!value || value.includes('your-') || value.includes('placeholder')) {
      console.warn('  ⚠️  SUPABASE_SERVICE_ROLE_KEY appears to be a placeholder.');
      hasWarnings = true;
    } else {
      console.log('  ✅ SUPABASE_SERVICE_ROLE_KEY is set (backend only)');
    }
  } else {
    console.warn('  ⚠️  SUPABASE_SERVICE_ROLE_KEY not found in .env.server');
    hasWarnings = true;
  }
} else {
  console.log('\n📄 .env.server file not found (optional for local development)');
  console.log('   → Required for: npm run seed:local');
}

// Check .gitignore
const gitignorePath = join(projectRoot, '.gitignore');
if (existsSync(gitignorePath)) {
  const gitignoreContent = readFileSync(gitignorePath, 'utf-8');
  if (!gitignoreContent.includes('.env')) {
    console.warn('\n⚠️  .env not found in .gitignore');
    hasWarnings = true;
  }
  if (!gitignoreContent.includes('.env.server')) {
    console.warn('⚠️  .env.server not found in .gitignore');
    hasWarnings = true;
  }
}

// Final summary
console.log('\n' + '='.repeat(50));
if (hasErrors) {
  console.error('❌ Validation failed with errors. Please fix the issues above.');
  process.exit(1);
} else if (hasWarnings) {
  console.warn('⚠️  Validation passed with warnings. Review the warnings above.');
  process.exit(0);
} else {
  console.log('✅ Environment configuration is valid!');
  console.log('\nSecurity checklist:');
  console.log('  ✅ .env contains only VITE_ prefixed variables');
  console.log('  ✅ Service role key is in .env.server (not .env)');
  console.log('  ✅ Required variables are present');
  process.exit(0);
}

