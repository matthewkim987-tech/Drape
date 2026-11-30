// Drape extension: reads the product on the page you're looking at (photos, name, sizes, size chart).
(() => {
  if (window.__drapeLoaded) return;
  window.__drapeLoaded = true;

  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const abs = (u) => { try { return new URL(u, location.href).href; } catch (e) { return null; } };
  const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- product data the store publishes ----------
  function ldProducts(root = document) {
    const out = [];
    for (const s of $$('script[type="application/ld+json"]', root)) {
      let j; try { j = JSON.parse(s.textContent); } catch (e) { continue; }
      const walk = (o) => {
        if (!o || typeof o !== 'object') return;
        if (Array.isArray(o)) { o.forEach(walk); return; }
        if ([].concat(o['@type'] || []).some((t) => /Product/i.test(t))) out.push(o);
        if (o['@graph']) walk(o['@graph']);
        if (o.mainEntity) walk(o.mainEntity);
        if (o.hasVariant) walk(o.hasVariant);
      };
      walk(j);
    }
    return out;
  }
  const imgList = (v) => [].concat(v || []).map((x) => (typeof x === 'string' ? x : x && (x.url || x.contentUrl))).filter(Boolean).map(abs).filter(Boolean);

  async function shopifyProduct() {
    const m = location.pathname.match(/^(.*?\/products\/[^/?#.]+)/);
    if (!m) return null;
    try {
      const r = await fetch(m[1] + '.js', { credentials: 'same-origin', headers: { Accept: 'application/json' } });
      if (!r.ok) return null;
      const j = await r.json();
      return j && j.title ? j : null;
    } catch (e) { return null; }
  }

  function looksLikeProduct() {
    return ldProducts().length > 0 ||
      !!document.querySelector('meta[property="og:type"][content*="product" i], meta[property="product:price:amount"]') ||
      /\/(products?|p|dp|item|shop)\/[^/]+/i.test(location.pathname);
  }

  // ---------- photos ----------
  const keyOf = (u) => { try { const x = new URL(u); return x.hostname + x.pathname.replace(/(_\d+x\d*|_\d*x\d+)(?=\.)/, ''); } catch (e) { return u; } };
  function bestSrc(img) {
    let best = img.currentSrc || img.src, bw = 0;
    const ss = img.getAttribute('srcset') || img.getAttribute('data-srcset') || '';
    for (const part of ss.split(',')) {
      const [u, w] = part.trim().split(/\s+/);
      const n = parseInt(w) || 0;
      if (u && n > bw) { bw = n; best = u; }
    }
    return abs(best || img.getAttribute('data-src'));
  }
  function galleryImages() {
    const vh = innerHeight, out = [];
    for (const img of $$('img')) {
      const r = img.getBoundingClientRect(), src = bestSrc(img);
      if (!src || /\.svg(\?|$)|logo|icon|sprite|payment|badge|avatar/i.test(src + ' ' + (img.alt || '') + ' ' + img.className)) continue;
      const area = r.width * r.height;
      if (r.width < 220 || r.height < 220 || r.top > vh * 1.6 || r.bottom < -vh) continue;
      out.push({ src, area });
    }
    return out.sort((a, b) => b.area - a.area).map((x) => x.src);
  }

  // ---------- size chart ----------
  const SIZE_TOK = /\b(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|\d{2})\b/;
  const MEAS = /(chest|bust|waist|hip|length|inseam|sleeve|shoulder|pit|thigh|rise|leg opening|foot|heel|width|cm|inch|in\.)/i;
  function tableText(t) {
    const rows = $$('tr', t).map((tr) => $$('th,td', tr).map((c) => clean(c.textContent)).join(' | ')).filter((l) => l.replace(/[| ]/g, ''));
    let cap = clean((t.querySelector('caption') || {}).textContent || '');
    // units often sit in a heading just above the table
    let p = t.previousElementSibling, hops = 0;
    while (!cap && p && hops++ < 3) { const tx = clean(p.textContent); if (tx && tx.length < 120) cap = tx; p = p.previousElementSibling; }
    return (cap ? cap + '\n' : '') + rows.join('\n');
  }
  function chartTables(root = document) {
    const out = [];
    for (const t of $$('table', root)) {
      if ($$('tr', t).length < 2) continue;
      const tx = tableText(t);
      if (/\d/.test(tx) && MEAS.test(tx) && SIZE_TOK.test(tx)) out.push(tx);
    }
    // grids built from divs inside a size-guide container
    for (const el of $$('[class*="size-chart" i],[class*="sizechart" i],[class*="size-guide" i],[class*="sizeguide" i],[id*="size-chart" i],[id*="size-guide" i],[id*="sizeguide" i]', root)) {
      if (el.querySelector('table')) continue;
      const tx = (el.innerText || el.textContent || '').trim();
      if (tx.length > 30 && tx.length < 6000 && /\d/.test(tx) && MEAS.test(tx)) out.push(tx);
    }
    return [...new Set(out)].slice(0, 4);
  }
  function chartImages(root = document) {
    return [...new Set($$('img', root).filter((img) => /size[\s_-]?(chart|guide)|sizing|measur/i.test([img.src, img.alt, img.className, img.parentElement && img.parentElement.className].join(' '))).map(bestSrc).filter(Boolean))].slice(0, 2);
  }
  async function openSizeGuide() {
    const re = /^(size (chart|guide)|sizing( guide| chart| info)?|find (my|your) (size|fit)|size ?& ?fit|fit guide|view size (chart|guide))$/i;
    const el = $$('button,a,[role="button"],summary,span,div,p').find((e) => e.offsetParent && re.test(clean(e.textContent)) && e.children.length < 4);
    if (!el) return null;
    const href = el.tagName === 'A' && el.getAttribute('href');
    if (href && !href.startsWith('#') && !/^javascript:/i.test(href)) {
      const u = abs(href);
      if (u && new URL(u).origin === location.origin) {
        try {
          const doc = new DOMParser().parseFromString(await (await fetch(u, { credentials: 'same-origin' })).text(), 'text/html');
          return { tables: chartTables(doc), images: chartImages(doc).map(abs) };
        } catch (e) { return null; }
      }
      return null;
    }
    el.click();
    await sleep(1500);
    const res = { tables: chartTables(), images: chartImages() };
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return res;
  }

  function sizeOptions(sp) {
    if (sp) {
      const i = (sp.options || []).findIndex((o) => /size|waist/i.test(typeof o === 'string' ? o : o.name));
      if (i >= 0) {
        const o = sp.options[i];
        if (o.values) return o.values.map(String);
        return [...new Set((sp.variants || []).map((v) => v['option' + (i + 1)]).filter(Boolean))];
      }
    }
    const sel = $$('select').find((s) => /size/i.test(s.name + s.id + (s.getAttribute('aria-label') || '')));
    if (sel) return [...sel.options].map((o) => clean(o.textContent)).filter((t) => t && !/select|choose/i.test(t)).slice(0, 12);
    const okLab = (t) => t && t.length <= 16 && /\d|^(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL)(\s*\/\s*(XS|S|M|L|XL|XXL))?$|^(one size|os|osfa|osfm|adjustable)$/i.test(t) && !/select|choose|guide|chart/i.test(t);
    const fs = $$('fieldset').find((f) => /size/i.test(clean((f.querySelector('legend') || {}).textContent)));
    if (fs) { const v = $$('label,button', fs).map((b) => clean(b.textContent)).filter(okLab); if (v.length) return [...new Set(v)].slice(0, 30); }
    // radio buttons named for size (common on shoe sites)
    const radios = $$('input[type="radio"]').filter((r) => /size/i.test(r.name + r.id));
    if (radios.length) { const v = radios.map((r) => clean((r.id && document.querySelector(`label[for="${CSS.escape(r.id)}"]`) || r.closest('label') || {}).textContent || r.value)).filter(okLab); if (v.length) return [...new Set(v)].slice(0, 30); }
    // any group of short size buttons inside a container labelled as size
    const box = $$('[class*="size" i],[id*="size" i],[data-testid*="size" i],[aria-label*="size" i]').find((el) => { const k = $$('button,label,li,a,[role="radio"],[role="option"]', el).filter((b) => okLab(clean(b.textContent))); return k.length >= 3 && k.length <= 40; });
    if (box) return [...new Set($$('button,label,li,a,[role="radio"],[role="option"]', box).map((b) => clean(b.textContent)).filter(okLab))].slice(0, 30);
    return [];
  }

  // ---------- collect and send ----------
  async function collect() {
    toast('Reading this product…');
    const ld = ldProducts()[0], sp = await shopifyProduct();
    const og = (p) => (document.querySelector(`meta[property="${p}"]`) || {}).content;
    const name = clean((sp && sp.title) || (ld && ld.name) || og('og:title') || (document.querySelector('h1') || {}).textContent || document.title).slice(0, 80);

    const seen = new Set(), images = [];
    const add = (u) => { if (!u) return; u = u.startsWith('//') ? location.protocol + u : abs(u); if (!u) return; const k = keyOf(u); if (!seen.has(k)) { seen.add(k); images.push(u); } };
    if (sp) (sp.images || []).forEach(add);
    if (ld) imgList(ld.image).forEach(add);
    add(og('og:image'));
    galleryImages().forEach(add);

    let tables = chartTables(), cImgs = chartImages();
    if (!tables.length && !cImgs.length) {
      const g = await openSizeGuide();
      if (g) { tables = g.tables; cImgs = g.images; }
    }
    // a product description often carries garment measurements
    const desc = clean((sp && sp.description && new DOMParser().parseFromString(sp.description, 'text/html').body.textContent) || (ld && ld.description) || '');

    const payload = {
      url: location.href.split('#')[0],
      store: location.hostname.replace(/^www\./, ''),
      name,
      sizes: sizeOptions(sp),
      images: images.filter((u) => !cImgs.includes(u)).slice(0, 8),
      chartImages: cImgs,
      chartText: tables.join('\n\n'),
      description: desc.slice(0, 1500),
    };
    if (!payload.images.length) { toast('Couldn’t find product photos on this page.', true); return; }
    toast('Opening Drape…');
    chrome.runtime.sendMessage({ type: 'drape-send', payload }, (r) => {
      if (chrome.runtime.lastError || !r || !r.ok) toast('Something went wrong sending this to Drape.', true);
      else toast(`Sent ${r.photos} photo${r.photos === 1 ? '' : 's'}${tables.length ? ' and the size chart' : r.charts ? ' and the size chart image' : ''} to Drape.`);
    });
  }

  // ---------- small UI on product pages ----------
  let host, root;
  function ui() {
    if (host) return;
    host = document.createElement('div');
    host.style.cssText = 'position:fixed;right:18px;bottom:18px;z-index:2147483646;';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>
      .b{font:600 14px/1 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;display:flex;align-items:center;gap:8px;background:#111;color:#fff;border:0;border-radius:999px;padding:12px 16px;cursor:pointer;box-shadow:0 6px 22px rgba(0,0,0,.25)}
      .b:hover{background:#333}.x{background:none;border:0;color:#aaa;font-size:16px;cursor:pointer;padding:0 0 0 4px}
      .t{font:13px/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;background:#fff;color:#111;border-radius:12px;padding:10px 14px;margin-bottom:8px;box-shadow:0 6px 22px rgba(0,0,0,.18);max-width:260px;display:none}
      .t.bad{color:#b42318}</style>
      <div class="t" id="t"></div>
      <button class="b" id="go">Try on in Drape<span class="x" id="x" title="Hide on this page">×</span></button>`;
    root.getElementById('go').addEventListener('click', (e) => { if (e.target.id === 'x') { host.remove(); return; } collect(); });
    document.documentElement.appendChild(host);
  }
  let tt;
  function toast(msg, bad) {
    ui();
    const t = root.getElementById('t');
    t.textContent = msg; t.className = 't' + (bad ? ' bad' : ''); t.style.display = 'block';
    clearTimeout(tt); tt = setTimeout(() => (t.style.display = 'none'), 5000);
  }

  chrome.runtime.onMessage.addListener((m) => { if (m.type === 'drape-collect') collect(); });
  const check = () => { if (looksLikeProduct()) ui(); };
  check(); setTimeout(check, 2500);
})();
