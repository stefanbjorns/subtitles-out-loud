// Keyrir content.js óbreytta í hermi af YouTube-síðu og skráir hvað er sent til talvélarinnar.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const src = ['texti.js', 'content.js']
  .map((f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8')).join('\n');

function page(settings = {}) {
  let now = 0, seq = 0, mutate, onMsg, onStore, windows = [];
  const timers = new Map(), spoken = [], events = {};
  const setT = (f, ms) => { timers.set(++seq, { f, at: now + ms }); return seq; };
  const clearT = (id) => timers.delete(id);
  const video = { volume: 1, paused: false, pause() { this.paused = true; }, play() { this.paused = false; return Promise.resolve(); } };
  let speech = null;
  const port = {
    onMessage: { addListener: (f) => { onMsg = f; } },
    onDisconnect: { addListener() {} },
    postMessage(m) {
      clearT(speech);
      if (m.type !== 'speak') return;
      spoken.push(m);
      speech = setT(() => onMsg({ type: 'done', id: m.id }), (m.text.split(' ').length * 60000) / (180 * m.rate));
    },
  };
  vm.runInNewContext(src, {
    console, setTimeout: setT, clearTimeout: clearT,
    location: { hostname: 'www.youtube.com' },
    speechSynthesis: { cancel() {}, getVoices: () => [] },
    chrome: {
      runtime: { connect: () => port },
      storage: { sync: { get: (d, f) => f({ ...d, ...settings }) }, onChanged: { addListener: (f) => { onStore = f; } } },
    },
    MutationObserver: class { constructor(f) { mutate = f; } observe() {} },
    document: {
      documentElement: {}, querySelector: () => video, querySelectorAll: () => windows,
      addEventListener: (n, f) => { events[n] = f; },
    },
  });
  return {
    spoken, video, events, store: (c) => onStore(c),
    said: () => spoken.map((m) => m.text).join(' '),
    show(lines, { rolling = true, svg = false } = {}) {
      windows = lines ? [{
        querySelector: () => (svg ? {} : null),
        querySelectorAll: () => lines.map((textContent) => ({ textContent })),
        classList: { contains: () => rolling }, textContent: lines.join(''),
      }] : [];
      mutate();
    },
    // Líkir líka eftir því að síðan breytist stöðugt (á 20 ms fresti).
    run(ms) {
      const end = now + ms;
      while (now < end) {
        now += 10;
        if (now % 20 === 0) mutate();
        for (const [id, t] of [...timers]) if (t.at <= now && timers.delete(id)) t.f();
      }
    },
  };
}

// Bætir við orði í einu í tvær línur sem rúlla, eins og YouTube gerir.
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

test('sjálfvirkur texti: öll orð lesin einu sinni og hljóðið endurheimt', () => {
  const p = page();
  roll(p, TALK, 300);
  p.run(20000);
  assert.equal(p.said(), TALK);
  assert.ok(p.spoken.length < 8, `of margir bútar: ${p.spoken.length}`);
  assert.equal(p.video.volume, 1);
});

test('hornklofar eru ekki lesnir í rúllandi texta', () => {
  const p = page();
  roll(p, '[Music] so this is what [ __ ] happened next [Applause] thank you all very much', 300);
  p.run(20000);
  assert.equal(p.said(), 'so this is what happened next thank you all very much');
});

test('hratt tal með „stöðva myndina“: ekkert orð tapast og myndin fer aftur af stað', () => {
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

test('tilkynning YouTube um textarásina er ekki lesin', () => {
  const p = page();
  p.show(['English (auto-generated)', 'Click for settings'], { rolling: false, svg: true });
  p.run(3000);
  assert.equal(p.said(), '');
});

test('handgerður texti er lesinn í heilum setningum', () => {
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

test('spólun hendir gömlum orðum', () => {
  const p = page();
  roll(p, 'one two three four five six seven eight nine', 50);
  p.events.seeking({ target: p.video });
  assert.equal(p.video.volume, 1);
  const n = p.spoken.length;
  roll(p, 'alpha beta gamma delta epsilon zeta', 200);
  p.run(10000);
  assert.equal(p.spoken.slice(n).map((m) => m.text).join(' '), 'alpha beta gamma delta epsilon zeta');
});

test('hægt er að slökkva á YouTube sérstaklega', () => {
  const p = page({ youtube: false });
  roll(p, TALK, 100);
  p.run(5000);
  assert.equal(p.said(), '');
});
