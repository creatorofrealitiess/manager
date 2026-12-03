/* BookTok Studio — Slide Builder + Send to TikTok
 *
 * Builds finished TikTok slides from a post's photos/excerpts with text drawn
 * in TikTok Sans (the font TikTok's in-app text uses), then sends them to the
 * matching pen-name account's TikTok inbox via the "tiktok" Cloud Functions.
 *
 * Relies on globals from index.html: user, db, storage, curAuthor, curPostId,
 * postsCache, allPosts, edImgs, uploadToStorage, isBase64, toast, esc.
 */
(function () {
  'use strict';

  const FONT = 'TT Slides';
  const W = 1080; // output width for every slide
  const EMOJI_FONTS = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji"';
  const DEF_STYLE = { size: 0.054, weight: 575, outline: 0.08, lineH: 1.18, wrap: 0.72 };
  const DEF_HOOK = { type: 'hook', bg: 0, text: '', y: 0.52, dim: 0 };
  const DEF_CARD = { type: 'card', bg: 0, card: 1, text: '', cardW: 0.68, cardY: 0.53, dim: 0 };
  const isEmojiWord = (w) => /\p{Extended_Pictographic}/u.test(w) && !/[\p{L}\p{N}]/u.test(w);

  // ---------- styles + font ----------
  const css = `
@font-face{font-family:"${FONT}";src:url("fonts/tiktok-sans-o30-latin.woff2") format("woff2");font-weight:300 900;font-display:block;unicode-range:U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD}
@font-face{font-family:"${FONT}";src:url("fonts/tiktok-sans-o30-latin-ext.woff2") format("woff2");font-weight:300 900;font-display:block;unicode-range:U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF}
.sb-wrap{background:var(--bg-card);border:1px solid var(--border);border-radius:14px;padding:14px}
.sb-strip{display:flex;gap:8px;overflow-x:auto;padding-bottom:6px;align-items:flex-start}
.sb-th{flex:0 0 auto;width:76px;border-radius:8px;overflow:hidden;border:2px solid transparent;cursor:pointer;position:relative;background:#111}
.sb-th.on{border-color:var(--accent)}
.sb-th canvas{width:100%;display:block}
.sb-th span{position:absolute;top:3px;left:4px;font-size:.62rem;font-weight:700;color:#fff;text-shadow:0 1px 2px #000}
.sb-add{flex:0 0 auto;width:76px;height:120px;border:2px dashed var(--border);border-radius:8px;display:flex;align-items:center;justify-content:center;color:var(--txt3);font-size:1.4rem;cursor:pointer;background:none}
.sb-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:14px;margin-top:12px}
@media(max-width:600px){.sb-main{grid-template-columns:1fr}}
.sb-prev{background:#111;border-radius:10px;overflow:hidden;align-self:start}
.sb-prev canvas{width:100%;display:block}
.sb-seg{display:flex;gap:4px;background:var(--bg-warm);border-radius:8px;padding:3px;margin-bottom:10px}
.sb-seg button{flex:1;border:0;background:none;padding:7px 4px;border-radius:6px;font:600 .72rem 'DM Sans',sans-serif;color:var(--txt2);cursor:pointer}
.sb-seg button.on{background:var(--white);color:var(--txt);box-shadow:var(--sh-s)}
.sb-lab{font-size:.68rem;font-weight:600;text-transform:uppercase;letter-spacing:.4px;color:var(--txt3);margin:10px 0 5px;display:flex;justify-content:space-between;align-items:center}
.sb-lab b{font-weight:600;color:var(--txt2);text-transform:none;letter-spacing:0}
.sb-pick{display:flex;gap:5px;overflow-x:auto}
.sb-pick img{width:40px;height:56px;object-fit:cover;border-radius:5px;border:2px solid transparent;cursor:pointer;flex:0 0 auto}
.sb-pick img.on{border-color:var(--accent)}
.sb-rng{width:100%;accent-color:var(--accent)}
.sb-ta{width:100%;min-height:64px;border:1px solid var(--border);border-radius:8px;padding:8px;font:.85rem 'DM Sans',sans-serif;resize:vertical;background:var(--white);color:var(--txt)}
.sb-mini{border:1px solid var(--border);background:var(--white);border-radius:6px;padding:3px 8px;font:600 .66rem 'DM Sans',sans-serif;color:var(--txt2);cursor:pointer}
.sb-row{display:flex;gap:6px;flex-wrap:wrap}
.sb-btns{display:flex;gap:8px;margin-top:14px}
.sb-btns .sv-btn{flex:1}
.sb-note{font-size:.72rem;color:var(--txt3);margin-top:8px;line-height:1.4}
.sb-sent{display:inline-block;font-size:.7rem;font-weight:600;padding:3px 8px;border-radius:20px;background:var(--posted-bg);color:var(--posted);margin-left:6px}
.tt-ov{position:fixed;inset:0;background:rgba(26,24,21,.45);z-index:300;display:flex;align-items:flex-end;justify-content:center}
.tt-md{width:100%;max-width:520px;max-height:90vh;overflow:auto;background:var(--bg-card);border-radius:18px 18px 0 0;padding:20px;box-shadow:0 -8px 40px rgba(0,0,0,.15)}
@media(min-width:601px){.tt-ov{align-items:center}.tt-md{border-radius:18px}}
.tt-md h3{margin:0 0 4px;font:700 1.05rem 'DM Sans',sans-serif}
.tt-md select{width:100%;padding:9px;border:1px solid var(--border);border-radius:8px;font:.85rem 'DM Sans',sans-serif;background:var(--white);color:var(--txt)}
.tt-thumbs{display:flex;gap:6px;overflow-x:auto;margin-top:6px}
.tt-thumbs img{height:110px;border-radius:6px}
.tt-log{font-size:.78rem;color:var(--txt2);margin-top:10px;min-height:1.2em}
`;
  const st = document.createElement('style');
  st.textContent = css;
  document.head.appendChild(st);
  const fontReady = Promise.all([300, 575, 900].map((w) => document.fonts.load(`${w} 40px "${FONT}"`))).catch(() => {});

  // ---------- image loading ----------
  const imgCache = new Map();
  function loadImg(src) {
    if (imgCache.has(src)) return imgCache.get(src);
    const p = new Promise((res, rej) => {
      const i = new Image();
      if (!String(src).startsWith('data:')) i.crossOrigin = 'anonymous';
      i.onload = () => res(i);
      i.onerror = () => { imgCache.delete(src); rej(new Error('Could not load an image')); };
      i.src = src;
    });
    imgCache.set(src, p);
    return p;
  }

  // ---------- TikTok-style text ----------
  function fontStr(size, weight) {
    return `${weight} ${size}px "${FONT}", ${EMOJI_FONTS}, sans-serif`;
  }
  function lineWidth(ctx, line, wsp) {
    const words = line.split(' ');
    const sp = ctx.measureText(' ').width + wsp;
    return words.reduce((s, w) => s + ctx.measureText(w).width, 0) + (words.length - 1) * sp;
  }
  function wrapText(ctx, text, maxW, wsp) {
    const out = [];
    for (const para of String(text).replace(/\r/g, '').split('\n')) {
      if (!para.trim()) { out.push(''); continue; }
      let line = '';
      for (const w of para.split(/\s+/).filter(Boolean)) {
        const t = line ? line + ' ' + w : w;
        if (!line || lineWidth(ctx, t, wsp) <= maxW) line = t;
        else { out.push(line); line = w; }
      }
      out.push(line);
    }
    while (out.length && out[out.length - 1] === '') out.pop();
    return out;
  }
  function eachWord(ctx, line, cx, y, wsp, fn) {
    const sp = ctx.measureText(' ').width + wsp;
    let x = cx - lineWidth(ctx, line, wsp) / 2;
    for (const w of line.split(' ')) {
      fn(w, x, y);
      x += ctx.measureText(w).width + sp;
    }
  }
  // Draws white text with a thin black outline + soft shadow, like TikTok's
  // in-app text. anchor: 'center' (y = middle of block) or 'bottom'.
  function drawTikTokText(ctx, text, o) {
    if (!String(text).trim()) return null;
    ctx.save();
    ctx.font = fontStr(o.size, o.weight);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    const wsp = o.size * 0.015;
    const lines = wrapText(ctx, text, o.wrapW, wsp);
    const L = o.size * o.lineH;
    const total = L * lines.length;
    const top = o.anchor === 'bottom' ? o.y - total : o.y - total / 2;
    const ring = Math.max(1, o.size * o.outline);
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;
    ctx.strokeStyle = '#000';
    ctx.lineWidth = ring * 2;
    const each = (fn) => lines.forEach((l, i) => l && eachWord(ctx, l, o.cx, top + L * i + L / 2, wsp, fn));
    // soft drop shadow under the outline
    ctx.shadowColor = 'rgba(0,0,0,.38)';
    ctx.shadowBlur = o.size / 8;
    ctx.shadowOffsetY = o.size * 0.04;
    each((w, x, y) => { if (!isEmojiWord(w)) ctx.strokeText(w, x, y); });
    ctx.shadowColor = 'transparent';
    // crisp outline, then white fill on top (outline sits outside the letters)
    each((w, x, y) => { if (!isEmojiWord(w)) ctx.strokeText(w, x, y); });
    ctx.fillStyle = '#fff';
    each((w, x, y) => ctx.fillText(w, x, y));
    ctx.restore();
    return { top, bottom: top + total };
  }

  // ---------- slide rendering ----------
  const clampIdx = (i, imgs) => Math.max(0, Math.min(imgs.length - 1, i | 0));

  const ASPECTS = { orig: null, '9:16': 16 / 9, '3:4': 4 / 3, '4:5': 5 / 4, '1:1': 1 };
  // source rectangle after trimming crop {t,b,l,r} (fractions of the image)
  function cropRect(im, cr) {
    const iw = im.naturalWidth, ih = im.naturalHeight;
    const c = cr || {}; const t = c.t || 0, b = c.b || 0, l = c.l || 0, r = c.r || 0;
    return { sx: iw * l, sy: ih * t, sw: Math.max(1, iw * (1 - l - r)), sh: Math.max(1, ih * (1 - t - b)) };
  }
  // draw a source rect to fill the whole canvas (cover), panned by px/py (0..1)
  function drawCover(ctx, im, src, Wd, Hd, px, py) {
    const scale = Math.max(Wd / src.sw, Hd / src.sh);
    const vw = Wd / scale, vh = Hd / scale;
    const sx = src.sx + (src.sw - vw) * (px == null ? 0.5 : px);
    const sy = src.sy + (src.sh - vh) * (py == null ? 0.5 : py);
    ctx.drawImage(im, sx, sy, vw, vh, 0, 0, Wd, Hd);
  }
  function slideHeight(src, aspect) {
    const r = ASPECTS[aspect || 'orig'];
    return Math.round(r ? W * r : src.sh * W / src.sw);
  }

  async function renderSlide(s, imgs, style) {
    await fontReady;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!imgs.length) { c.width = W; c.height = W * 16 / 9; return c; }
    const T = { size: style.size * W, weight: style.weight, outline: style.outline, lineH: style.lineH, wrapW: style.wrap * W, cx: W / 2 };

    if (s.type === 'full') {
      const im = await loadImg(imgs[clampIdx(s.card, imgs)]);
      const src = cropRect(im, s.crop);
      c.width = W; c.height = slideHeight(src, s.aspect);
      drawCover(ctx, im, src, W, c.height, s.panX, s.panY);
      return c;
    }
    const bg = await loadImg(imgs[clampIdx(s.bg, imgs)]);
    const bsrc = cropRect(bg, null);
    c.width = W; c.height = slideHeight(bsrc, s.aspect);
    const H = c.height;
    drawCover(ctx, bg, bsrc, W, H, s.panX, s.panY);
    if (s.dim > 0) { ctx.fillStyle = `rgba(0,0,0,${s.dim})`; ctx.fillRect(0, 0, W, H); }

    if (s.type === 'card') {
      const cim = await loadImg(imgs[clampIdx(s.card, imgs)]);
      const src = cropRect(cim, s.crop);
      const cw = W * s.cardW;
      const ch = src.sh * cw / src.sw;
      const cx = (W - cw) / 2;
      const cy = H * s.cardY - ch / 2;
      ctx.drawImage(cim, src.sx, src.sy, src.sw, src.sh, cx, cy, cw, ch);
      // title sits on the card's top edge, overlapping it slightly
      drawTikTokText(ctx, s.text, { ...T, y: cy + T.size * 0.45, anchor: 'bottom' });
    } else {
      drawTikTokText(ctx, s.text, { ...T, y: H * s.y, anchor: 'center' });
    }
    return c;
  }

  // ---------- builder state ----------
  let plan = [], style = { ...DEF_STYLE }, sel = 0, post = {}, built = [], tiktok = null, dirtyBuild = false;

  function defaultPlan(p, imgs) {
    if (!imgs.length) return [];
    const field = (id, fb) => { const el = document.getElementById(id); return (el && el.value) || fb || ''; };
    const out = [{ ...DEF_HOOK, text: field('hookI', p.hook) }];
    for (let i = 1; i < imgs.length; i++) out.push({ ...DEF_CARD, card: i, text: i === 1 ? field('slideI', p.slideshowTitle) : '' });
    return out;
  }

  // Called by index.html's renderEd() after the editor HTML is in place.
  function mount(p) {
    post = p || {};
    const cfg = post.slideCfg;
    plan = cfg && Array.isArray(cfg.plan) && cfg.plan.length ? cfg.plan.map((s) => ({ ...(s.type === 'card' ? DEF_CARD : DEF_HOOK), ...s })) : defaultPlan(post, edImgs);
    style = { ...DEF_STYLE, ...(cfg && cfg.style) };
    built = Array.isArray(post.builtImages) ? post.builtImages.slice() : [];
    tiktok = post.tiktok || null;
    sel = 0;
    dirtyBuild = false;
    draw();
  }

  // Extra fields doSavePost() must keep, so saving never wipes them.
  function saveFields() {
    return {
      slideCfg: plan.length ? { plan, style } : null,
      builtImages: built.length ? built : null,
      tiktok: tiktok || null,
    };
  }

  function root() { return document.getElementById('slBuilder'); }

  function draw() {
    const el = root();
    if (!el) return;
    if (!edImgs.length) {
      el.innerHTML = `<div class="sb-wrap"><div class="sb-note">Add your photo and excerpt images above, then build TikTok-ready slides here.</div></div>`;
      return;
    }
    if (!plan.length) plan = defaultPlan(post, edImgs);
    sel = Math.min(sel, plan.length - 1);
    const s = plan[sel];
    const pick = (field) => `<div class="sb-pick">${edImgs.map((src, i) => `<img src="${src}" class="${s[field] === i ? 'on' : ''}" data-f="${field}" data-i="${i}" crossorigin="anonymous">`).join('')}</div>`;
    const rng = (key, label, min, max, step, val, fmt) =>
      `<div class="sb-lab">${label}<b id="sbv_${key}">${fmt(val)}</b></div><input class="sb-rng" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-k="${key}">`;
    const pct = (v) => Math.round(v * 100) + '%';
    const sentPill = tiktok && tiktok.sentAt ? `<span class="sb-sent">Sent to TikTok ${new Date(tiktok.sentAt).toLocaleDateString()}</span>` : '';

    el.innerHTML = `<div class="sb-wrap">
  <div class="sb-strip" id="sbStrip">${plan.map((_, i) => `<div class="sb-th ${i === sel ? 'on' : ''}" data-sel="${i}"><span>${i + 1}</span><canvas></canvas></div>`).join('')}<button class="sb-add" id="sbAdd" title="Add slide">+</button></div>
  <div class="sb-main">
    <div class="sb-prev"><canvas id="sbPrev"></canvas></div>
    <div>
      <div class="sb-seg">
        <button data-type="hook" class="${s.type === 'hook' ? 'on' : ''}">Text on photo</button>
        <button data-type="card" class="${s.type === 'card' ? 'on' : ''}">Excerpt on photo</button>
        <button data-type="full" class="${s.type === 'full' ? 'on' : ''}">Image only</button>
      </div>
      ${s.type !== 'full' ? `<div class="sb-lab">Photo</div>${pick('bg')}` : ''}
      ${s.type !== 'hook' ? `<div class="sb-lab">${s.type === 'full' ? 'Image' : 'Excerpt'}</div>${pick('card')}` : ''}
      ${s.type !== 'full' ? `<div class="sb-lab">${s.type === 'card' ? 'Title over excerpt' : 'Text'}<span class="sb-row"><button class="sb-mini" data-fill="hook">Use hook</button><button class="sb-mini" data-fill="title">Use title</button></span></div>
      <textarea class="sb-ta" id="sbText" placeholder="${s.type === 'card' ? 'Optional — e.g. “F*ck the PR.” or emojis' : 'Hook text (Enter = new line)'}">${esc(s.text || '')}</textarea>` : ''}
      ${s.type === 'hook' ? rng('y', 'Text position', 0.12, 0.88, 0.01, s.y, pct) : ''}
      ${s.type === 'card' ? rng('cardW', 'Excerpt size', 0.4, 1, 0.01, s.cardW, pct) + rng('cardY', 'Excerpt position', 0.2, 0.8, 0.01, s.cardY, pct) : ''}
      ${s.type !== 'full' ? rng('dim', 'Darken photo', 0, 0.6, 0.02, s.dim, pct) : ''}
      <div class="sb-lab">Shape <button class="sb-mini" data-act="aspAll">Apply to all slides</button></div>
      <div class="sb-seg">${Object.keys(ASPECTS).map((a) => `<button data-asp="${a}" class="${(s.aspect || 'orig') === a ? 'on' : ''}">${a === 'orig' ? 'Original' : a}</button>`).join('')}</div>
      ${(s.aspect || 'orig') !== 'orig' ? rng('panX', 'Photo position ↔', 0, 1, 0.01, s.panX == null ? 0.5 : s.panX, pct) + rng('panY', 'Photo position ↕', 0, 1, 0.01, s.panY == null ? 0.5 : s.panY, pct) : ''}
      ${s.type !== 'hook' ? `<div class="sb-lab" style="margin-top:14px">Crop ${s.type === 'full' ? 'image' : 'excerpt'} <button class="sb-mini" data-act="cropReset">Reset crop</button></div>
        ${rng('crop_t', 'Top', 0, 0.45, 0.005, (s.crop || {}).t || 0, pct)}${rng('crop_b', 'Bottom', 0, 0.45, 0.005, (s.crop || {}).b || 0, pct)}
        ${rng('crop_l', 'Left', 0, 0.3, 0.005, (s.crop || {}).l || 0, pct)}${rng('crop_r', 'Right', 0, 0.3, 0.005, (s.crop || {}).r || 0, pct)}` : ''}
      <div class="sb-row" style="margin-top:10px">
        <button class="sb-mini" data-act="left">◀ Move</button><button class="sb-mini" data-act="right">Move ▶</button>
        <button class="sb-mini" data-act="dup">Duplicate</button><button class="sb-mini" data-act="del">Remove slide</button>
      </div>
      <div class="sb-lab" style="margin-top:16px;border-top:1px solid var(--border);padding-top:12px">Text style · all slides <button class="sb-mini" data-act="resetStyle">Reset</button></div>
      ${rng('S_size', 'Text size', 0.035, 0.08, 0.001, style.size, (v) => Math.round(v * W) + 'px')}
      ${rng('S_weight', 'Weight', 450, 700, 5, style.weight, (v) => v)}
      ${rng('S_outline', 'Outline', 0, 0.08, 0.002, style.outline, (v) => (v * style.size * W).toFixed(1) + 'px')}
      ${rng('S_wrap', 'Line width', 0.5, 0.92, 0.01, style.wrap, pct)}
    </div>
  </div>
  <div class="sb-btns">
    <button class="sv-btn out" id="sbBuild">${built.length ? 'Rebuild slides' : 'Build slides'}</button>
    <button class="sv-btn pri" id="sbSend">Send to TikTok</button>
  </div>
  <div class="sb-note" id="sbNote">${built.length ? `${built.length} built slide${built.length > 1 ? 's' : ''} saved${dirtyBuild ? ' — you changed things since, rebuild before sending' : ''}.` : 'Build saves finished JPEGs to this post. Send puts them in the account’s TikTok inbox as a draft.'}${sentPill}</div>
</div>`;
    wire(el);
    drawThumbs();
    drawPreview();
  }

  let prevTimer = null;
  function drawPreview() {
    cancelAnimationFrame(prevTimer);
    prevTimer = requestAnimationFrame(async () => {
      const cv = document.getElementById('sbPrev');
      if (!cv || !plan[sel]) return;
      try {
        const c = await renderSlide(plan[sel], edImgs, style);
        cv.width = c.width; cv.height = c.height;
        cv.getContext('2d').drawImage(c, 0, 0);
      } catch (e) { console.warn(e); }
    });
  }
  async function drawThumbs() {
    const ths = document.querySelectorAll('#sbStrip .sb-th canvas');
    for (let i = 0; i < ths.length; i++) {
      try {
        const c = await renderSlide(plan[i], edImgs, style);
        const t = ths[i]; if (!t.isConnected) return;
        t.width = 152; t.height = Math.round(c.height * 152 / c.width);
        t.getContext('2d').drawImage(c, 0, 0, t.width, t.height);
      } catch (e) { /* ignore */ }
    }
  }
  let thumbTimer = null;
  function changed(full) {
    dirtyBuild = built.length > 0;
    if (full) return draw();
    drawPreview();
    clearTimeout(thumbTimer);
    thumbTimer = setTimeout(drawThumbs, 250);
  }

  function wire(el) {
    el.querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => { sel = +b.dataset.sel; draw(); }));
    el.querySelector('#sbAdd').onclick = () => {
      const last = plan[plan.length - 1];
      plan.push({ ...DEF_CARD, bg: last ? last.bg || 0 : 0, card: Math.min(edImgs.length - 1, 1), text: '' });
      sel = plan.length - 1; changed(true);
    };
    el.querySelectorAll('[data-type]').forEach((b) => (b.onclick = () => {
      const s = plan[sel]; const t = b.dataset.type;
      plan[sel] = { ...(t === 'card' ? DEF_CARD : DEF_HOOK), ...s, type: t };
      if (t !== 'hook' && plan[sel].card == null) plan[sel].card = Math.min(edImgs.length - 1, 1);
      changed(true);
    }));
    el.querySelectorAll('[data-asp]').forEach((b) => (b.onclick = () => { plan[sel].aspect = b.dataset.asp; changed(true); }));
    el.querySelectorAll('.sb-pick img').forEach((im) => (im.onclick = () => { plan[sel][im.dataset.f] = +im.dataset.i; changed(true); }));
    const ta = el.querySelector('#sbText');
    if (ta) ta.oninput = () => { plan[sel].text = ta.value; changed(false); };
    el.querySelectorAll('[data-fill]').forEach((b) => (b.onclick = () => {
      const v = b.dataset.fill === 'hook' ? (document.getElementById('hookI') || {}).value : (document.getElementById('slideI') || {}).value;
      plan[sel].text = v || ''; changed(true);
    }));
    el.querySelectorAll('.sb-rng').forEach((r) => (r.oninput = () => {
      const k = r.dataset.k; const v = parseFloat(r.value);
      if (k.startsWith('S_')) style[k.slice(2)] = v;
      else if (k.startsWith('crop_')) plan[sel].crop = { ...(plan[sel].crop || {}), [k.slice(5)]: v };
      else plan[sel][k] = v;
      const lab = document.getElementById('sbv_' + k);
      if (lab) lab.textContent = k === 'S_size' ? Math.round(v * W) + 'px' : k === 'S_weight' ? v : k === 'S_outline' ? (v * style.size * W).toFixed(1) + 'px' : Math.round(v * 100) + '%';
      changed(false);
    }));
    el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'left' && sel > 0) { [plan[sel - 1], plan[sel]] = [plan[sel], plan[sel - 1]]; sel--; }
      if (a === 'right' && sel < plan.length - 1) { [plan[sel + 1], plan[sel]] = [plan[sel], plan[sel + 1]]; sel++; }
      if (a === 'dup') { plan.splice(sel + 1, 0, { ...plan[sel] }); sel++; }
      if (a === 'del') { if (plan.length > 1) { plan.splice(sel, 1); sel = Math.max(0, sel - 1); } else return toast('A post needs at least one slide'); }
      if (a === 'resetStyle') style = { ...DEF_STYLE };
      if (a === 'aspAll') { const asp = plan[sel].aspect || 'orig'; plan.forEach((x) => (x.aspect = asp)); toast('Shape applied to all slides'); }
      if (a === 'cropReset') plan[sel].crop = null;
      changed(true);
    }));
    el.querySelector('#sbBuild').onclick = build;
    el.querySelector('#sbSend').onclick = openSend;
  }

  // ---------- build: render + upload + save to post ----------
  let building = false;
  async function build() {
    if (building) return;
    if (!user || !curAuthor) return;
    if (!curPostId || edImgs.some((s) => isBase64(s))) return toast('Save the post first, then build');
    building = true;
    const btn = document.getElementById('sbBuild');
    const note = (t) => { const n = document.getElementById('sbNote'); if (n) n.textContent = t; };
    if (btn) { btn.disabled = true; btn.textContent = 'Building…'; }
    const aid = curAuthor.id, pid = curPostId;
    try {
      const urls = [];
      for (let i = 0; i < plan.length; i++) {
        note(`Rendering slide ${i + 1} of ${plan.length}…`);
        const c = await renderSlide(plan[i], edImgs, style);
        let data;
        try { data = c.toDataURL('image/jpeg', 0.92); }
        catch (e) { throw new Error('The browser blocked reading an image (storage CORS). Re-open the post and try again.'); }
        urls.push(await uploadToStorage(`users/${user.uid}/posts/${aid}/${pid}/built_${String(i + 1).padStart(2, '0')}_${Date.now().toString(36)}.jpg`, data));
      }
      const old = built.slice();
      built = urls;
      dirtyBuild = false;
      const upd = { builtImages: built, slideCfg: { plan, style }, builtAt: Date.now() };
      await db.ref(`users/${user.uid}/posts/${aid}/${pid}`).update(upd);
      if (postsCache[pid]) Object.assign(postsCache[pid], upd);
      for (const u of old) { try { await storage.refFromURL(u).delete(); } catch (e) { /* already gone */ } }
      toast('Slides built ✓');
    } catch (e) {
      toast('Build failed: ' + e.message);
    } finally {
      building = false;
      draw();
    }
  }

  // ---------- send to TikTok ----------
  let fns = null;
  const call = (name, data) => {
    if (!fns) fns = firebase.functions();
    return fns.httpsCallable(name)(data || {}).then((r) => r.data);
  };

  async function openSend() {
    if (!user || !curAuthor) return;
    if (!curPostId) return toast('Save the post first');
    if (!built.length) return toast('Build the slides first');
    if (dirtyBuild && !confirm('You changed the slides since the last build. Send the last built version anyway?')) return;
    const aid = curAuthor.id;
    const capEl = document.getElementById('capI'), tagEl = document.getElementById('tagI');
    const caption = [capEl ? capEl.value.trim() : '', tagEl ? tagEl.value.trim() : ''].filter(Boolean).join('\n\n');

    const ov = document.createElement('div');
    ov.className = 'tt-ov';
    ov.innerHTML = `<div class="tt-md">
  <h3>Send to TikTok inbox</h3>
  <div class="sb-note" style="margin-top:0">It arrives as a draft in the account’s TikTok inbox — add a sound and save or post from your phone.</div>
  <div class="sb-lab">Account for ${esc(curAuthor.name)}</div>
  <select id="ttAcct"><option>Loading…</option></select>
  <div class="sb-row" style="margin-top:6px"><button class="sb-mini" id="ttConnect">+ Connect another TikTok account</button></div>
  <div class="sb-lab">Slides</div>
  <div class="tt-thumbs">${built.map((u) => `<img src="${u}">`).join('')}</div>
  <div class="sb-lab">Caption + hashtags</div>
  <textarea class="sb-ta" id="ttCap" style="min-height:110px" maxlength="4000">${esc(caption)}</textarea>
  <div class="tt-log" id="ttLog"></div>
  <div class="sb-btns"><button class="sv-btn out" id="ttCancel">Cancel</button><button class="sv-btn pri" id="ttGo">Send</button></div>
</div>`;
    document.body.appendChild(ov);
    const close = () => ov.remove();
    ov.onclick = (e) => { if (e.target === ov) close(); };
    ov.querySelector('#ttCancel').onclick = close;
    const log = (t) => { ov.querySelector('#ttLog').textContent = t; };
    const selEl = ov.querySelector('#ttAcct');

    let mapped = null;
    try { mapped = (await db.ref(`users/${user.uid}/tiktokMap/${aid}`).once('value')).val(); } catch (e) {}
    try {
      const { accounts } = await call('tiktokListAccounts');
      if (!accounts.length) {
        selEl.innerHTML = '<option value="">No TikTok accounts connected yet</option>';
      } else {
        selEl.innerHTML = accounts.map((a) => `<option value="${a.openId}" ${mapped && mapped.openId === a.openId ? 'selected' : ''}>${esc(a.displayName || a.openId)}</option>`).join('');
        if (!mapped) selEl.insertAdjacentHTML('afterbegin', '<option value="" selected>Choose which account is ' + esc(curAuthor.name) + '…</option>');
      }
    } catch (e) {
      selEl.innerHTML = '<option value="">Could not load accounts</option>';
      log('Error: ' + e.message);
    }

    ov.querySelector('#ttConnect').onclick = async () => {
      try {
        const w = window.open('', '_blank');
        const { url } = await call('tiktokAuthUrl');
        if (w) w.location = url; else location.href = url;
        log('Approve the account in the new tab, then close this and open Send again.');
      } catch (e) { log('Error: ' + e.message); }
    };

    ov.querySelector('#ttGo').onclick = async () => {
      const openId = selEl.value;
      if (!openId) return log('Pick the TikTok account first.');
      const go = ov.querySelector('#ttGo');
      go.disabled = true; go.textContent = 'Sending…';
      try {
        const name = selEl.options[selEl.selectedIndex].text;
        await db.ref(`users/${user.uid}/tiktokMap/${aid}`).set({ openId, displayName: name });
        log('Sending to TikTok…');
        const { publishId } = await call('tiktokSendPhotos', { openId, images: built, description: ov.querySelector('#ttCap').value });
        tiktok = { publishId, openId, sentAt: Date.now(), status: 'PROCESSING' };
        await db.ref(`users/${user.uid}/posts/${aid}/${curPostId}/tiktok`).set(tiktok);
        if (postsCache[curPostId]) postsCache[curPostId].tiktok = tiktok;
        for (let n = 0; n < 24; n++) {
          await new Promise((r) => setTimeout(r, 4000));
          const s = await call('tiktokSendStatus', { openId, publishId });
          log('TikTok status: ' + s.status.replace(/_/g, ' ').toLowerCase() + (s.failReason ? ` (${s.failReason})` : ''));
          if (['SEND_TO_USER_INBOX', 'PUBLISH_COMPLETE', 'FAILED'].includes(s.status)) {
            tiktok.status = s.status;
            await db.ref(`users/${user.uid}/posts/${aid}/${curPostId}/tiktok/status`).set(s.status);
            if (s.status !== 'FAILED') { toast('In ' + name + '’s TikTok inbox ✓'); setTimeout(close, 1200); draw(); }
            break;
          }
        }
      } catch (e) {
        log('Error: ' + e.message);
      } finally {
        go.disabled = false; go.textContent = 'Send';
      }
    };
  }

  // Called whenever the post's image list changes (add / remove / paste).
  function refresh() {
    if (!edImgs.length) { draw(); return; }
    if (!plan.length) plan = defaultPlan(post, edImgs);
    const max = edImgs.length - 1;
    plan.forEach((s) => { if (s.bg > max) s.bg = 0; if (s.card != null && s.card > max) s.card = max; });
    changed(true);
  }

  window.SlideBuilder = { mount, refresh, saveFields, renderSlide, drawTikTokText };
})();
