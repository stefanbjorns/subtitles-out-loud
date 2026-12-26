const HOST = 'is.talvel.netflix';
const DEFAULTS = {
  enabled: true,
  netflix: true,
  youtube: true,
  engine: 'mac',
  macVoice: '',
  rate: 1.1,
  voiceName: '',
  duckLevel: 0.3,
  waitForSpeech: false,
  onlyGood: true,
};

// Hjálparforritið með röddum Makkans er bara til fyrir Mac.
const MAC = /Mac/.test(navigator.platform);

const $ = (id) => document.getElementById(id);
const save = (obj) => chrome.storage.sync.set(obj);
const isGood = (name) => /Premium|Enhanced|Neural|Natural/i.test(name);

// --- Raddir Makkans (í gegnum hjálparforritið) ---
function fillMacVoices(selected) {
  chrome.runtime.sendNativeMessage(HOST, { type: 'voices' }, (reply) => {
    const sel = $('macVoice');
    if (chrome.runtime.lastError || !reply) {
      sel.innerHTML = '<option value="">—</option>';
      $('macStatus').textContent = 'Hjálparforritið fannst ekki. Raddir Chrome eru notaðar í staðinn.';
      $('macStatus').className = 'warn';
      return;
    }
    const voices = reply.voices
      .filter((v) => !NOVELTY.test(v.name))
      .sort((a, b) => isGood(b.name) - isGood(a.name) || a.name.localeCompare(b.name));
    sel.innerHTML = '';
    for (const v of voices) {
      const o = document.createElement('option');
      o.value = v.name;
      o.textContent = `${isGood(v.name) ? '⭐ ' : ''}${v.name} (${v.lang})`;
      sel.appendChild(o);
    }
    // Velur fyrstu Premium-röddina ef engin hefur verið valin.
    const pick = voices.find((v) => v.name === selected) || voices.find((v) => isGood(v.name)) || voices[0];
    if (pick) {
      sel.value = pick.name;
      if (pick.name !== selected) save({ macVoice: pick.name });
    }
    $('macStatus').textContent = 'Hjálparforritið er tengt ✓';
    $('macStatus').className = '';
  });
}

$('testChrome').addEventListener('click', () => {
  const u = new SpeechSynthesisUtterance('Hello! This is how I will sound when I read the subtitles.');
  const voice = speechSynthesis.getVoices().find((v) => v.name === $('voiceName').value);
  if (voice) u.voice = voice;
  u.lang = voice ? voice.lang : 'en-US';
  u.rate = parseFloat($('rate').value);
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
});

$('test').addEventListener('click', () => {
  chrome.runtime.sendNativeMessage(HOST, {
    type: 'speak',
    id: 0,
    text: 'Hello! This is how I will sound when I read the subtitles.',
    voice: $('macVoice').value,
    rate: parseFloat($('rate').value),
  }, () => void chrome.runtime.lastError);
});

// --- Raddir Chrome ---
// Grín-raddir í macOS sem enginn vill hlusta á heilan þátt.
const NOVELTY = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Fred|Junior|Ralph|Kathy|Grandma|Grandpa|Rocko|Shelley|Sandy|Flo|Eddy|Reed)\b/;

function quality(v) {
  if (/Premium/i.test(v.name)) return 3;
  if (/Enhanced|Neural|Natural/i.test(v.name)) return 2;
  if (/^Google/.test(v.name)) return 1;
  return 0;
}

function fillVoices(selected) {
  const english = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.startsWith('en') && !NOVELTY.test(v.name));
  const good = english.filter((v) => quality(v) >= 2 || v.name === selected);
  // Ef Chrome finnur engar Premium/Enhanced-raddir eru allar sýndar í staðinn.
  const useFilter = $('onlyGood').checked && good.length > 0;
  $('noGood').hidden = !($('onlyGood').checked && good.length === 0);
  const voices = (useFilter ? good : english)
    .sort((a, b) => quality(b) - quality(a) || a.name.localeCompare(b.name));
  const sel = $('voiceName');
  sel.innerHTML = '<option value="">Sjálfgefin ensk rödd</option>';
  for (const v of voices) {
    const o = document.createElement('option');
    o.value = v.name;
    o.textContent = `${quality(v) >= 2 ? '⭐ ' : ''}${v.name} (${v.lang})`;
    if (v.name === selected) o.selected = true;
    sel.appendChild(o);
  }
}

function showEngine(engine) {
  $('macBox').hidden = engine !== 'mac';
  $('chromeBox').hidden = engine !== 'chrome';
}

// --- Hlaða stillingum ---
chrome.storage.sync.get(DEFAULTS, (s) => {
  $('enabled').checked = s.enabled;
  $('netflix').checked = s.netflix;
  $('youtube').checked = s.youtube;
  const engine = MAC ? s.engine : 'chrome';
  $('engineBox').hidden = !MAC;
  $('engine').value = engine;
  showEngine(engine);
  $('waitForSpeech').checked = s.waitForSpeech;
  $('rate').value = s.rate;
  $('rateVal').textContent = s.rate + 'x';
  $('duckLevel').value = s.duckLevel;
  $('duckVal').textContent = Math.round(s.duckLevel * 100) + '%';
  $('onlyGood').checked = s.onlyGood;
  if (MAC) fillMacVoices(s.macVoice);
  fillVoices(s.voiceName);
  speechSynthesis.onvoiceschanged = () => fillVoices($('voiceName').value || s.voiceName);
});

// --- Vista breytingar ---
$('engine').addEventListener('change', (e) => {
  save({ engine: e.target.value });
  showEngine(e.target.value);
});
$('macVoice').addEventListener('change', (e) => save({ macVoice: e.target.value }));
$('voiceName').addEventListener('change', (e) => save({ voiceName: e.target.value }));
$('onlyGood').addEventListener('change', (e) => {
  save({ onlyGood: e.target.checked });
  fillVoices($('voiceName').value);
});
for (const id of ['enabled', 'netflix', 'youtube', 'waitForSpeech']) {
  $(id).addEventListener('change', (e) => save({ [id]: e.target.checked }));
}
$('rate').addEventListener('input', (e) => {
  const rate = parseFloat(e.target.value);
  $('rateVal').textContent = rate + 'x';
  save({ rate });
});
$('duckLevel').addEventListener('input', (e) => {
  const duckLevel = parseFloat(e.target.value);
  $('duckVal').textContent = Math.round(duckLevel * 100) + '%';
  save({ duckLevel });
});
