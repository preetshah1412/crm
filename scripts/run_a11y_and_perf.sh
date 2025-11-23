#!/bin/bash

# Accessibility and Performance Testing Script
# Runs Lighthouse and basic accessibility checks
#
# Usage:
#   ./scripts/run_a11y_and_perf.sh [base-url]
#   Example: ./scripts/run_a11y_and_perf.sh http://localhost:5173
#
# Requirements:
#   - npm install -g lighthouse @axe-core/cli
#   Or use npx (no global install needed)

set -e

BASE_URL="${1:-http://localhost:5173}"
LIGHTHOUSE_THRESHOLD_ACCESSIBILITY=${LIGHTHOUSE_THRESHOLD_ACCESSIBILITY:-90}
LIGHTHOUSE_THRESHOLD_PERFORMANCE=${LIGHTHOUSE_THRESHOLD_PERFORMANCE:-70}
LIGHTHOUSE_THRESHOLD_BEST_PRACTICES=${LIGHTHOUSE_THRESHOLD_BEST_PRACTICES:-80}
LIGHTHOUSE_THRESHOLD_SEO=${LIGHTHOUSE_THRESHOLD_SEO:-80}

echo "🔍 Running accessibility and performance checks on: $BASE_URL"
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

# Check if URL is accessible
if ! curl -s --max-time 5 "$BASE_URL" > /dev/null; then
  echo -e "${RED}❌ Cannot reach $BASE_URL${NC}"
  echo "   Start the dev server: npm run dev"
  exit 1
fi

# Create reports directory
mkdir -p reports

# Function to run Lighthouse
run_lighthouse() {
  local url=$1
  local name=$2
  local output_file="reports/lighthouse-${name}.json"
  local html_file="reports/lighthouse-${name}.html"

  echo "Running Lighthouse for $name..."
  
  npx lighthouse "$url" \
    --output=json,html \
    --output-path="reports/lighthouse-${name}" \
    --chrome-flags="--headless --no-sandbox" \
    --quiet \
    --only-categories=accessibility,performance,best-practices,seo || {
    echo -e "${YELLOW}⚠ Lighthouse check failed (non-fatal)${NC}"
    return 1
  }

  # Extract scores from JSON
  if [ -f "$output_file" ]; then
    accessibility=$(node -e "const data = require('./$output_file'); console.log(Math.round(data.categories.accessibility.score * 100))")
    performance=$(node -e "const data = require('./$output_file'); console.log(Math.round(data.categories.performance.score * 100))")
    best_practices=$(node -e "const data = require('./$output_file'); console.log(Math.round(data.categories.best-practices.score * 100))")
    seo=$(node -e "const data = require('./$output_file'); console.log(Math.round(data.categories.seo.score * 100))")

    echo "  Accessibility: $accessibility/100 (threshold: $LIGHTHOUSE_THRESHOLD_ACCESSIBILITY)"
    echo "  Performance: $performance/100 (threshold: $LIGHTHOUSE_THRESHOLD_PERFORMANCE)"
    echo "  Best Practices: $best_practices/100 (threshold: $LIGHTHOUSE_THRESHOLD_BEST_PRACTICES)"
    echo "  SEO: $seo/100 (threshold: $LIGHTHOUSE_THRESHOLD_SEO)"
    echo "  Report: $html_file"
    echo ""

    # Check thresholds
    local failed=0
    if [ "$accessibility" -lt "$LIGHTHOUSE_THRESHOLD_ACCESSIBILITY" ]; then
      echo -e "${RED}❌ Accessibility score below threshold${NC}"
      failed=1
    fi
    if [ "$performance" -lt "$LIGHTHOUSE_THRESHOLD_PERFORMANCE" ]; then
      echo -e "${YELLOW}⚠ Performance score below threshold (non-fatal)${NC}"
    fi
    if [ "$best_practices" -lt "$LIGHTHOUSE_THRESHOLD_BEST_PRACTICES" ]; then
      echo -e "${YELLOW}⚠ Best practices score below threshold (non-fatal)${NC}"
    fi
    if [ "$seo" -lt "$LIGHTHOUSE_THRESHOLD_SEO" ]; then
      echo -e "${YELLOW}⚠ SEO score below threshold (non-fatal)${NC}"
    fi

    return $failed
  fi
}

# Run Lighthouse on key pages
echo "Testing key pages..."
echo ""

failed=0

run_lighthouse "$BASE_URL/auth/login" "login" || failed=1
run_lighthouse "$BASE_URL/dashboard" "dashboard" || failed=1

# Basic accessibility check with axe-core (if available)
if command -v npx &> /dev/null; then
  echo "Running axe-core accessibility scan..."
  npx @axe-core/cli "$BASE_URL/dashboard" --tags wcag2a,wcag2aa --exit || {
    echo -e "${YELLOW}⚠ Axe-core found issues (check output above)${NC}"
  }
  echo ""
fi

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
if [ $failed -eq 0 ]; then
  echo -e "${GREEN}✅ All accessibility and performance checks passed!${NC}"
  echo ""
  echo "Reports saved in ./reports/"
  exit 0
else
  echo -e "${RED}❌ Some checks failed. Review reports in ./reports/${NC}"
  exit 1
fi

