// Keyrir í síðunni sjálfri á YouTube. Spilarinn sækir allan sjálfvirka textann með
// tímasetningum þegar kveikt er á CC; hér er afrit af svarinu sent til content.js.
(() => {
  const tracks = new Map();
  const send = (t) => window.postMessage({ talvel: 'track', ...t }, location.origin);

  function onLoad() {
    try {
      const q = new URL(this.responseURL || this.talvelUrl, location.href).searchParams;
      if (q.get('kind') !== 'asr') return;
      const data = typeof this.response === 'string' ? JSON.parse(this.response) : this.response;
      if (!data || !Array.isArray(data.events)) return;
      const video = q.get('v');
      const track = { video, key: [video, q.get('lang'), q.get('tlang')].join('|'), events: data.events };
      tracks.delete(track.key);
      tracks.set(track.key, track);
      if (tracks.size > 5) tracks.delete(tracks.keys().next().value);
      send(track);
    } catch (e) { /* óþekkt snið: content.js les þá af skjánum */ }
  }

  const open = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    if (String(url).includes('/api/timedtext')) {
      this.talvelUrl = String(url);
      this.addEventListener('load', onLoad, { once: true });
    }
    return open.apply(this, arguments);
  };

  // content.js ræsist seinna og biður þá um það sem er þegar komið.
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.talvel === 'hello') tracks.forEach(send);
  });
})();
