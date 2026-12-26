const test = require('node:test');
const assert = require('node:assert');
const { clean, cleanYoutube, newWords } = require('../texti.js');

// Líkir eftir því hvernig skjátextinn breytist og skilar öllu sem yrði lesið.
function read(frames) {
  let prev = [];
  const out = [];
  for (const f of frames) {
    const words = cleanYoutube(f).split(' ').filter(Boolean);
    if (!words.length) continue;
    out.push(...newWords(prev, words));
    prev = words;
  }
  return out.join(' ');
}

test('rúllandi texti er lesinn nákvæmlega einu sinni', () => {
  assert.equal(read([
    'connecting the dots I dropped out of Reed College',
    'connecting the dots I dropped out of Reed College after',
    'connecting the dots I dropped out of Reed College after the first 6',
    'I dropped out of Reed College after the first 6',
    'I dropped out of Reed College after the first 6 months but',
    '',
    'I dropped out of Reed College after the first 6 months but then',
  ]), 'connecting the dots I dropped out of Reed College after the first 6 months but then');
});

test('texti í hornklofa er aldrei lesinn', () => {
  assert.equal(cleanYoutube('[Music]'), '');
  assert.equal(cleanYoutube('hello [Applause] world'), 'hello world');
  assert.equal(clean('hello [door slams] world'), 'hello world');
});

test('hornklofi sem birtist í bútum eða rúllar burt er aldrei lesinn', () => {
  assert.equal(read([
    'what the [', 'what the [ __', 'what the [ __ ]', 'what the [ __ ] is this',
    '__ ] is this', '__ ] is this thing',
  ]), 'what the is this thing');
});

test('mælandamerki og nótur eru ekki lesin', () => {
  assert.equal(cleanYoutube('>> hi there ♪ la la ♪'), 'hi there la la');
});
