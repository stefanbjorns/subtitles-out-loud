# Instructions for AI assistants

Subtitles Out Loud is an unpacked browser extension (Manifest V3, no build step, no dependencies)
that reads English YouTube and Netflix subtitles out loud. Chrome and Edge, Mac and Windows.

## Installing it for a user

Do the steps you can, and guide the user through the ones marked **USER**. Those happen in browser
or system settings; do not try to work around them by editing browser profile files.

1. Ask which browser they use. On Windows, suggest Edge: it has free natural voices.
2. Get the code into a folder that will stay put (the browser runs the extension from there):
   `git clone https://github.com/stefanbjorns/subtitles-out-loud.git`
   Without git, download and unzip
   `https://github.com/stefanbjorns/subtitles-out-loud/archive/refs/heads/main.zip`.
   If the folder already exists, update it with `git pull` instead.
3. **Mac only:** run `bash host/install-mac.sh`. It needs no sudo. It copies the helper to
   `~/Library/Application Support/SubtitlesOutLoud` and registers it with Chrome, and with Edge if
   present. If Python is missing, the user must run `xcode-select --install` first.
   **Windows:** skip this step; there is no helper.
4. **USER:** open `chrome://extensions` (or `edge://extensions`), turn on **Developer mode**, click
   **Load unpacked** and choose the folder that contains `manifest.json`. Give them its full path.
   When updating, click ↻ on the extension instead.
5. **USER, Mac, optional:** download a better voice in System Settings → Accessibility → Spoken
   Content → System Voice → Manage Voices → English, e.g. Ava (Premium).
   `say -v '?' | grep en_` lists the installed voices.
6. **USER:** restart the browser, click the extension, pick a voice and click **Test voice**.
   On a Mac it should say "Helper connected ✓".
7. **USER:** open or reload a YouTube video and turn on English subtitles (CC).

## Troubleshooting

- Nothing is spoken: reload the tab, check that subtitles are visible, and that the extension and
  the site are ticked in its menu.
- "Helper not found" (Mac): run `host/install-mac.sh` again and restart the browser. The extension
  ID must match `host/extension_id.txt`; it is fixed by `key` in `manifest.json`, so keep that field.
- Subtitles in another language: YouTube Settings → Subtitles/CC → Auto-translate → English.

## Working on the code

- `youtube-page.js` runs in the page and copies the timed captions the YouTube player downloads.
- `content.js` decides what to speak and when. It falls back to reading captions from the screen.
- `text.js` holds the pure text functions. `background.js` relays to the Mac helper in `host/`.
- `popup.html` and `popup.js` are the settings menu.
- Run `node --test test/*.test.js` before committing. Text in square brackets must never be spoken.
- Keep `LICENSE` and `NOTICE`, including the credit to Stefán Þór Björnsson, in anything you distribute.
