// Runs in the YouTube page itself. When CC is turned on, the player downloads all the
// auto-generated captions with timings; a copy of that response is sent to content.js.
(() => {
  const tracks = new Map();
  const send = (t) => window.postMessage({ subtitlesOutLoud: 'track', ...t }, location.origin);

  function onLoad() {
    try {
      const q = new URL(this.responseURL || this.captionUrl, location.href).searchParams;
      if (q.get('kind') !== 'asr') return;
      const data = typeof this.response === 'string' ? JSON.parse(this.response) : this.response;
      if (!data || !Array.isArray(data.events)) return;
      const video = q.get('v');
      const track = { video, key: [video, q.get('lang'), q.get('tlang')].join('|'), events: data.events };
      tracks.delete(track.key);
      tracks.set(track.key, track);
      if (tracks.size > 5) tracks.delete(tracks.keys().next().value);
      send(track);
    } catch (e) { /* unknown format: content.js then reads from the screen */ }
  }

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (String(url).includes('/api/timedtext')) {
      this.captionUrl = String(url);
      this.addEventListener('load', onLoad, { once: true });
    }
    return open.apply(this, arguments);
  };

  // content.js starts later and then asks for whatever has already arrived.
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.subtitlesOutLoud === 'hello') tracks.forEach(send);
  });
})();
