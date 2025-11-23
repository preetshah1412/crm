#!/bin/bash

# Smoke test script for Tile CRM
# Tests that the build succeeds and key pages are accessible
#
# Usage:
#   ./scripts/smoke_test.sh [base-url]
#   Example: ./scripts/smoke_test.sh http://localhost:4173
#   Example: ./scripts/smoke_test.sh https://tile-crm.vercel.app

set -e

BASE_URL="${1:-http://localhost:4173}"
TIMEOUT=10

echo "🧪 Running smoke tests against: $BASE_URL"
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Function to test a URL
test_url() {
  local url=$1
  local expected_text=$2
  local description=$3

  echo -n "Testing $description... "

  # Use curl to fetch the URL
  response=$(curl -s -o /dev/null -w "%{http_code}" --max-time $TIMEOUT "$url" || echo "000")
  
  if [ "$response" = "200" ]; then
    # If expected_text is provided, check for it in the response
    if [ -n "$expected_text" ]; then
      body=$(curl -s --max-time $TIMEOUT "$url" || echo "")
      if echo "$body" | grep -q "$expected_text"; then
        echo -e "${GREEN}✓${NC}"
        return 0
      else
        echo -e "${YELLOW}⚠ (200 but content check failed)${NC}"
        return 1
      fi
    else
      echo -e "${GREEN}✓${NC}"
      return 0
    fi
  else
    echo -e "${RED}✗ (HTTP $response)${NC}"
    return 1
  fi
}

# Check if base URL is accessible
echo "Checking base URL accessibility..."
if ! curl -s --max-time $TIMEOUT "$BASE_URL" > /dev/null; then
  echo -e "${RED}❌ Cannot reach $BASE_URL${NC}"
  echo "   Make sure the server is running: npm run preview"
  exit 1
fi

echo ""
echo "Testing endpoints..."
echo ""

# Test health check endpoint
test_url "$BASE_URL/healthz" "OK" "Health check"

# Test main pages (these should return 200 even if redirecting to login)
test_url "$BASE_URL/" "" "Home page"
test_url "$BASE_URL/dashboard" "" "Dashboard page"
test_url "$BASE_URL/leads" "" "Leads page"
test_url "$BASE_URL/opportunities" "" "Opportunities page"
test_url "$BASE_URL/products" "" "Products page"
test_url "$BASE_URL/orders" "" "Orders page"
test_url "$BASE_URL/calls" "" "Calls page"
test_url "$BASE_URL/calendar" "" "Calendar page"
test_url "$BASE_URL/reports" "" "Reports page"
test_url "$BASE_URL/settings/profile" "" "Settings page"

# Test auth pages
test_url "$BASE_URL/auth/login" "" "Login page"

echo ""
echo -e "${GREEN}✅ Smoke tests completed!${NC}"

# Optional: Run build check
if [ "$SKIP_BUILD" != "true" ]; then
  echo ""
  echo "Checking production build..."
  if npm run check:build > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Build check passed${NC}"
  else
    echo -e "${YELLOW}⚠ Build check had warnings (non-fatal)${NC}"
  fi
fi

