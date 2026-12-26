# Subtitles Out Loud

*Made by [Stefán Þór Björnsson](https://github.com/stefanbjorns)*

A browser extension that reads English subtitles **out loud** while you watch **YouTube** and **Netflix**.
Works in Chrome and Edge, on **Mac and Windows**.

- Reads YouTube's auto-generated captions, in time with the video.
- Never reads text in square brackets, such as `[Music]`.
- Lowers the video's own sound while it speaks.

**Guide:** [Let an AI do it](#let-an-ai-install-it) · [Download](#download) · [Windows](#windows) · [Mac](#mac) · [How to use](#how-to-use) · [No sound?](#no-sound) · [Íslenska](#íslenska)

## Let an AI install it

If you use an AI assistant that can run commands on your computer, such as Claude Code or Codex, paste this:

```text
Install the browser extension Subtitles Out Loud for me. Read and follow the instructions in
https://github.com/stefanbjorns/subtitles-out-loud/blob/main/AGENTS.md
Do everything you can yourself and guide me step by step through the rest.
```

It will still ask you to do a few clicks in the browser. An AI that can only chat can guide you through the steps. Prefer to do it yourself? Follow the steps below.

## Download

1. Click the green **Code** button at the top of this page and choose **Download ZIP**.
2. Unzip it and put the folder somewhere it can stay, such as Documents. The browser runs the extension from that folder, so it stops working if you delete it.

## Windows

You only need the extension itself. **Edge is recommended**, because it comes with free natural voices (their names end in "Online (Natural)"). They need an internet connection. Chrome works too, but its voices sound more robotic.

1. Open `edge://extensions` in Edge (or `chrome://extensions` in Chrome).
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.
4. Click the extension (the puzzle icon at the top right), pick a voice and click **Test voice**.

## Mac

1. Open `chrome://extensions` in Chrome.
2. Turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder that contains `manifest.json`.

The extension now works with the browser's voices. To get the best voices:

4. Download a good voice: **System Settings → Accessibility → Spoken Content → System Voice → ⓘ / Manage Voices → English**. Try **Ava (Premium)** or **Zoe (Premium)**. They are free.
5. Install the helper. Open **Terminal**, type `bash` and a space, drag the file `host/install-mac.sh` into the window and press Enter. If Python is missing, the script tells you what to do.
6. Restart the browser, click the extension and pick the voice.

## How to use

1. Open a video on YouTube or Netflix. Reload any tabs that were open before you installed the extension.
2. Turn on **English subtitles** (CC) in the player. On YouTube you can translate other languages: **Settings → Subtitles/CC → Auto-translate → English**.
3. Click the extension to choose the voice, the speed and how quiet the video gets while speaking. You can also turn YouTube or Netflix off there.

When people talk very fast, the extension reads faster to keep up. Tick **Pause the video if the voice falls behind** if you don't want to miss anything.

## No sound?

- Reload the page.
- Check that subtitles are visible on the video and that **On** is ticked in the extension.
- Click **Test voice** in the extension.
- Mac: if it says "Helper not found", run `install-mac.sh` again and restart the browser.

## Updating

Download the ZIP again, replace the files in the same folder and click ↻ on the extension at `chrome://extensions` or `edge://extensions`. Then reload open tabs. On a Mac, also run `install-mac.sh` again.

## About the voices

The voices are not included, because they belong to Apple, Microsoft and Google. Everyone can get them for free as described above.

## For developers

```bash
node --test test/*.test.js
```

## Privacy

No data is collected. Some browser voices are online services that receive the subtitle text. See the [privacy policy](PRIVACY.md).

## License

Copyright 2026 Stefán Þór Björnsson. Licensed under the [Apache License 2.0](LICENSE).

You are free to use, change and share this extension. If you distribute it or anything based on it, you must keep the copyright notices and include the [NOTICE](NOTICE) file, which credits **Stefán Þór Björnsson**, and state what you changed.

---

## Íslenska

Vafraviðbót sem les enska skjátextann á **YouTube** og **Netflix** upphátt á meðan þú horfir.
Virkar í Chrome og Edge, á **Mac og Windows**.

- Les líka sjálfvirkan texta á YouTube (auto-generated).
- Texti innan hornklofa, t.d. `[Music]`, er aldrei lesinn.
- Lækkar hljóðið í myndinni á meðan talað er.

### Láttu gervigreind setja þetta upp

Ef þú notar gervigreind sem getur keyrt skipanir á tölvunni, t.d. Claude Code eða Codex, geturðu límt þetta inn:

```text
Install the browser extension Subtitles Out Loud for me. Read and follow the instructions in
https://github.com/stefanbjorns/subtitles-out-loud/blob/main/AGENTS.md
Do everything you can yourself and guide me step by step through the rest.
```

Hún biður þig samt um nokkra smelli í vafranum.

### Sækja viðbótina

1. Ýttu á græna **Code**-hnappinn efst á þessari síðu og veldu **Download ZIP**.
2. Afþjappaðu skrána og settu möppuna á stað þar sem hún fær að vera, t.d. í Documents. Vafrinn les viðbótina úr möppunni, svo hún hættir að virka ef möppunni er eytt.

### Uppsetning á Windows

Ekkert þarf að setja upp nema viðbótina sjálfa. **Mælt er með Edge**, því þar fylgja náttúrulegar raddir ókeypis (nafnið endar á „Online (Natural)“). Þær þurfa nettengingu. Chrome virkar líka, en raddirnar þar eru vélrænni.

1. Opnaðu `edge://extensions` í Edge (eða `chrome://extensions` í Chrome).
2. Kveiktu á **Developer mode**.
3. Ýttu á **Load unpacked** og veldu möppuna sem inniheldur `manifest.json`.
4. Smelltu á viðbótina (púsltáknið efst til hægri), veldu rödd og ýttu á **Test voice**.

### Uppsetning á Mac

1. Opnaðu `chrome://extensions` í Chrome.
2. Kveiktu á **Developer mode**.
3. Ýttu á **Load unpacked** og veldu möppuna sem inniheldur `manifest.json`.

Þá virkar viðbótin með röddum vafrans. Til að fá bestu raddirnar:

4. Sæktu góða rödd: **System Settings → Accessibility → Spoken Content → System Voice → ⓘ / Manage Voices → English**. Til dæmis **Ava (Premium)** eða **Zoe (Premium)**. Þær eru ókeypis.
5. Settu upp hjálparforritið. Opnaðu **Terminal**, skrifaðu `bash` og bil, dragðu skrána `host/install-mac.sh` inn í gluggann og ýttu á Enter.
   Ef Python vantar segir skriftan hvað á að gera.
6. Endurræstu vafrann, smelltu á viðbótina og veldu röddina.

### Notkun

1. Opnaðu myndband á YouTube eða Netflix. Flipar sem voru opnir fyrir uppsetningu þurfa endurhleðslu.
2. Kveiktu á **enskum texta** (CC) í spilaranum. Á YouTube má þýða texta á öðrum málum: **Settings → Subtitles/CC → Auto-translate → English**.
3. Í valmynd viðbótarinnar stillirðu rödd, hraða og hve lágt hljóðið í myndinni fer. Þar er líka slökkt á YouTube eða Netflix.

Ef talað er mjög hratt les viðbótin hraðar til að halda í við myndina. Hakaðu við **Pause the video if the voice falls behind** ef þú vilt ekki missa af neinu.

### Ef ekkert heyrist

- Endurhlaðdu síðuna.
- Athugaðu að textinn sjáist á myndinni og að hakað sé við „On“ í viðbótinni.
- Ýttu á **Test voice** í viðbótinni.
- Mac: ef þar stendur „Helper not found“ skaltu keyra `install-mac.sh` aftur og endurræsa vafrann.

### Uppfæra

Sæktu ZIP-skrána aftur, settu nýju skrárnar í sömu möppu og ýttu á ↻ við viðbótina á `chrome://extensions` eða `edge://extensions`. Endurhlaðdu svo opna flipa. Á Mac þarf líka að keyra `install-mac.sh` aftur.

### Um raddirnar

Raddirnar fylgja ekki með, því þær tilheyra Apple, Microsoft og Google. Hver og einn sækir þær ókeypis eins og lýst er að ofan.

### Leyfi

Öllum er frjálst að nota, breyta og deila viðbótinni samkvæmt [Apache 2.0](LICENSE). Þeir sem dreifa henni, eða einhverju sem byggir á henni, verða að láta [NOTICE](NOTICE)-skrána með nafni **Stefáns Þórs Björnssonar** fylgja og taka fram hverju var breytt.

---

Made by **Stefán Þór Björnsson** · [@stefanbjorns](https://github.com/stefanbjorns)
