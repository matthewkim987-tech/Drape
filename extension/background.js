// Drape extension: fetches the product images (any store, no CORS limits here), stores the bundle and opens Drape.
const DRAPE_URL = 'https://matthewkim987-tech.github.io/Drape/';

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.id || !/^https?:/.test(tab.url || '')) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: 'drape-collect' });
  } catch (e) {
    // page was open before the extension was installed: add the collector now
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['content.js'] });
    await chrome.tabs.sendMessage(tab.id, { type: 'drape-collect' });
  }
});

function b64(buf) {
  const bytes = new Uint8Array(buf); let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

async function toDataUrl(url, maxSide) {
  const r = await fetch(url, { credentials: 'omit' });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const bm = await createImageBitmap(await r.blob());
  if (bm.width < 120 || bm.height < 120) throw new Error('too small');
  const k = Math.min(1, maxSide / Math.max(bm.width, bm.height));
  const c = new OffscreenCanvas(Math.round(bm.width * k), Math.round(bm.height * k)), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(bm, 0, 0, c.width, c.height);
  const out = await c.convertToBlob({ type: 'image/jpeg', quality: 0.9 });
  return 'data:image/jpeg;base64,' + b64(await out.arrayBuffer());
}

chrome.runtime.onMessage.addListener((msg, sender, reply) => {
  if (msg.type !== 'drape-send') return;
  (async () => {
    const p = msg.payload, photos = [], charts = [];
    for (const u of p.images || []) { if (photos.length >= 4) break; try { photos.push(await toDataUrl(u, 1600)); } catch (e) {} }
    for (const u of p.chartImages || []) { if (charts.length >= 2) break; try { charts.push(await toDataUrl(u, 2000)); } catch (e) {} }
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await chrome.storage.local.set({ ['imp_' + id]: { ...p, id, photos, charts, images: undefined, chartImages: undefined, at: Date.now() } });
    // tidy up bundles Drape never picked up
    const all = await chrome.storage.local.get(null);
    const old = Object.keys(all).filter(k => k.startsWith('imp_') && Date.now() - (all[k].at || 0) > 36e5);
    if (old.length) await chrome.storage.local.remove(old);
    await chrome.tabs.create({ url: DRAPE_URL + '#import=' + id, index: sender.tab ? sender.tab.index + 1 : undefined });
    reply({ ok: true, photos: photos.length, charts: charts.length });
  })().catch(e => reply({ ok: false, error: String(e) }));
  return true;
});
