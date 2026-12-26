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
};

if (typeof module !== 'undefined') module.exports = TalvelTexti;
