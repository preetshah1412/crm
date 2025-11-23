#!/bin/bash

# Quick Setup Script for Tile CRM
# This script automates the setup process

set -e

echo "🚀 Tile CRM Quick Setup"
echo "======================"
echo ""

# Check if migrations are applied
echo "🔍 Checking database state..."
node scripts/apply_all_migrations.js

if [ $? -ne 0 ]; then
  echo ""
  echo "⚠️  Migrations need to be applied first!"
  echo ""
  echo "📋 Quick steps:"
  echo "1. Open: https://supabase.com/dashboard/project/ivavqvktexwwohhpspge/editor"
  echo "2. Click 'SQL Editor'"
  echo "3. Copy contents of MIGRATIONS_COMBINED.sql"
  echo "4. Paste and click 'Run'"
  echo "5. Run this script again: ./scripts/quick_setup.sh"
  echo ""
  exit 1
fi

# Create admin user
echo ""
echo "👤 Creating admin user..."
node scripts/create_admin_user.js

# Seed data
echo ""
echo "🌱 Seeding demo data..."
node supabase/seeds/seed_demo_data.js

echo ""
echo "✅ Setup complete!"
echo ""
echo "📱 Next: npm run dev"
echo "🌐 Open: http://localhost:5173"
echo "🔑 Login: admin@example.com / Admin@123"

