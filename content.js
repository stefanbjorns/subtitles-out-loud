// Les textann á Netflix og YouTube upphátt jafnóðum og hann birtist.
(() => {
  const { clean, cleanYoutube, newWords, buildChunks, matches } = TalvelTexti;
  const YOUTUBE = location.hostname.endsWith('youtube.com');
  const SITE = YOUTUBE ? 'youtube' : 'netflix';

  // Sjálfvirkur YouTube-texti kemur orð fyrir orð, svo orðum er safnað í búta.
  const MIN_WORDS = 6; // nóg til að byrja að lesa
  const QUIET_MS = 700; // eða svona löng þögn
  const BEHIND_WORDS = 15; // hér er talvélin orðin á eftir
  const MAX_WORDS = 40; // elstu orðunum er sleppt umfram þetta

  // Þegar tímalína textans er þekkt er lesið eftir henni í stað þess að bíða eftir orðunum.
  const LEAD_MAC = 0.8; // `say` er svona lengi í gang (sek., mælt með Ava Premium)
  const LEAD_CHROME = 0.2;
  const MAX_SPEEDUP = 1.5; // mesta hröðun til að halda í við myndina
  const MAX_LAG = 4; // sleppum bútum ef talvélin er orðin svona langt á eftir (sek.)

  const DEFAULTS = {
    enabled: true,
    netflix: true,
    youtube: true,
    engine: 'mac', // 'mac' = raddir Makkans í gegnum hjálparforritið, 'chrome' = raddir Chrome
    macVoice: '',
    rate: 1.1,
    voiceName: '',
    duckLevel: 0.3,
    waitForSpeech: false,
  };

  let settings = { ...DEFAULTS };
  let lastText = '';
  let pending = null;
  let speaking = false;
  let currentId = 0;
  let currentUtterance = null; // heldur í setninguna svo Chrome hendi henni ekki
  let savedVolume = null;
  let pausedByUs = false;
  let debounce = null;
  let shownWords = []; // orðin sem voru síðast á skjánum (rúllandi texti)
  let buffer = []; // orð sem bíða lesturs (rúllandi texti)
  let quietTimer = null;
  let unduckTimer = null;
  const tracks = new Map(); // tímasettur texti sem YouTube-spilarinn hefur sótt
  let track = null; // sá sem er á skjánum núna
  let nextChunk = -1; // -1 = finna réttan stað út frá tímanum í myndinni
  let lastTime = 0;

  // Hjálparforritið er bara til fyrir Mac. Annars staðar eru raddir vafrans notaðar.
  const MAC = /Mac/.test(navigator.platform);
  const useMac = () => MAC && settings.engine === 'mac' && nativeOk;

  const active = () => settings.enabled && settings[SITE];

  // --- Tenging við hjálparforritið ---
  let port = null;
  let nativeOk = true;

  function nativePort() {
    if (port || !nativeOk) return port;
    port = chrome.runtime.connect({ name: 'talvel' });
    port.onMessage.addListener((msg) => {
      if (msg.type === 'done' && msg.id === currentId) finished();
      if (msg.type === 'unavailable') {
        nativeOk = false;
        port = null;
        console.warn('Subtitles Out Loud: hjálparforritið svarar ekki, nota raddir Chrome.');
        if (speaking) finished();
      }
    });
    port.onDisconnect.addListener(() => { port = null; });
    return port;
  }

  chrome.storage.sync.get(DEFAULTS, (s) => { settings = s; });
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue;
    if (changes.engine) nativeOk = true; // reyna aftur ef skipt er um vél
    if (!active()) stopAll();
    // Uppfærir hljóðstyrkinn strax ef sleðinn er hreyfður á meðan talað er.
    if (changes.duckLevel && savedVolume !== null) {
      const v = video();
      if (v) v.volume = savedVolume * settings.duckLevel;
    }
  });

  // Á YouTube eru líka forskoðunarmyndbönd á síðunni, svo spilarinn er valinn sérstaklega.
  const video = () => document.querySelector(
    YOUTUBE ? '#movie_player video, #shorts-player video' : 'video'
  );

  // Textagluggar YouTube, án tilkynningarinnar „English (auto-generated)“ sem er með tákni.
  function youtubeWindows() {
    return [...document.querySelectorAll(
      '#movie_player .caption-window, #shorts-player .caption-window'
    )].filter((w) => !w.querySelector('svg'));
  }

  function windowText(w) {
    const lines = [...w.querySelectorAll('.caption-visual-line')];
    return (lines.length ? lines.map((l) => l.textContent) : [w.textContent]).join('\n');
  }

  function currentSubtitle() {
    if (YOUTUBE) return cleanYoutube(youtubeWindows().map(windowText).join('\n'));
    const el = document.querySelector('.player-timedtext');
    return el ? clean(el.innerText || '') : '';
  }

  function pickVoice() {
    const voices = speechSynthesis.getVoices();
    return (
      voices.find((v) => v.name === settings.voiceName) ||
      voices.find((v) => v.lang.startsWith('en-US')) ||
      voices.find((v) => v.lang.startsWith('en'))
    );
  }

  function duck(on) {
    clearTimeout(unduckTimer);
    const v = video();
    if (!v) return;
    if (on && savedVolume === null) {
      savedVolume = v.volume;
      v.volume = savedVolume * settings.duckLevel;
    } else if (!on && savedVolume !== null) {
      v.volume = savedVolume;
      savedVolume = null;
    }
  }

  function resumeIfPaused() {
    if (!pausedByUs) return;
    pausedByUs = false;
    const v = video();
    if (v && v.paused) v.play().catch(() => {});
  }

  // Kallað þegar setning hefur verið lesin til enda.
  function finished() {
    speaking = false;
    currentUtterance = null;
    if (timeline()) {
      resumeIfPaused();
      unduckTimer = setTimeout(() => duck(false), 1200);
      tick();
    } else if (buffer.length) {
      resumeIfPaused();
      flush();
    } else if (pending) {
      const next = pending;
      pending = null;
      speak(next);
    } else {
      // Sjálfvirkur texti er samfelldur: bíðum aðeins svo hljóðið hoppi ekki á milli búta.
      if (shownWords.length) unduckTimer = setTimeout(() => duck(false), 1200);
      else duck(false);
      resumeIfPaused();
    }
  }

  // Les orðin sem hafa safnast upp ef komið er nóg í setningarbút.
  function flush(force = false) {
    if (speaking || !buffer.length) return;
    clearTimeout(quietTimer);
    const ready = force || buffer.length >= MIN_WORDS || /[.?!]$/.test(buffer[buffer.length - 1]);
    if (!ready) {
      quietTimer = setTimeout(() => flush(true), QUIET_MS);
      return;
    }
    const behind = buffer.length > BEHIND_WORDS;
    const text = buffer.join(' ');
    buffer = [];
    speak(text, behind ? 1.2 : 1); // les aðeins hraðar til að ná myndinni
  }

  function onRollingChange(text) {
    if (!text) return; // sömu orð geta birst aftur, svo shownWords helst
    const words = text.split(' ');
    const added = newWords(shownWords, words);
    shownWords = words;
    if (!added.length) return;
    buffer.push(...added);
    if (speaking && settings.waitForSpeech && buffer.length > BEHIND_WORDS) {
      const v = video();
      if (v && !v.paused) {
        v.pause();
        pausedByUs = true;
      }
    }
    if (buffer.length > MAX_WORDS) buffer = buffer.slice(-MAX_WORDS);
    flush();
  }

  function speakChrome(text, id, rate) {
    const u = new SpeechSynthesisUtterance(text);
    const voice = pickVoice();
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US';
    u.rate = rate;
    u.onend = u.onerror = () => { if (id === currentId) finished(); };
    currentUtterance = u;
    speechSynthesis.speak(u);
  }

  function speak(text, speedup = 1) {
    const rate = Math.round(settings.rate * speedup * 100) / 100;
    speaking = true;
    duck(true);
    const id = ++currentId;
    const p = useMac() ? nativePort() : null;
    if (p) {
      p.postMessage({ type: 'speak', id, text, voice: settings.macVoice, rate });
    } else {
      speakChrome(text, id, rate);
    }
  }

  // --- Upplestur eftir tímalínu (sjálfvirkur YouTube-texti) ---
  function videoId() {
    const short = location.pathname.match(/^\/shorts\/([^/]+)/);
    return short ? short[1] : new URLSearchParams(location.search).get('v');
  }

  const timeline = () => (YOUTUBE && track && track.video === videoId() ? track : null);

  function captionsOn() {
    const b = document.querySelector('#movie_player .ytp-subtitles-button');
    return b ? b.getAttribute('aria-pressed') === 'true' : youtubeWindows().length > 0;
  }

  // Passar að tímalínan sé sú sem er á skjánum, t.d. ef skipt er um tungumál.
  function checkTrack(text) {
    const words = text.split(' ');
    const v = video();
    if (!v || words.length < 3) return;
    const candidates = [track, ...[...tracks.values()].reverse()]
      .filter((t) => t && t.video === videoId());
    const found = candidates.find((t) => matches(t.chunks, words, v.currentTime)) || null;
    if (found !== track) {
      track = found;
      nextChunk = -1;
    }
  }

  function tick() {
    const tl = timeline();
    const v = video();
    if (!tl || !v || !active() || v.seeking) return;
    if (document.querySelector('#movie_player.ad-showing') || !captionsOn()) return;

    const { chunks } = tl;
    const speed = v.playbackRate || 1;
    const lead = useMac() ? LEAD_MAC : LEAD_CHROME;
    const now = v.currentTime + lead * speed;
    if (Math.abs(now - lastTime) > 3) nextChunk = -1; // spólað, eða auglýsingu lauk
    lastTime = now;
    if (nextChunk < 0) {
      // Byrjum ekki í miðri setningu nema hún sé rétt að hefjast.
      nextChunk = chunks.findIndex((c) => c.start > now - 1);
      if (nextChunk < 0) nextChunk = chunks.length;
    }
    if (nextChunk >= chunks.length || chunks[nextChunk].start > now) return;

    if (speaking) {
      if (settings.waitForSpeech && !v.paused && now - chunks[nextChunk].start > 0.7) {
        v.pause();
        pausedByUs = true;
      }
      return;
    }
    if (v.paused) return;

    if (!settings.waitForSpeech && now - chunks[nextChunk].start > MAX_LAG * speed) {
      while (nextChunk + 1 < chunks.length && chunks[nextChunk + 1].start <= now) nextChunk++;
    }
    const { words } = chunks[nextChunk++];
    const text = words.join(' ');
    // Hraðinn er valinn svo búturinn klárist áður en sá næsti byrjar.
    const end = nextChunk < chunks.length ? chunks[nextChunk].start : Infinity;
    const seconds = Math.max(0.5, (end - now) / speed - lead);
    const needed = (Math.max(words.length, text.length / 6) / seconds) * 60 / 180;
    speak(text, Math.min(MAX_SPEEDUP, Math.max(1, needed / settings.rate)));
  }

  function stopAll() {
    pending = null;
    buffer = [];
    shownWords = [];
    nextChunk = -1;
    lastText = '';
    clearTimeout(quietTimer);
    currentUtterance = null;
    speaking = false;
    currentId++;
    speechSynthesis.cancel();
    if (port) port.postMessage({ type: 'stop' });
    duck(false);
    resumeIfPaused();
  }

  function onChange() {
    if (!active()) return;
    const text = currentSubtitle();
    if (YOUTUBE) {
      if (text) checkTrack(text);
      if (timeline()) return; // tick() sér um lesturinn
      const windows = youtubeWindows();
      // Glugginn getur horfið augnablik; þá gildir það sem var síðast.
      const rolling = windows.length
        ? windows.some((w) => w.classList.contains('ytp-caption-window-rollup'))
        : shownWords.length > 0;
      if (rolling) return onRollingChange(text);
      shownWords = [];
    }
    if (!text) {
      if (!pausedByUs) lastText = '';
      return;
    }
    if (text === lastText) return;
    lastText = text;

    if (speaking) {
      // Ný setning kom áður en talvélin kláraði: geymum hana (bara þá nýjustu).
      pending = text;
      if (settings.waitForSpeech) {
        const v = video();
        if (v && !v.paused) {
          v.pause();
          pausedByUs = true;
        }
      }
    } else {
      speak(text);
    }
  }

  if (YOUTUBE) {
    // Þegar spólað er eða skipt um myndband á gamli textinn ekki við lengur.
    document.addEventListener('seeking', (e) => { if (e.target === video()) stopAll(); }, true);
    document.addEventListener('yt-navigate-start', stopAll);
    window.addEventListener('message', (e) => {
      if (e.source !== window || !e.data || e.data.talvel !== 'track') return;
      const chunks = buildChunks(e.data.events);
      if (!chunks.length) return;
      tracks.delete(e.data.key);
      tracks.set(e.data.key, { video: e.data.video, chunks });
      if (tracks.size > 5) tracks.delete(tracks.keys().next().value);
      if (e.data.video === videoId()) {
        track = tracks.get(e.data.key);
        nextChunk = -1;
      }
    });
    window.postMessage({ talvel: 'hello' }, location.origin);
    setInterval(tick, 100);
  }

  new MutationObserver(() => {
    // YouTube-síðan breytist stöðugt og textinn kæmist aldrei að ef tíminn væri
    // endurstilltur við hverja breytingu eins og á Netflix.
    if (YOUTUBE && debounce) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      debounce = null;
      onChange();
    }, 60);
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
