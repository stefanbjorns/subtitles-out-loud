// Runs content.js unchanged in a simulated YouTube page and records what is sent to the voice.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = ['text.js', 'content.js']
  .map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');

const STARTUP = 0.8; // startup time of `say`

function page(settings = {}, platform = 'MacIntel') {
  let now = 0, seq = 0, mutate, onWin, onMsg, onStore, windows = [];
  const timers = new Map(), spoken = [], events = {};
  const setT = (f, ms) => { timers.set(++seq, { f, at: now + ms }); return seq; };
  const clearT = (id) => timers.delete(id);
  const video = { volume: 1, currentTime: 0, playbackRate: 1, paused: false, pause() { this.paused = true; }, play() { this.paused = false; return Promise.resolve(); } };
  let speech = null;
  const cc = { on: true };
  const port = {
    onMessage: { addListener: (f) => { onMsg = f; } },
    onDisconnect: { addListener() {} },
    postMessage(m) {
      clearT(speech);
      if (m.type !== 'speak') return;
      spoken.push({ ...m, at: video.currentTime + STARTUP });
      speech = setT(() => onMsg({ type: 'done', id: m.id }), STARTUP * 1000 + (m.text.split(' ').length * 60000) / (180 * m.rate));
    },
  };
  const window = { addEventListener: (n, f) => { onWin = f; }, postMessage() {} };
  const every = [];
  vm.runInNewContext(src, {
    window, URLSearchParams, navigator: { platform }, setInterval: (f, ms) => every.push({ f, ms }),
    console, setTimeout: setT, clearTimeout: clearT,
    location: { hostname: 'www.youtube.com', pathname: '/watch', search: '?v=abc', origin: 'https://www.youtube.com' },
    speechSynthesis: {
      cancel() { clearT(speech); }, getVoices: () => [],
      speak(u) {
        spoken.push({ text: u.text, rate: u.rate, at: video.currentTime, browser: true });
        speech = setT(() => u.onend(), (u.text.split(' ').length * 60000) / (180 * u.rate));
      },
    },
    SpeechSynthesisUtterance: class { constructor(text) { this.text = text; } },
    chrome: {
      runtime: { connect: () => port },
      storage: { sync: { get: (d, f) => f({ ...d, ...settings }) }, onChanged: { addListener: (f) => { onStore = f; } } },
    },
    MutationObserver: class { constructor(f) { mutate = f; } observe() {} },
    document: {
      documentElement: {},
      querySelector: (q) => {
        if (q.includes('subtitles-button')) return { getAttribute: () => String(cc.on) };
        return q.includes('ad-showing') ? null : video;
      }, querySelectorAll: () => windows,
      addEventListener: (n, f) => { events[n] = f; },
    },
  });
  return {
    spoken, video, events, cc,
    track: (evs) => onWin({ source: window, data: { subtitlesOutLoud: 'track', video: 'abc', key: 'k', events: evs } }), store: (c) => onStore(c),
    said: () => spoken.map((m) => m.text).join(' '),
    show(lines, { rolling = true, svg = false } = {}) {
      windows = lines ? [{
        querySelector: () => (svg ? {} : null),
        querySelectorAll: () => lines.map((textContent) => ({ textContent })),
        classList: { contains: () => rolling }, textContent: lines.join(''),
      }] : [];
      mutate();
    },
    // Also simulates the page changing constantly (every 20 ms).
    run(ms) {
      const end = now + ms;
      while (now < end) {
        now += 10;
        if (!video.paused) video.currentTime += 0.01 * video.playbackRate;
        for (const e of every) if (now % e.ms === 0) e.f();
        if (now % 20 === 0) mutate();
        for (const [id, t] of [...timers]) if (t.at <= now && timers.delete(id)) t.f();
      }
    },
  };
}

// Adds one word at a time to two scrolling lines, as YouTube does.
function roll(p, text, msPerWord, perLine = 7) {
  const lines = [[]];
  for (const w of text.split(' ')) {
    if (lines.at(-1).length === perLine) { lines.push([]); if (lines.length > 2) lines.shift(); }
    lines.at(-1).push(w);
    p.show(lines.map((l) => l.join(' ')));
    p.run(msPerWord);
  }
}

const TALK = 'connecting the dots I dropped out of Reed College after the first 6 months but then stayed around as a drop-in for another 18 months or so before I really quit';

test('auto captions: every word spoken once and volume restored', () => {
  const p = page();
  roll(p, TALK, 300);
  p.run(20000);
  assert.equal(p.said(), TALK);
  assert.ok(p.spoken.length < 8, `too many phrases: ${p.spoken.length}`);
  assert.equal(p.video.volume, 1);
});

test('brackets are not spoken in rolling captions', () => {
  const p = page();
  roll(p, '[Music] so this is what [ __ ] happened next [Applause] thank you all very much', 300);
  p.run(20000);
  assert.equal(p.said(), 'so this is what happened next thank you all very much');
});

test('fast speech with pausing on: no word is lost and the video resumes', () => {
  const p = page({ waitForSpeech: true });
  const words = Array.from({ length: 120 }, (_, i) => `w${i}`);
  const lines = [[]];
  let paused = 0;
  for (const w of words) {
    while (p.video.paused) { paused++; p.run(100); }
    if (lines.at(-1).length === 7) { lines.push([]); if (lines.length > 2) lines.shift(); }
    lines.at(-1).push(w);
    p.show(lines.map((l) => l.join(' ')));
    p.run(120);
  }
  p.run(60000);
  assert.ok(paused > 0);
  assert.equal(p.said(), words.join(' '));
  assert.equal(p.video.paused, false);
});

