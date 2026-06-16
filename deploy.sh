#!/bin/bash
set -e

echo "======================================"
echo "  LiveSports - Auto Deploy Script"
echo "======================================"

# Find project directory
echo "[1/7] Finding project directory..."
if [ -d "/var/www/livesports" ]; then
  PROJECT_DIR="/var/www/livesports"
elif [ -d "/root/livesports" ]; then
  PROJECT_DIR="/root/livesports"
elif [ -d "/root/LiveSports" ]; then
  PROJECT_DIR="/root/LiveSports"
elif [ -d "/var/www/html/livesports" ]; then
  PROJECT_DIR="/var/www/html/livesports"
else
  # Try to find it
  PROJECT_DIR=$(find / -name "package.json" -path "*/livesports*" 2>/dev/null | head -1 | xargs dirname 2>/dev/null || echo "")
  if [ -z "$PROJECT_DIR" ]; then
    PROJECT_DIR=$(find /root /var/www -name "next.config.mjs" 2>/dev/null | head -1 | xargs dirname 2>/dev/null || echo "")
  fi
fi

if [ -z "$PROJECT_DIR" ]; then
  echo "ERROR: Project directory not found!"
  echo "Listing /root and /var/www:"
  ls -la /root/ 2>/dev/null || true
  ls -la /var/www/ 2>/dev/null || true
  exit 1
fi

echo "Found project at: $PROJECT_DIR"
cd "$PROJECT_DIR"

# Show current git status
echo ""
echo "[2/7] Current git status..."
git status 2>/dev/null || echo "(no git)"
git log --oneline -3 2>/dev/null || true

# Show PM2 status
echo ""
echo "[3/7] Current PM2 status..."
pm2 list 2>/dev/null || echo "(PM2 not found or no processes)"

echo ""
echo "======================================"
echo "  Server Info Gathered Successfully"
echo "======================================"
