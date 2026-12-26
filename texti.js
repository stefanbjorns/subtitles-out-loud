// Textavinnsla án tenginga við vafrann, svo hægt sé að prófa hana með `node --test`.
const TalvelTexti = {
  // Fjarlægir hljóðlýsingar eins og [tónlist] eða (andvarpar) og bandstrik í samtölum.
  clean(text) {
    return text
      .replace(/\[[^\]]*\]/g, ' ')
      .replace(/\([^)]*\)/g, ' ')
      .replace(/^[-–—]\s*/gm, '')
      .replace(/\s+/g, ' ')
      .trim();
  },

  // YouTube birtir orð fyrir orð og rúllar línum burt, svo hornklofi getur verið
  // hálfur á skjánum: opnaður en ólokaður, eða lokaður en byrjunin farin.
  cleanYoutube(text) {
    return TalvelTexti.clean(
      text
        .replace(/\[[^\]]*\]/g, ' ')
        .replace(/^[^\[\]]*\]/, ' ')
        .replace(/\[[^\]]*$/, ' ')
        .replace(/>>+|[♪♫]/g, ' ')
    );
  },

  // Skilar orðunum í `next` sem voru ekki þegar á skjánum í `prev`:
  // finnur lengsta enda á `prev` sem er líka upphafið á `next`.
  newWords(prev, next) {
    for (let k = Math.min(prev.length, next.length); k > 0; k--) {
      const tail = prev.slice(prev.length - k);
      if (tail.every((w, i) => w === next[i])) return next.slice(k);
    }
    return next;
  },

  // Breytir tímasettum texta YouTube (json3) í setningarbúta: [{ start, words }], tími í sekúndum.
  buildChunks(events) {
    const words = [];
    let inside = false; // innan hornklofa
    let fresh = false; // næsta orð byrjar nýjan bút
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
        for (const w of TalvelTexti.cleanYoutube(text).split(' ').filter(Boolean)) {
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
          // Of langt: skiptum þar sem þögnin er lengst.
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

  // Er textinn á skjánum úr þessum bútum, nálægt tímanum t?
  matches(chunks, shown, t) {
    const near = new Set();
    for (const c of chunks) {
      if (c.start > t - 25 && c.start < t + 5) c.words.forEach((w) => near.add(w));
    }
    return shown.filter((w) => near.has(w)).length >= shown.length / 2;
  },
};

if (typeof module !== 'undefined') module.exports = TalvelTexti;
