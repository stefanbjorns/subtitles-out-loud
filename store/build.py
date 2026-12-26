#!/usr/bin/env python3
"""Builds the ZIP for the Chrome Web Store and Edge Add-ons."""
import json
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / 'store' / 'subtitles-out-loud.zip'
FILES = ['background.js', 'content.js', 'text.js', 'youtube-page.js', 'popup.html', 'popup.js',
         'icons/16.png', 'icons/32.png', 'icons/48.png', 'icons/128.png', 'LICENSE', 'NOTICE']

manifest = json.loads((ROOT / 'manifest.json').read_text('utf-8'))
manifest.pop('key', None)  # the store assigns its own ID


def add(z, name, data):
    # Fixed timestamp: the same source always gives the same ZIP.
    info = zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0))
    info.compress_type = zipfile.ZIP_DEFLATED
    info.external_attr = 0o644 << 16
    z.writestr(info, data)


with zipfile.ZipFile(OUT, 'w') as z:
    add(z, 'manifest.json', json.dumps(manifest, indent=2, ensure_ascii=False))
    for name in FILES:
        add(z, name, (ROOT / name).read_bytes())
print(f"{OUT.name}: version {manifest['version']}, {OUT.stat().st_size // 1024} KB")
