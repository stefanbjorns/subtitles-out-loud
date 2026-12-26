const test = require('node:test');
const assert = require('node:assert');
const { clean, cleanYoutube, newWords } = require('../text.js');

// Simulates how the on-screen captions change and returns everything that would be spoken.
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

test('rolling captions are spoken exactly once', () => {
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

test('text in square brackets is never spoken', () => {
  assert.equal(cleanYoutube('[Music]'), '');
  assert.equal(cleanYoutube('hello [Applause] world'), 'hello world');
  assert.equal(clean('hello [door slams] world'), 'hello world');
});

test('brackets that appear in pieces or scroll away are never spoken', () => {
  assert.equal(read([
    'what the [', 'what the [ __', 'what the [ __ ]', 'what the [ __ ] is this',
    '__ ] is this', '__ ] is this thing',
  ]), 'what the is this thing');
});

test('speaker markers and music notes are not spoken', () => {
  assert.equal(cleanYoutube('>> hi there ♪ la la ♪'), 'hi there la la');
});
