# Texta talvél

Chrome-viðbót sem les enska skjátextann á **Netflix** og **YouTube** upphátt með röddum macOS (eða Chrome).

- Virkar með sjálfvirkum texta YouTube (auto-generated). Hann kemur orð fyrir orð, svo viðbótin safnar orðum í búta og les hvert orð einu sinni.
- Texti innan hornklofa, t.d. `[Music]`, er aldrei lesinn. Sama gildir um texta í svigum.
- Hægt er að slökkva á Netflix og YouTube hvoru í sínu lagi í valmynd viðbótarinnar.

## Uppsetning

1. Opnaðu `chrome://extensions` og kveiktu á **Developer mode**.
2. Veldu **Load unpacked** og þessa möppu.
3. Hjálparforritið (fyrir raddir Makkans):

```bash
mkdir -p ~/Library/Application\ Support/NetflixTalvel
cp host/talvel_host.py ~/Library/Application\ Support/NetflixTalvel/
chmod +x ~/Library/Application\ Support/NetflixTalvel/talvel_host.py
cp host/is.talvel.netflix.json ~/Library/Application\ Support/Google/Chrome/NativeMessagingHosts/
```

Slóðin í `host/is.talvel.netflix.json` þarf að passa við notandann á tölvunni. Heitið `is.talvel.netflix` er frá fyrri útgáfu og helst óbreytt svo uppsetningin haldi áfram að virka.

Eftir breytingar á kóðanum þarf að endurhlaða viðbótina í `chrome://extensions` og síðuna sjálfa.

## Próf

```bash
node --test prof/*.test.js
```
