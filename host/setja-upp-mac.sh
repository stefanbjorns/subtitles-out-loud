#!/bin/bash
# Setur upp hjálparforritið sem gefur Texta talvél aðgang að röddum macOS.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SUPPORT="$HOME/Library/Application Support"
DEST="$SUPPORT/NetflixTalvel"
NAME="is.talvel.netflix"
ID="$(tr -d '[:space:]' < "$HERE/extension_id.txt")"

if [ "$(uname)" != "Darwin" ]; then
  echo "Þetta er bara fyrir Mac. Á Windows þarf ekkert hjálparforrit."
  exit 1
fi
if ! /usr/bin/python3 -c 'pass' 2>/dev/null; then
  echo "Python vantar. Keyrðu fyrst:  xcode-select --install"
  echo "Keyrðu svo þessa skrá aftur."
  exit 1
fi

mkdir -p "$DEST"
cp "$HERE/talvel_host.py" "$DEST/talvel_host.py"
chmod 755 "$DEST/talvel_host.py"

install_for() {
  mkdir -p "$1/NativeMessagingHosts"
  cat > "$1/NativeMessagingHosts/$NAME.json" <<JSON
{
  "name": "$NAME",
  "description": "Texta talvél – les texta með röddum macOS",
  "path": "$DEST/talvel_host.py",
  "type": "stdio",
  "allowed_origins": ["chrome-extension://$ID/"]
}
JSON
  echo "Sett upp fyrir: $(basename "$1")"
}

install_for "$SUPPORT/Google/Chrome"
if [ -d "$SUPPORT/Microsoft Edge" ]; then install_for "$SUPPORT/Microsoft Edge"; fi

echo "Búið. Endurræstu vafrann."
