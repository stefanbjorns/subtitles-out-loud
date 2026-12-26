// Milliliður á milli síðunnar (Netflix eða YouTube) og hjálparforritsins á Makkanum.
// Heitið er frá því viðbótin var bara fyrir Netflix. Það er skráð hjá Chrome, svo það helst óbreytt.
const HOST = 'is.talvel.netflix';

chrome.runtime.onConnect.addListener((page) => {
  if (page.name !== 'talvel') return;
  let native = null;

  try {
    native = chrome.runtime.connectNative(HOST);
  } catch (e) {
    page.postMessage({ type: 'unavailable' });
    return;
  }

  native.onMessage.addListener((msg) => page.postMessage(msg));
  native.onDisconnect.addListener(() => {
    native = null;
    try { page.postMessage({ type: 'unavailable' }); } catch (e) {}
  });

  page.onMessage.addListener((msg) => { if (native) native.postMessage(msg); });
  page.onDisconnect.addListener(() => { if (native) native.disconnect(); });
});
