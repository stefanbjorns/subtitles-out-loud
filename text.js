// Text processing with no browser dependencies, so it can be tested with `node --test`.
const SubtitleText = {
  // Removes sound descriptions such as [music] or (sighs), and dialogue dashes.
  clean(text) {
    return text
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/^[-–—]\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  },

  // YouTube shows captions word by word and scrolls lines away, so a bracket can be
  // half visible: opened but not closed, or closed with its start already gone.
  cleanYoutube(text) {
    return SubtitleText.clean(
      text
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/^[^\[\]]*\]/, ' ')
        .replace(/\[[^\]]*$/, ' ')
        .replace(/>>+|[♪♫]/g, ' ')
    );
  },

  // Returns the words in `next` that were not already on screen in `prev`:
  // finds the longest end of `prev` that is also the start of `next`.
  newWords(prev, next) {
    for (let k = Math.min(prev.length, next.length); k > 0; k--) {
      const tail = prev.slice(prev.length - k);
      if (tail.every((w, i) => w === next[i])) return next.slice(k);
    }
    return next;
  },

  // Turns YouTube's timed captions (json3) into phrases: [{ start, words }], times in seconds.
  buildChunks(events) {
    const words = [];
    let inside = false; // inside square brackets
    let fresh = false; // the next word starts a new phrase
    for (const ev of events) {
      for (const seg of ev.segs || []) {
        const at = (ev.tStartMs + (seg.tOffsetMs || 0)) / 1000;
        let text = '';
        for (const c of seg.utf8 || '') {
          if (c === '[') { inside = true; fresh = true; text += ' '; }
          else if (c === ']') { inside = false; }
          else if (!inside) text += c;
        }
        if (/>>/.test(text)) fresh = true;
        for (const w of SubtitleText.cleanYoutube(text).split(' ').filter(Boolean)) {
          words.push({ w, at, fresh });
          fresh = false;
        }
      }
    }

    const MAX = 16;
    const MIN = 6;
    const chunks = [];
    let cur = [];
    const cut = (n) => {
      const part = cur.slice(0, n);
      cur = cur.slice(n);
      if (part.length) chunks.push({ start: part[0].at, words: part.map((x) => x.w) });
    };
    for (const x of words) {
      const last = cur[cur.length - 1];
      if (last) {
        const gap = x.at - last.at;
        if (x.fresh || gap > 1.2 || /[.?!]["']?$/.test(last.w) || (cur.length >= MIN && gap > 0.6)) {
          cut(cur.length);
        } else if (cur.length >= MAX) {
          // Too long: split at the longest pause.
          let best = MIN;
          for (let i = MIN; i < cur.length; i++) {
            if (cur[i].at - cur[i - 1].at > cur[best].at - cur[best - 1].at) best = i;
          }
          cut(best);
        }
      }
      cur.push(x);
    }
    cut(cur.length);
    return chunks;
  },

  // Does the text on screen come from these phrases, close to time t?
  matches(chunks, shown, t) {
    const near = new Set();
    for (const c of chunks) {
      if (c.start > t - 25 && c.start < t + 5) c.words.forEach((w) => near.add(w));
    }
    return shown.filter((w) => near.has(w)).length >= shown.length / 2;
  },
};

if (typeof module !== 'undefined') module.exports = SubtitleText;
