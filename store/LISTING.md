# Chrome Web Store listing

Copy these into the Developer Dashboard. Upload `store/subtitles-out-loud.zip` (rebuild it with `python3 store/build.py`).

## Store listing

**Category:** Accessibility · **Language:** English

**Description:**

> Hear the subtitles of the video you are watching.
>
> Subtitles Out Loud reads English subtitles aloud on YouTube and Netflix. Useful if your eyes are tired, the text is small, or you want to follow a film in another language without reading.
>
> • Works with YouTube's auto-generated captions, spoken in time with the video
> • Skips text in square brackets, such as [Music]
> • Lowers the video's own sound while it speaks
> • Choose the voice, the speed and the volume
> • Can pause the video if the voice falls behind
> • Free and open source, with no ads and no tracking
>
> How to use it: turn on English subtitles (CC) in the player. On YouTube you can translate captions from other languages with Auto-translate → English.
>
> The voices come from your browser and computer, so the choice varies. On a Mac, an optional helper gives access to the high-quality system voices. See https://github.com/stefanbjorns/subtitles-out-loud
>
> Made by Stefán Þór Björnsson. Not affiliated with YouTube, Google or Netflix.

**Images:** icon `icons/128.png`, screenshots `store/screenshot-1.png` and `store/screenshot-2.png`, small promo tile `store/promo-440x280.png`

**Homepage:** https://github.com/stefanbjorns/subtitles-out-loud
**Support:** https://github.com/stefanbjorns/subtitles-out-loud/issues

## Privacy tab

**Single purpose:** Reads the subtitles of the video being watched on YouTube or Netflix out loud.

**storage:** Saves the user's settings: voice, speed, volume and which sites are on.

**nativeMessaging:** Optional, Mac only. Sends the subtitle text to a small open-source helper that the user installs separately, which speaks it with the voices built into macOS. Without the helper the extension uses the browser's own voices.

**Access to youtube.com and netflix.com:** Needed to read the subtitles shown in the player and to lower the volume or pause the video while speaking. The extension runs on no other sites.

**Remote code:** No.

**Data use:** Declare "Website content" (the subtitle text). It is used only to speak it, and online browser voices send it to the voice's provider. Nothing else is collected. Certify the three limited-use statements after reading them.

**Privacy policy:** https://github.com/stefanbjorns/subtitles-out-loud/blob/main/PRIVACY.md

## After the item is created

The store gives the extension a new ID. Add it as a new line in `host/extension_id.txt`, so the Mac helper accepts the store version too.
