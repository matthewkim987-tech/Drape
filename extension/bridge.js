// Runs on the Drape site: hands the product bundle from the extension to the page.
(async () => {
  const m = location.hash.match(/import=([a-z0-9]+)/i);
  if (!m) return;
  const key = 'imp_' + m[1], got = await chrome.storage.local.get(key), payload = got[key];
  if (!payload) return;
  let done = false, tries = 0;
  window.addEventListener('message', (e) => {
    if (e.source === window && e.data && e.data.type === 'drape-import-ok' && e.data.id === payload.id) {
      done = true; chrome.storage.local.remove(key);
    }
  });
  const send = () => {
    if (done || tries++ > 60) return;
    window.postMessage({ type: 'drape-import', payload }, '*');
    setTimeout(send, 500);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', send); else send();
})();
