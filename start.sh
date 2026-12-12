#!/usr/bin/env bash
# Resume Workbench desktop launcher
DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" >/dev/null 2>&1 && pwd )"
cd "$DIR"

# Ensure build assets exist
if [ ! -f "dist/index.html" ] || [ ! -f "dist-electron/main.js" ]; then
  echo "Initial build for Resume Workbench..."
  npm run build
fi

echo "Launching Resume Workbench desktop application..."
unset ELECTRON_RUN_AS_NODE
exec ./node_modules/.bin/electron . "$@"
