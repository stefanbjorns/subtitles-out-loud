#!/bin/bash
# Installs the helper that gives Subtitles Out Loud access to the macOS voices.
set -euo pipefail

HERE="$(cd "$(dirname "$0")" && pwd)"
SUPPORT="$HOME/Library/Application Support"
DEST="$SUPPORT/SubtitlesOutLoud"
NAME="io.github.stefanbjorns.subtitles_out_loud"
# One extension ID per line: the unpacked one, plus one for each store.
ORIGINS="$(awk 'NF { printf "%s\"chrome-extension://%s/\"", sep, $1; sep = ", " }' "$HERE/extension_id.txt")"

if [ "$(uname)" != "Darwin" ]; then
  echo "This is for Mac only. Windows does not need a helper."
  exit 1
fi
if ! /usr/bin/python3 -c 'pass' 2>/dev/null; then
  echo "Python is missing. First run:  xcode-select --install"
  echo "Then run this script again."
  exit 1
fi

mkdir -p "$DEST"
cp "$HERE/subtitles_host.py" "$DEST/subtitles_host.py"
chmod 755 "$DEST/subtitles_host.py"

install_for() {
  mkdir -p "$1/NativeMessagingHosts"
  cat > "$1/NativeMessagingHosts/$NAME.json" <<JSON
{
  "name": "$NAME",
  "description": "Subtitles Out Loud – reads subtitles with macOS voices",
  "path": "$DEST/subtitles_host.py",
  "type": "stdio",
  "allowed_origins": [$ORIGINS]
}
JSON
  echo "Installed for: $(basename "$1")"
}

install_for "$SUPPORT/Google/Chrome"
if [ -d "$SUPPORT/Microsoft Edge" ]; then install_for "$SUPPORT/Microsoft Edge"; fi

echo "Done. Restart your browser."
