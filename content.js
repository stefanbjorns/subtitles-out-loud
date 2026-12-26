// Reads Netflix and YouTube subtitles out loud as they appear.
(() => {
  const { clean, cleanYoutube, newWords, buildChunks, matches } = SubtitleText;
  const YOUTUBE = location.hostname.endsWith('youtube.com');
  const SITE = YOUTUBE ? 'youtube' : 'netflix';

  // Auto-generated YouTube captions arrive word by word, so words are collected into phrases.
  const MIN_WORDS = 6; // enough to start speaking
  const QUIET_MS = 700; // or a pause this long
  const BEHIND_WORDS = 15; // the voice has fallen behind at this point
  const MAX_WORDS = 40; // beyond this, the oldest words are dropped

  // When the caption timeline is known, follow it instead of waiting for the words.
  const LEAD_MAC = 0.8; // how long `say` takes to start (seconds, measured with Ava Premium)
  const LEAD_CHROME = 0.2;
  const MAX_SPEEDUP = 1.5; // maximum speed-up to keep pace with the video
  const MAX_LAG = 4; // skip phrases once the voice is this far behind (seconds)

  const DEFAULTS = {
    enabled: true,
    netflix: true,
    youtube: true,
    engine: 'mac', // 'mac' = Mac voices through the helper, 'chrome' = browser voices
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
  let currentUtterance = null; // keeps a reference so Chrome does not discard the utterance
  let savedVolume = null;
  let pausedByUs = false;
  let debounce = null;
  let shownWords = []; // the words last seen on screen (rolling captions)
  let buffer = []; // words waiting to be spoken (rolling captions)
  let quietTimer = null;
  let unduckTimer = null;
  const tracks = new Map(); // timed captions the YouTube player has downloaded
  let track = null; // the one on screen now
  let nextChunk = -1; // -1 = find the right place from the video time
  let lastTime = 0;

  // The helper only exists for Mac. Everywhere else the browser voices are used.
  const MAC = /Mac/.test(navigator.platform);
  const useMac = () => MAC && settings.engine === 'mac' && nativeOk;

  const active = () => settings.enabled && settings[SITE];

  // --- Connection to the helper ---
  let port = null;
  let nativeOk = true;

  function nativePort() {
    if (port || !nativeOk) return port;
    port = chrome.runtime.connect({ name: 'subtitles-out-loud' });
    port.onMessage.addListener((msg) => {
      if (msg.type === 'done' && msg.id === currentId) finished();
      if (msg.type === 'unavailable') {
        nativeOk = false;
        port = null;
        console.warn('Subtitles Out Loud: the helper is not responding, using browser voices.');
        if (speaking) finished();
      }
    });
    port.onDisconnect.addListener(() => { port = null; });
    return port;
  }

  chrome.storage.sync.get(DEFAULTS, (s) => { settings = s; });
  chrome.storage.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) settings[key] = newValue;
    if (changes.engine) nativeOk = true; // try again if the engine is changed
    if (!active()) stopAll();
    // Apply the volume immediately if the slider moves while speaking.
    if (changes.duckLevel && savedVolume !== null) {
      const v = video();
      if (v) v.volume = savedVolume * settings.duckLevel;
    }
  });

  // YouTube pages also contain preview videos, so the player is selected explicitly.
  const video = () => document.querySelector(
    YOUTUBE ? '#movie_player video, #shorts-player video' : 'video'
  );

  // YouTube caption windows, without the "English (auto-generated)" notice, which has an icon.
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

  // Called when a phrase has been spoken to the end.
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
      // Auto-generated captions are continuous: wait a little so the volume does not jump between phrases.
      if (shownWords.length) unduckTimer = setTimeout(() => duck(false), 1200);
      else duck(false);
      resumeIfPaused();
    }
  }

  // Speaks the collected words once there are enough for a phrase.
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
    speak(text, behind ? 1.2 : 1); // slightly faster, to catch up with the video
  }

  function onRollingChange(text) {
    if (!text) return; // the same words may reappear, so shownWords is kept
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

  // --- Speaking along a timeline (auto-generated YouTube captions) ---
  function videoId() {
    const short = location.pathname.match(/^\/shorts\/([^/]+)/);
    return short ? short[1] : new URLSearchParams(location.search).get('v');
  }

  const timeline = () => (YOUTUBE && track && track.video === videoId() ? track : null);

  function captionsOn() {
    const b = document.querySelector('#movie_player .ytp-subtitles-button');
    return b ? b.getAttribute('aria-pressed') === 'true' : youtubeWindows().length > 0;
  }

  // Makes sure the timeline is the one on screen, e.g. after a language change.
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
    if (Math.abs(now - lastTime) > 3) nextChunk = -1; // seeked, or an ad has ended
    lastTime = now;
    if (nextChunk < 0) {
      // Do not start mid-sentence unless it has only just begun.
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
    // Pick a speed that finishes this phrase before the next one starts.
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
      if (timeline()) return; // tick() does the speaking
      const windows = youtubeWindows();
      // The window can vanish for a moment; the last known state then applies.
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
      // A new line arrived before the voice finished: keep it (only the latest).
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
    // After seeking or changing videos, the old text no longer applies.
    document.addEventListener('seeking', (e) => { if (e.target === video()) stopAll(); }, true);
    document.addEventListener('yt-navigate-start', stopAll);
    window.addEventListener('message', (e) => {
      if (e.source !== window || !e.data || e.data.subtitlesOutLoud !== 'track') return;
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
    window.postMessage({ subtitlesOutLoud: 'hello' }, location.origin);
    setInterval(tick, 100);
  }

  new MutationObserver(() => {
    // The YouTube page changes constantly, so the text would never get through if the
    // timer were reset on every change as it is on Netflix.
    if (YOUTUBE && debounce) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => {
      debounce = null;
      onChange();
    }, 60);
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true });
})();
