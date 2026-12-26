# Texta talvél

*Made by [Stefán Þór Björnsson](https://github.com/stefanbjorns)*

Vafraviðbót sem les enska skjátextann á **YouTube** og **Netflix** upphátt á meðan þú horfir.
Virkar í Chrome og Edge, á **Mac og Windows**.

- Les líka sjálfvirkan texta á YouTube (auto-generated).
- Texti innan hornklofa, t.d. `[Music]`, er aldrei lesinn.
- Lækkar hljóðið í myndinni á meðan talað er.

**Leiðbeiningar:** [Windows](#windows) · [Mac](#mac) · [Notkun](#notkun) · [Ef ekkert heyrist](#ef-ekkert-heyrist)

## Sækja viðbótina

1. Ýttu á græna **Code**-hnappinn efst á þessari síðu og veldu **Download ZIP**.
2. Afþjappaðu skrána og settu möppuna á stað þar sem hún fær að vera, t.d. í Documents. Vafrinn les viðbótina úr möppunni, svo hún hættir að virka ef möppunni er eytt.

## Windows

Ekkert þarf að setja upp nema viðbótina sjálfa. **Mælt er með Edge**, því þar fylgja náttúrulegar raddir ókeypis (nafnið endar á „Online (Natural)“). Þær þurfa nettengingu. Chrome virkar líka, en raddirnar þar eru vélrænni.

1. Opnaðu `edge://extensions` í Edge (eða `chrome://extensions` í Chrome).
2. Kveiktu á **Developer mode**.
3. Ýttu á **Load unpacked** og veldu möppuna sem inniheldur `manifest.json`.
4. Smelltu á viðbótina (púsltáknið efst til hægri), veldu rödd og ýttu á **Prófa rödd**.

## Mac

1. Opnaðu `chrome://extensions` í Chrome.
2. Kveiktu á **Developer mode**.
3. Ýttu á **Load unpacked** og veldu möppuna sem inniheldur `manifest.json`.

Þá virkar viðbótin með röddum vafrans. Til að fá bestu raddirnar:

4. Sæktu góða rödd: **System Settings → Accessibility → Spoken Content → System Voice → ⓘ / Manage Voices → English**. Til dæmis **Ava (Premium)** eða **Zoe (Premium)**. Þær eru ókeypis.
5. Settu upp hjálparforritið. Opnaðu **Terminal**, skrifaðu `bash` og bil, dragðu skrána `host/setja-upp-mac.sh` inn í gluggann og ýttu á Enter.
   Ef Python vantar segir skriftan hvað á að gera.
6. Endurræstu vafrann, smelltu á viðbótina og veldu röddina.

## Notkun

1. Opnaðu myndband á YouTube eða Netflix. Flipar sem voru opnir fyrir uppsetningu þurfa endurhleðslu.
2. Kveiktu á **enskum texta** (CC) í spilaranum. Á YouTube má þýða texta á öðrum málum: **Settings → Subtitles/CC → Auto-translate → English**.
3. Í valmynd viðbótarinnar stillirðu rödd, hraða og hve lágt hljóðið í myndinni fer. Þar er líka slökkt á YouTube eða Netflix.

Ef talað er mjög hratt les viðbótin hraðar til að halda í við myndina. Hakaðu við **Stöðva myndina ef talvélin er á eftir** ef þú vilt ekki missa af neinu.

## Ef ekkert heyrist

- Endurhlaðdu síðuna.
- Athugaðu að textinn sjáist á myndinni og að hakað sé við „Kveikt“ í viðbótinni.
- Ýttu á **Prófa rödd** í viðbótinni.
- Mac: ef þar stendur „Hjálparforritið fannst ekki“ skaltu keyra `setja-upp-mac.sh` aftur og endurræsa vafrann.

## Uppfæra

Sæktu ZIP-skrána aftur, settu nýju skrárnar í sömu möppu og ýttu á ↻ við viðbótina á `chrome://extensions` eða `edge://extensions`. Endurhlaðdu svo opna flipa.

## Um raddirnar

Raddirnar fylgja ekki með, því þær tilheyra Apple, Microsoft og Google. Hver og einn sækir þær ókeypis eins og lýst er að ofan.

## Fyrir forritara

```bash
node --test prof/*.test.js
```

Heitið `is.talvel.netflix` á hjálparforritinu er frá því viðbótin var bara fyrir Netflix og helst óbreytt svo eldri uppsetningar virki.

## Höfundur

Made by **Stefán Þór Björnsson** · [@stefanbjorns](https://github.com/stefanbjorns)
