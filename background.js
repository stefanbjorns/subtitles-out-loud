// Relays messages between the page (Netflix or YouTube) and the helper on the Mac.
const HOST = 'io.github.stefanbjorns.subtitles_out_loud';

chrome.runtime.onConnect.addListener((page) => {
  if (page.name !== 'subtitles-out-loud') return;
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