test("YouTube's caption track notice is not spoken", () => {
  const p = page();
  p.show(['English (auto-generated)', 'Click for settings'], { rolling: false, svg: true });
  p.run(3000);
  assert.equal(p.said(), '');
});

test('manual subtitles are spoken as whole lines', () => {
  const p = page();
  p.show(['So why did I drop out?'], { rolling: false });
  p.run(3000);
  p.show(null);
  p.run(500);
  p.show(['out? It started before I was born.'], { rolling: false });
  p.run(5000);
  assert.deepEqual(p.spoken.map((m) => m.text), ['So why did I drop out?', 'out? It started before I was born.']);
  assert.equal(p.video.volume, 1);
});

test('seeking discards old words', () => {
  const p = page();
  roll(p, 'one two three four five six seven eight nine', 50);
  p.events.seeking({ target: p.video });
  assert.equal(p.video.volume, 1);
  const n = p.spoken.length;
  roll(p, 'alpha beta gamma delta epsilon zeta', 200);
  p.run(10000);
  assert.equal(p.spoken.slice(n).map((m) => m.text).join(' '), 'alpha beta gamma delta epsilon zeta');
});

test('YouTube can be turned off separately', () => {
  const p = page({ youtube: false });
  roll(p, TALK, 100);
  p.run(5000);
  assert.equal(p.said(), '');
});

// Timed captions as YouTube sends them: 7 words per line, one word every `ms`.
function timed(text, ms, from = 1000) {
  const words = text.split(' ');
  const evs = [{ tStartMs: 0, id: 1 }];
  for (let i = 0; i < words.length; i += 7) {
    evs.push({ tStartMs: from + i * ms, segs: words.slice(i, i + 7).map((w, j) => ({ utf8: (j ? ' ' : '') + w, tOffsetMs: j * ms })) });
    evs.push({ tStartMs: from + (i + 6) * ms, aAppend: 1, segs: [{ utf8: '\n' }] });
  }
  return evs;
}

test('timeline: every word spoken once and phrases start with the video', () => {
  const p = page();
  p.track(timed(TALK, 330));
  p.run(20000);
  assert.equal(p.said(), TALK);
  const all = TALK.split(' ');
  let i = 0;
  for (const m of p.spoken) {
    const late = m.at - (1 + i * 0.33);
    assert.ok(late > -0.5 && late < 0.8, `${late.toFixed(2)} s late: ${m.text}`);
    i += m.text.split(' ').length;
  }
  assert.equal(i, all.length);
  assert.equal(p.video.volume, 1);
});

test('timeline: on-screen text is not spoken again', () => {
  const p = page();
  p.track(timed(TALK, 330));
  p.run(700);
  roll(p, TALK, 330);
  p.run(10000);
  assert.equal(p.said(), TALK);
});

test('timeline: brackets are not spoken', () => {
  const p = page();
  p.track(timed('[Music] so this is what [ __ ] happened next [Applause] thank you', 330));
  p.run(20000);
  assert.equal(p.said(), 'so this is what happened next thank you');
});

test('timeline: fast speech never falls far behind', () => {
  const p = page();
  const words = Array.from({ length: 300 }, (_, i) => `w${i}`);
  p.track(timed(words.join(' '), 180));
  p.run(70000);
  for (const m of p.spoken) {
    const late = m.at - (1 + Number(m.text.split(' ')[0].slice(1)) * 0.18);
    assert.ok(late < 5, `${late.toFixed(1)} s late`);
  }
});

test('timeline: pausing skips nothing in fast speech', () => {
  const p = page({ waitForSpeech: true });
  const text = Array.from({ length: 100 }, (_, i) => `w${i}`).join(' ');
  p.track(timed(text, 150));
  p.run(60000);
  assert.equal(p.said(), text);
  assert.equal(p.video.paused, false);
});

test('timeline: seeking starts at the right place and nothing is spoken with CC off', () => {
  const p = page();
  const words = Array.from({ length: 200 }, (_, i) => `w${i}`);
  p.track(timed(words.join(' '), 400));
  p.run(5000);
  const n = p.spoken.length;
  p.video.currentTime = 50;
  p.events.seeking({ target: p.video });
  p.run(8000);
  const first = Number(p.spoken[n].text.split(' ')[0].slice(1));
  assert.ok(1 + first * 0.4 > 48.5, `started at ${first}`);
  p.cc.on = false;
  const m = p.spoken.length;
  p.run(8000);
  assert.equal(p.spoken.length, m);
});

test('reads from the screen if the timeline is not the one shown', () => {
  const p = page();
  p.track(timed('uno dos tres cuatro cinco seis siete', 300, 30000));
  roll(p, TALK, 300);
  p.run(10000);
  assert.equal(p.said(), TALK);
});

test('Windows: browser voices are used right away, without the helper', () => {
  const p = page({}, 'Win32');
  p.track(timed(TALK, 330));
  p.run(20000);
  assert.equal(p.said(), TALK);
  assert.ok(p.spoken.every((m) => m.browser));
});
