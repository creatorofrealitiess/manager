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
  const DEF_STYLE = { size: 0.0546, weight: 535, outline: 0.08, lineH: 1.13, wrap: 0.72 };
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
.sb-main{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:16px;margin-top:12px;align-items:start}
.sb-col-prev{position:sticky;top:70px}
.sb-hint{font-size:.7rem;color:var(--txt3);text-align:center;margin:6px 0 2px}
.sb-acts{justify-content:center;margin-top:6px}
.sb-prev canvas{touch-action:none;cursor:grab}
.sb-prev canvas.dragging{cursor:grabbing}
.sb-vtog{max-width:260px;margin:0 auto 10px}
.tk-phone{position:relative;width:100%;max-width:340px;margin:0 auto;aspect-ratio:9/19.5;background:#000;border-radius:30px;overflow:hidden;box-shadow:0 0 0 6px #1b1b1b,0 10px 30px rgba(0,0,0,.25);color:#fff;font-family:-apple-system,BlinkMacSystemFont,'DM Sans',sans-serif;user-select:none}
.tk-feed{position:absolute;left:0;right:0;top:0;bottom:7%;display:flex;align-items:center;justify-content:center;background:#000}
.tk-feed canvas{width:100%;height:auto;max-height:100%;object-fit:contain;display:block}
.tk-top{position:absolute;top:5.5%;left:0;right:0;text-align:center;font-size:.8rem;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.tk-top span{opacity:.7;margin-right:14px}.tk-top b{border-bottom:2px solid #fff;padding-bottom:3px}
.tk-rail{position:absolute;right:2.5%;bottom:19%;display:flex;flex-direction:column;align-items:center;gap:14px}
.tk-av{width:38px;height:38px;border-radius:50%;background:#c26d84;border:2px solid #fff;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:.9rem}
.tk-ic{display:flex;flex-direction:column;align-items:center;gap:2px;font-size:.62rem;font-weight:600;text-shadow:0 1px 2px rgba(0,0,0,.6)}
.tk-ic svg{width:28px;height:28px;fill:#fff;filter:drop-shadow(0 1px 2px rgba(0,0,0,.5))}
.tk-dots{position:absolute;left:0;right:0;bottom:22.5%;display:flex;justify-content:center;gap:4px}
.tk-dots i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.45)}.tk-dots i.on{background:#fff}
.tk-cap{position:absolute;left:3.5%;right:20%;bottom:8.5%;font-size:.72rem;line-height:1.35;text-shadow:0 1px 2px rgba(0,0,0,.7)}
.tk-cap b{font-size:.8rem}.tk-cap p{margin:3px 0 4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tk-snd{font-size:.68rem;opacity:.95;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tk-nav{position:absolute;left:0;right:0;bottom:0;height:7%;background:#000;display:flex;justify-content:space-around;align-items:center;font-size:.58rem;opacity:.9;border-top:1px solid #222}
.tk-plus{background:#fff;color:#000;border-radius:7px;padding:1px 10px;font-weight:800;font-size:.9rem}
.tk-tap{position:absolute;top:10%;bottom:30%;width:30%;cursor:pointer}.tk-prev{left:0}.tk-next{right:20%}
.sb-det{border-top:1px solid var(--border);margin-top:12px;padding-top:8px}
.sb-det summary{cursor:pointer;font:600 .78rem 'DM Sans',sans-serif;color:var(--txt2);padding:4px 0;list-style:none}
.sb-det summary::before{content:'▸ ';color:var(--txt3)}
.sb-det[open] summary::before{content:'▾ '}
@media(max-width:700px){.sb-main{grid-template-columns:1fr}.sb-col-prev{position:static}}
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
.sb-top{display:flex;gap:8px;align-items:center;margin-bottom:12px}
.sb-auto{flex:1;border:0;border-radius:10px;padding:10px 12px;font:700 .82rem 'DM Sans',sans-serif;color:#fff;background:linear-gradient(135deg,#6366f1,#c26d84);cursor:pointer}
.sb-auto:disabled{opacity:.6;cursor:default}
.sb-gear{border:1px solid var(--border);background:var(--white);border-radius:10px;width:40px;height:40px;cursor:pointer;font-size:1rem}
.sb-ai{font-size:.74rem;color:var(--txt2);margin:-4px 0 10px;min-height:1em}
.sb-in{width:100%;padding:9px;border:1px solid var(--border);border-radius:8px;font:.85rem 'DM Sans',sans-serif;background:var(--white);color:var(--txt)}
.sb-warn{font-size:.74rem;color:#b45309;background:#fef3c7;border-radius:8px;padding:8px;margin-top:8px;line-height:1.4}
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
  const fontReady = Promise.all([300, 535, 900].map((w) => document.fonts.load(`${w} 40px "${FONT}"`))).catch(() => {});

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
    // balanced wrap: keep the greedy line count, but shrink the width until the
    // lines are as even as possible (avoids a lonely last word)
    let lines = wrapText(ctx, text, o.wrapW, wsp);
    const nl = lines.length;
    if (nl > 1 && !String(text).includes('\n')) {
      let lo = o.wrapW * 0.5, hi = o.wrapW;
      for (let k = 0; k < 14; k++) { const mid = (lo + hi) / 2; if (wrapText(ctx, text, mid, wsp).length > nl) lo = mid; else hi = mid; }
      lines = wrapText(ctx, text, hi, wsp);
    }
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
  const escA = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clampIdx = (i, imgs) => Math.max(0, Math.min(imgs.length - 1, i | 0));

  const ASPECTS = { orig: null, '9:16': 16 / 9, '3:4': 4 / 3, '4:5': 5 / 4, '1:1': 1 };
  // source rectangle after trimming crop {t,b,l,r} (fractions of the image)
  function cropRect(im, cr) {
    const iw = im.naturalWidth, ih = im.naturalHeight;
    const c = cr || {}; const t = c.t || 0, b = c.b || 0, l = c.l || 0, r = c.r || 0;
    return { sx: iw * l, sy: ih * t, sw: Math.max(1, iw * (1 - l - r)), sh: Math.max(1, ih * (1 - t - b)) };
  }
  // draw a source rect to fill the whole canvas (cover), zoomed + panned (0..1)
  function drawCover(ctx, im, src, Wd, Hd, px, py, zoom) {
    const scale = Math.max(Wd / src.sw, Hd / src.sh) * Math.max(1, zoom || 1);
    const vw = Wd / scale, vh = Hd / scale;
    const ovx = src.sw - vw, ovy = src.sh - vh;
    const sx = src.sx + ovx * (px == null ? 0.5 : px);
    const sy = src.sy + ovy * (py == null ? 0.5 : py);
    ctx.drawImage(im, sx, sy, vw, vh, 0, 0, Wd, Hd);
    return { scale, ovx, ovy };
  }
  function slideHeight(src, aspect) {
    const r = ASPECTS[aspect || 'orig'];
    return Math.round(r ? W * r : src.sh * W / src.sw);
  }

  // Renders one slide. The canvas gets ._geo with where things landed, so the
  // preview can tell what you're dragging.
  async function renderSlide(s, imgs, style) {
    await fontReady;
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d');
    if (!imgs.length) { c.width = W; c.height = W * 16 / 9; return c; }
    const T = { size: style.size * W, weight: style.weight, outline: style.outline, lineH: style.lineH, wrapW: style.wrap * W, cx: W / 2 };
    const geo = { H: 0, photo: null, text: null, card: null };

    const baseIdx = s.type === 'full' ? s.card : s.bg;
    const base = await loadImg(imgs[clampIdx(baseIdx, imgs)]);
    const bsrc = cropRect(base, s.type === 'full' ? s.crop : null);
    c.width = W; c.height = slideHeight(bsrc, s.aspect);
    const H = geo.H = c.height;
    geo.photo = drawCover(ctx, base, bsrc, W, H, s.panX, s.panY, s.zoom);
    if (s.dim > 0 && s.type !== 'full') { ctx.fillStyle = `rgba(0,0,0,${s.dim})`; ctx.fillRect(0, 0, W, H); }

    if (s.type === 'card') {
      const cim = await loadImg(imgs[clampIdx(s.card, imgs)]);
      const src = cropRect(cim, s.crop);
      const cw = W * s.cardW;
      const ch = src.sh * cw / src.sw;
      const cx = (W - cw) / 2;
      const cy = H * s.cardY - ch / 2;
      ctx.drawImage(cim, src.sx, src.sy, src.sw, src.sh, cx, cy, cw, ch);
      geo.card = { x: cx, y: cy, w: cw, h: ch };
      // title follows the card's top edge unless it has been dragged (ty)
      geo.text = s.ty != null
        ? drawTikTokText(ctx, s.text, { ...T, y: H * s.ty, anchor: 'center' })
        : drawTikTokText(ctx, s.text, { ...T, y: cy + T.size * 0.45, anchor: 'bottom' });
    } else {
      geo.text = drawTikTokText(ctx, s.text, { ...T, y: H * (s.y == null ? 0.5 : s.y), anchor: 'center' });
    }
    c._geo = geo;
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
    aiMsg = '';
    draw();
    if (!cfg && edImgs.length && aiCfg().key) autoLayout(true);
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

  const LAYOUTS = [['hook', 'Text on photo'], ['card', 'Excerpt on photo'], ['full', 'Image only']];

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
    const pct = (v) => Math.round(v * 100) + '%';
    const rng = (key, label, min, max, step, val, fmt) =>
      `<div class="sb-lab">${label}<b id="sbv_${key}">${fmt(val)}</b></div><input class="sb-rng" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-k="${key}">`;
    const pick = (field) => `<div class="sb-pick">${edImgs.map((src, i) => `<img src="${escA(src)}" class="${s[field] === i ? 'on' : ''}" data-f="${field}" data-i="${i}" crossorigin="anonymous">`).join('')}</div>`;
    const sentPill = tiktok && tiktok.sentAt ? `<span class="sb-sent">Sent to TikTok ${new Date(tiktok.sentAt).toLocaleDateString()}</span>` : '';
    const isOpen = (k) => (openSections.has(k) ? 'open' : '');
    const zoom = s.zoom || 1;

    el.innerHTML = `<div class="sb-wrap">
  <div class="sb-top"><button class="sb-auto" id="sbAuto">&#10024; Auto layout</button><button class="sb-gear" id="sbGear" title="AI settings">&#9881;&#65039;</button></div>
  <div class="sb-ai" id="sbAi">${esc(aiMsg)}</div>
  <div class="sb-strip" id="sbStrip">${plan.map((x, i) => `<div class="sb-th ${i === sel ? 'on' : ''}" data-sel="${i}"><span>${i + 1}${x.text && x.text.trim() ? ' · T' : ''}</span><canvas></canvas></div>`).join('')}<button class="sb-add" id="sbAdd" title="Add a slide">+</button></div>
  <div class="sb-main">
    <div class="sb-col-prev">
      <div class="sb-seg sb-vtog"><button data-view="edit" class="${view === 'edit' ? 'on' : ''}">Edit</button><button data-view="tiktok" class="${view === 'tiktok' ? 'on' : ''}">TikTok view</button></div>
      ${view === 'tiktok' ? tiktokFrame() : `<div class="sb-prev"><canvas id="sbPrev"></canvas></div>
      <div class="sb-hint">Drag the text, the excerpt or the photo to move it</div>`}
      <div class="sb-row sb-acts">
        <button class="sb-mini" data-act="left" title="Move slide left">&#9664;</button><button class="sb-mini" data-act="right" title="Move slide right">&#9654;</button>
        <button class="sb-mini" data-act="dup">Duplicate slide</button><button class="sb-mini" data-act="del">Delete slide</button>
      </div>
    </div>
    <div class="sb-col-ctl">
      <div class="sb-lab">Text on slide ${sel + 1}<span class="sb-row"><button class="sb-mini" data-fill="hook">Use hook</button><button class="sb-mini" data-fill="title">Use title</button>${s.type === 'card' && s.ty != null ? '<button class="sb-mini" data-act="snap">Snap to excerpt</button>' : ''}</span></div>
      <textarea class="sb-ta" id="sbText" placeholder="Type text for this slide, or leave empty (Enter = new line)">${esc(s.text || '')}</textarea>
      <div class="sb-lab">Layout</div>
      <div class="sb-seg">${LAYOUTS.map(([t, l]) => `<button data-type="${t}" class="${s.type === t ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${rng('zoom', s.type === 'full' ? 'Zoom image' : 'Zoom photo', 1, 2, 0.01, zoom, (v) => v.toFixed(2) + '×')}
      ${s.type === 'card' ? rng('cardW', 'Excerpt size', 0.4, 1, 0.01, s.cardW, pct) : ''}
      ${s.type !== 'full' ? rng('dim', 'Darken photo', 0, 0.6, 0.02, s.dim || 0, pct) : ''}
      <div class="sb-lab">Shape <button class="sb-mini" data-act="aspAll">Use on all slides</button></div>
      <div class="sb-seg">${Object.keys(ASPECTS).map((a) => `<button data-asp="${a}" class="${(s.aspect || 'orig') === a ? 'on' : ''}">${a === 'orig' ? 'Original' : a}</button>`).join('')}</div>
      ${s.type !== 'hook' ? `<div class="sb-det sb-crop"><div class="sb-lab" style="margin-top:0">Crop ${s.type === 'full' ? 'image' : 'excerpt'}</div>
        ${rng('crop_t', 'Top', 0, 0.45, 0.005, (s.crop || {}).t || 0, pct)}${rng('crop_b', 'Bottom', 0, 0.45, 0.005, (s.crop || {}).b || 0, pct)}
        ${rng('crop_l', 'Left', 0, 0.3, 0.005, (s.crop || {}).l || 0, pct)}${rng('crop_r', 'Right', 0, 0.3, 0.005, (s.crop || {}).r || 0, pct)}
        <div class="sb-row" style="margin-top:8px"><button class="sb-mini" data-act="cropReset">Reset crop</button></div>
      </div>` : ''}
      <details class="sb-det" data-sec="imgs" ${isOpen('imgs')}><summary>Change images</summary>
        ${s.type !== 'full' ? `<div class="sb-lab">Photo</div>${pick('bg')}` : ''}
        ${s.type !== 'hook' ? `<div class="sb-lab">${s.type === 'full' ? 'Image' : 'Excerpt'}</div>${pick('card')}` : ''}
      </details>
      <details class="sb-det" data-sec="style" ${isOpen('style')}><summary>Text style · all slides</summary>
        ${rng('S_size', 'Text size', 0.035, 0.08, 0.001, style.size, (v) => Math.round(v * W) + 'px')}
        ${rng('S_weight', 'Weight', 450, 700, 5, style.weight, (v) => v)}
        ${rng('S_outline', 'Outline', 0, 0.14, 0.002, style.outline, (v) => (v * style.size * W).toFixed(1) + 'px')}
        ${rng('S_wrap', 'Line width', 0.5, 0.92, 0.01, style.wrap, pct)}
        <div class="sb-row" style="margin-top:8px"><button class="sb-mini" data-act="resetStyle">Reset text style</button></div>
      </details>
    </div>
  </div>
  <div class="sb-btns">
    <button class="sv-btn out" id="sbBuild">${built.length ? 'Rebuild slides' : 'Build slides'}</button>
    <button class="sv-btn pri" id="sbSend">${tiktok && tiktok.sentAt ? 'Send again' : 'Send to TikTok'}</button>
  </div>
  <div class="sb-note" id="sbNote">${built.length ? `${built.length} built slide${built.length > 1 ? 's' : ''} saved${dirtyBuild ? ' — you changed things since, rebuild before sending' : ''}.` : 'Build saves finished JPEGs to this post. Send puts them in the account’s TikTok inbox as a draft.'}${sentPill}</div>
</div>`;
    wire(el);
    drawThumbs();
    drawPreview();
  }

  const openSections = new Set();
  let view = 'edit';

  // A phone-shaped mock of the TikTok For You feed: the slide sits in the
  // feed area the way TikTok shows photo posts (fit to width, black around it),
  // with the buttons, caption and sound line drawn on top — so you can see what
  // ends up hidden behind them.
  function tiktokFrame() {
    const name = (curAuthor && curAuthor.name) || 'author';
    const handle = name.replace(/[^\p{L}\p{N}]+/gu, '').toLowerCase();
    const capEl = document.getElementById('capI'), tagEl = document.getElementById('tagI');
    const caption = [capEl ? capEl.value.trim() : '', tagEl ? tagEl.value.trim() : ''].filter(Boolean).join(' ');
    const ic = {
      heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.8 4.5c2.1 0 3.6 1.1 5.2 3 1.6-1.9 3.1-3 5.2-3 3.8 0 5.9 3.9 4.4 7.3C19.5 16.4 12 21 12 21z"/></svg>',
      chat: '<svg viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.8 2 11.5c0 2.6 1.4 4.9 3.6 6.5L5 21.5l4-2.1c.9.2 1.9.3 3 .3 5.5 0 10-3.8 10-8.5S17.5 3 12 3z"/></svg>',
      mark: '<svg viewBox="0 0 24 24"><path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4.5L5 21V4a1 1 0 0 1 1-1z"/></svg>',
      share: '<svg viewBox="0 0 24 24"><path d="M13 4l9 8-9 8v-5c-6 0-9.5 1.7-11 5 .5-6 3.5-10.5 11-11V4z"/></svg>',
    };
    return `<div class="tk-phone" id="tkPhone">
  <div class="tk-feed"><canvas id="sbPrev"></canvas></div>
  <div class="tk-top"><span>Following</span><b>For You</b></div>
  <div class="tk-rail">
    <div class="tk-av">${esc(name.charAt(0).toUpperCase())}</div>
    <div class="tk-ic">${ic.heart}<span>24.1K</span></div>
    <div class="tk-ic">${ic.chat}<span>318</span></div>
    <div class="tk-ic">${ic.mark}<span>2,904</span></div>
    <div class="tk-ic">${ic.share}<span>Share</span></div>
  </div>
  <div class="tk-dots">${plan.map((_, i) => `<i class="${i === sel ? 'on' : ''}"></i>`).join('')}</div>
  <div class="tk-cap"><b>@${esc(handle)}</b><p>${esc(caption || 'Your caption + hashtags show here')}</p><div class="tk-snd">&#9835; original sound — ${esc(name)}</div></div>
  <div class="tk-nav"><span>Home</span><span>Friends</span><span class="tk-plus">+</span><span>Inbox</span><span>Profile</span></div>
  <div class="tk-tap tk-prev" data-tk="-1"></div><div class="tk-tap tk-next" data-tk="1"></div>
</div>
<div class="sb-hint">Tap the left or right side to flip slides · the buttons and caption cover these areas on real phones</div>`;
  }
  let lastGeo = null;
  let prevTimer = null;
  function drawPreview() {
    cancelAnimationFrame(prevTimer);
    prevTimer = requestAnimationFrame(async () => {
      const cv = document.getElementById('sbPrev');
      if (!cv || !plan[sel]) return;
      try {
        const c = await renderSlide(plan[sel], edImgs, style);
        if (cv.width !== c.width || cv.height !== c.height) { cv.width = c.width; cv.height = c.height; }
        cv.getContext('2d').drawImage(c, 0, 0);
        lastGeo = c._geo;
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

  // Drag on the preview: text moves up/down, the excerpt card moves up/down,
  // anything else pans the photo.
  function wireDrag(cv) {
    let drag = null;
    const pt = (e) => { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * cv.width / r.width, y: (e.clientY - r.top) * cv.height / r.height }; };
    cv.onpointerdown = (e) => {
      const g = lastGeo; if (!g) return;
      const p = pt(e), s = plan[sel], pad = W * 0.03;
      let what = 'photo';
      if (g.text && p.y >= g.text.top - pad && p.y <= g.text.bottom + pad) what = 'text';
      else if (g.card && p.x >= g.card.x && p.x <= g.card.x + g.card.w && p.y >= g.card.y && p.y <= g.card.y + g.card.h) what = 'card';
      if (what === 'photo' && !(g.photo && (g.photo.ovx > 1 || g.photo.ovy > 1))) return; // nothing to pan
      drag = { what, p0: p, H: g.H, photo: g.photo, mid: g.text ? (g.text.top + g.text.bottom) / 2 : 0,
        cardY: s.cardY, panX: s.panX == null ? 0.5 : s.panX, panY: s.panY == null ? 0.5 : s.panY };
      cv.setPointerCapture(e.pointerId);
      cv.classList.add('dragging');
      e.preventDefault();
    };
    cv.onpointermove = (e) => {
      if (!drag) return;
      const p = pt(e), s = plan[sel], dx = p.x - drag.p0.x, dy = p.y - drag.p0.y;
      if (drag.what === 'text') {
        const v = clamp((drag.mid + dy) / drag.H, 0.04, 0.96, 0.5);
        if (s.type === 'card') s.ty = v; else s.y = v;
      } else if (drag.what === 'card') {
        s.cardY = clamp(drag.cardY + dy / drag.H, 0.1, 0.9, 0.53);
      } else {
        const ph = drag.photo;
        if (ph.ovx > 1) s.panX = clamp(drag.panX - (dx / ph.scale) / ph.ovx, 0, 1, 0.5);
        if (ph.ovy > 1) s.panY = clamp(drag.panY - (dy / ph.scale) / ph.ovy, 0, 1, 0.5);
      }
      changed(false);
    };
    const end = () => {
      if (!drag) return;
      const wasTitle = drag.what === 'text' && plan[sel].type === 'card';
      drag = null; cv.classList.remove('dragging');
      if (wasTitle) draw(); // shows the "Snap to excerpt" button
    };
    cv.onpointerup = end; cv.onpointercancel = end;
  }

  function wire(el) {
    if (view === 'edit') wireDrag(el.querySelector('#sbPrev'));
    el.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => { view = b.dataset.view; draw(); }));
    el.querySelectorAll('[data-tk]').forEach((t) => (t.onclick = () => {
      const n = sel + (+t.dataset.tk);
      if (n >= 0 && n < plan.length) { sel = n; draw(); }
    }));
    el.querySelectorAll('.sb-det').forEach((d) => (d.ontoggle = () => { if (d.open) openSections.add(d.dataset.sec); else openSections.delete(d.dataset.sec); }));
    el.querySelectorAll('[data-sel]').forEach((b) => (b.onclick = () => { sel = +b.dataset.sel; draw(); }));
    el.querySelector('#sbAdd').onclick = () => {
      const cur = plan[sel] || {};
      plan.splice(sel + 1, 0, { ...DEF_HOOK, bg: cur.bg || 0, aspect: cur.aspect, text: '' });
      sel++; changed(true);
    };
    el.querySelectorAll('[data-type]').forEach((b) => (b.onclick = () => {
      const s = plan[sel]; const t = b.dataset.type;
      plan[sel] = { ...(t === 'card' ? DEF_CARD : DEF_HOOK), ...s, type: t };
      if (t !== 'hook' && plan[sel].card == null) plan[sel].card = Math.min(edImgs.length - 1, 1);
      if (t === 'full') plan[sel].zoom = 1;
      changed(true);
    }));
    el.querySelectorAll('[data-asp]').forEach((b) => (b.onclick = () => { plan[sel].aspect = b.dataset.asp; changed(true); }));
    el.querySelectorAll('.sb-pick img').forEach((im) => (im.onclick = () => { plan[sel][im.dataset.f] = +im.dataset.i; changed(true); }));
    const ta = el.querySelector('#sbText');
    ta.oninput = () => {
      plan[sel].text = ta.value; changed(false);
      const th = el.querySelector(`[data-sel="${sel}"] span`); if (th) th.textContent = `${sel + 1}${ta.value.trim() ? ' · T' : ''}`;
    };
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
      if (lab) lab.textContent = k === 'S_size' ? Math.round(v * W) + 'px' : k === 'S_weight' ? v : k === 'S_outline' ? (v * style.size * W).toFixed(1) + 'px' : k === 'zoom' ? v.toFixed(2) + '×' : Math.round(v * 100) + '%';
      changed(false);
    }));
    el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = () => {
      const a = b.dataset.act;
      if (a === 'left' && sel > 0) { [plan[sel - 1], plan[sel]] = [plan[sel], plan[sel - 1]]; sel--; }
      if (a === 'right' && sel < plan.length - 1) { [plan[sel + 1], plan[sel]] = [plan[sel], plan[sel + 1]]; sel++; }
      if (a === 'dup') { plan.splice(sel + 1, 0, JSON.parse(JSON.stringify(plan[sel]))); sel++; }
      if (a === 'del') { if (plan.length > 1) { plan.splice(sel, 1); sel = Math.max(0, sel - 1); } else return toast('A post needs at least one slide'); }
      if (a === 'resetStyle') style = { ...DEF_STYLE };
      if (a === 'aspAll') { const asp = plan[sel].aspect || 'orig'; plan.forEach((x) => (x.aspect = asp)); toast('Shape used on all slides'); }
      if (a === 'cropReset') plan[sel].crop = null;
      if (a === 'snap') plan[sel].ty = null;
      changed(true);
    }));
    el.querySelector('#sbBuild').onclick = build;
    el.querySelector('#sbAuto').onclick = () => autoLayout(false);
    el.querySelector('#sbGear').onclick = openSettings;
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
    const titleEl = document.getElementById('slideI');
    const title = (titleEl ? titleEl.value : post.slideshowTitle || '').trim().slice(0, 90);

    const ov = document.createElement('div');
    ov.className = 'tt-ov';
    ov.innerHTML = `<div class="tt-md">
  <h3>Send to TikTok inbox</h3>
  <div class="sb-note" style="margin-top:0">It arrives in the account’s TikTok inbox. <b>Add the sound when you first open it from the inbox notification</b> — TikTok locks a draft once it’s saved. Want a different sound later? Just send it again.</div>
  <div class="sb-lab">Account for ${esc(curAuthor.name)}</div>
  <select id="ttAcct"><option>Loading…</option></select>
  <div class="sb-row" style="margin-top:6px"><button class="sb-mini" id="ttConnect">+ Connect another TikTok account</button></div>
  <div class="sb-lab">Slides</div>
  <div class="tt-thumbs">${built.map((u) => `<img src="${u}">`).join('')}</div>
  <div class="sb-lab">Title <b id="ttTitleN"></b></div>
  <input class="sb-in" id="ttTitle" maxlength="90" value="${escA(title)}" placeholder="Optional — TikTok’s photo title (max 90)">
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
    const tIn = ov.querySelector('#ttTitle'), tN = ov.querySelector('#ttTitleN');
    const tCount = () => { tN.textContent = `${tIn.value.length}/90`; };
    tIn.oninput = tCount; tCount();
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
        const { publishId } = await call('tiktokSendPhotos', { openId, images: built, title: tIn.value.trim().slice(0, 90), description: ov.querySelector('#ttCap').value });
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

  // =====================================================================
  //  AUTO LAYOUT — local excerpt trimming + Gemini picks the layout
  // =====================================================================
  let aiMsg = '';
  const LS = { base: 'btk_ai_base', key: 'btk_ai_key', model: 'btk_ai_model', simple: 'btk_ai_simple', think: 'btk_ai_think' };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  function aiCfg() {
    return {
      base: lsGet(LS.base, 'http://127.0.0.1:2048/v1beta'),
      key: lsGet(LS.key, ''),
      model: lsGet(LS.model, 'gemini-4-neon'),
      simple: lsGet(LS.simple, '0') === '1',
      think: lsGet(LS.think, 'low'),
    };
  }
  function setAiMsg(t) { aiMsg = t; const el = document.getElementById('sbAi'); if (el) el.textContent = t; }

  // https pages can call http://127.0.0.1 / localhost, but not other http addresses.
  function mixedContentRisk(base) {
    try {
      const u = new URL(base);
      return location.protocol === 'https:' && u.protocol === 'http:' && !['127.0.0.1', 'localhost', '[::1]'].includes(u.hostname);
    } catch (e) { return false; }
  }

  async function gemini({ parts, system, schema, temperature = 0.2 }) {
    const c = aiCfg();
    if (!c.key) throw new Error('Add your API key in ⚙️ settings first');
    let url = `${c.base.replace(/\/+$/, '')}/models/${encodeURIComponent(c.model)}:generateContent`;
    const body = {
      contents: [{ role: 'user', parts }],
      generationConfig: { temperature, responseMimeType: 'application/json', ...(schema ? { responseSchema: schema } : {}) },
    };
    if (system) body.systemInstruction = { parts: [{ text: system }] };
    if (c.think && c.think !== 'default') body.generationConfig.thinkingConfig = { thinkingLevel: c.think };
    let headers;
    if (c.simple) { url += '?key=' + encodeURIComponent(c.key); headers = { 'Content-Type': 'text/plain;charset=UTF-8' }; }
    else headers = { 'Content-Type': 'application/json', 'x-goog-api-key': c.key };
    let r;
    try { r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) }); }
    catch (e) {
      throw new Error(mixedContentRisk(c.base)
        ? 'The browser blocked the call (http address from an https page). Use 127.0.0.1 on this computer, or serve the gateway over https.'
        : 'Could not reach the gateway — is it running, and does it allow this site (CORS)? Try “Simple request” in ⚙️ settings.');
    }
    const j = await r.json().catch(() => ({}));
    if (!r.ok && r.status === 400 && body.generationConfig.thinkingConfig && /think/i.test(JSON.stringify(j))) {
      // this model/gateway doesn't take a thinking level — remember that and retry without it
      lsSet(LS.think, 'default');
      return gemini({ parts, system, schema, temperature });
    }
    if (!r.ok) throw new Error((j.error && j.error.message) || `Gateway error ${r.status}`);
    const cand = (j.candidates || [])[0];
    const text = ((cand && cand.content && cand.content.parts) || []).filter((p) => !p.thought && p.text).map((p) => p.text).join('');
    if (!text) throw new Error('Empty reply' + (cand && cand.finishReason ? ` (${cand.finishReason})` : ''));
    try { return JSON.parse(text.replace(/^```(?:json)?\s*|\s*```$/g, '')); }
    catch (e) { throw new Error('The reply wasn’t valid JSON'); }
  }

  // Look at an image locally: is it an excerpt page (mostly white)? where is
  // the ink? Also returns a small JPEG for the model.
  async function analyzeImage(src) {
    const im = await loadImg(src);
    const iw = im.naturalWidth, ih = im.naturalHeight;
    const sc = Math.min(1, 320 / Math.max(iw, ih));
    const w = Math.max(1, Math.round(iw * sc)), h = Math.max(1, Math.round(ih * sc));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data;
    let white = 0, minX = w, minY = h, maxX = -1, maxY = -1;
    for (let y = 0; y < h; y++) for (let xx = 0; xx < w; xx++) {
      const i = (y * w + xx) * 4, r = d[i], g = d[i + 1], b = d[i + 2];
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
      if (mn > 232) { white++; continue; }
      if (mn < 205 || mx - mn > 22) { if (xx < minX) minX = xx; if (xx > maxX) maxX = xx; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    const whiteFrac = white / (w * h);
    let trim = null;
    if (maxX > minX && maxY > minY) {
      const pad = 0.035 * w; // keep a little white margin like a real card
      const l = Math.max(0, (minX - pad) / w), r = Math.max(0, (w - 1 - maxX - pad) / w);
      const t = Math.max(0, (minY - pad) / h), b = Math.max(0, (h - 1 - maxY - pad) / h);
      trim = { t: +t.toFixed(3), b: +b.toFixed(3), l: +l.toFixed(3), r: +r.toFixed(3) };
    }
    const s2 = Math.min(1, 640 / Math.max(iw, ih));
    const c2 = document.createElement('canvas'); c2.width = Math.round(iw * s2); c2.height = Math.round(ih * s2);
    c2.getContext('2d').drawImage(im, 0, 0, c2.width, c2.height);
    let b64;
    try { b64 = c2.toDataURL('image/jpeg', 0.8).split(',')[1]; }
    catch (e) { throw new Error('The browser blocked reading an image (storage CORS)'); }
    return { w: iw, h: ih, isExcerpt: whiteFrac > 0.45, whiteFrac: +whiteFrac.toFixed(2), trim, b64 };
  }

  const AI_SYSTEM = `You lay out TikTok photo-carousel slides for BookTok romance accounts. You never write or rewrite text; you only choose layout numbers.
Formats the creator uses (follow them):
- Slide 1 "hook": a mood photo with the hook text centered on it in white TikTok text.
- Next slides "card": the SAME (or another) photo with one excerpt page placed on top as a centered card. The first card slide carries the short slideshow title on the card's top edge; later card slides have empty text.
- "full": the excerpt page alone as the whole slide. Only use this when there is no photo at all.
Rules:
- Use photos (isExcerpt=false) as bg and excerpt pages (isExcerpt=true) as card. One card slide per excerpt, in the order given.
- text: hook slide = the hook exactly; first card slide = the title exactly (may be empty); other card slides = "".
- aspect: pick ONE value for every slide. Prefer "3:4" for most photos, "9:16" for tall photos where cropping to 3:4 would cut the subject; "orig" only if neither works.
- zoom (1.0–1.6) with panX/panY (0..1): frame the photo. zoom 1 shows the whole photo (after the aspect crop); higher zooms in, and panX/panY choose which part stays (0 = left/top, 1 = right/bottom). Never cut off a face.
- Hook slide: the text block must NOT cover any face, eyes or mouth. First try moving y to a calm area (sky, wall, clothing, dark background). If the faces sit in the middle where the text has to go, zoom in slightly (1.1–1.4) and pan so the faces move toward the top or bottom edge, leaving a calm band for the text. Same for card slides: avoid hiding faces behind the excerpt where possible.
- y (hook only, 0..1, vertical center of the text block): usually 0.4–0.65. Estimate the text block height from the hook length (see the note in the request).
- cardW (0.58–0.78): wide enough to read; taller excerpts get smaller widths so the card fits with breathing room. cardY (0.45–0.6): usually ~0.52, avoid covering faces when possible.
- dim (0–0.3): 0 unless the photo is bright/busy behind the text or card.`;

  const AI_SCHEMA = {
    type: 'OBJECT',
    properties: {
      slides: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            type: { type: 'STRING', enum: ['hook', 'card', 'full'] },
            bg: { type: 'INTEGER' }, card: { type: 'INTEGER' }, text: { type: 'STRING' },
            y: { type: 'NUMBER' }, aspect: { type: 'STRING', enum: ['orig', '9:16', '3:4', '4:5', '1:1'] },
            panX: { type: 'NUMBER' }, panY: { type: 'NUMBER' }, zoom: { type: 'NUMBER' },
            cardW: { type: 'NUMBER' }, cardY: { type: 'NUMBER' }, dim: { type: 'NUMBER' },
          },
          required: ['type', 'text', 'aspect'],
        },
      },
    },
    required: ['slides'],
  };

  const clamp = (v, lo, hi, d) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d);

  let aiBusy = false;
  async function autoLayout(silentIfUnset) {
    if (aiBusy || !edImgs.length) return;
    const c = aiCfg();
    if (!c.key) { if (!silentIfUnset) openSettings(); return; }
    aiBusy = true;
    const btn = document.getElementById('sbAuto'); if (btn) btn.disabled = true;
    const field = (id, fb) => { const el = document.getElementById(id); return (el && el.value) || fb || ''; };
    const hook = field('hookI', post.hook), title = field('slideI', post.slideshowTitle);
    const imgsAtStart = edImgs.slice();
    try {
      setAiMsg('✨ Looking at your images…');
      const info = [];
      for (const src of imgsAtStart) info.push(await analyzeImage(src));
      const photos = info.map((x, i) => (!x.isExcerpt ? i : -1)).filter((i) => i >= 0);
      const excerpts = info.map((x, i) => (x.isExcerpt ? i : -1)).filter((i) => i >= 0);
      const parts = [{ text:
        `Hook: ${JSON.stringify(hook)}\nTitle: ${JSON.stringify(title)}\n` +
        `Images (index, size, isExcerpt):\n` + info.map((x, i) => `#${i}: ${x.w}x${x.h}, isExcerpt=${x.isExcerpt}`).join('\n') +
        `\nThe hook renders in white at ~5.4% of the slide width per line and wraps at ~72% of the width: about ${Math.max(1, Math.ceil(hook.length / 28))} line(s), so the text block is roughly ${Math.max(1, Math.ceil(hook.length / 28)) * 6.4}% of the slide WIDTH tall. Return the slides in order.` }];
      info.forEach((x, i) => { parts.push({ text: `Image #${i}:` }); parts.push({ inlineData: { mimeType: 'image/jpeg', data: x.b64 } }); });
      const t0 = Date.now();
      const tick = setInterval(() => setAiMsg(`✨ ${c.model} is laying out the slides… ${Math.round((Date.now() - t0) / 1000)}s`), 1000);
      setAiMsg(`✨ ${c.model} is laying out the slides… 0s`);
      let out;
      try { out = await gemini({ parts, system: AI_SYSTEM, schema: AI_SCHEMA }); }
      finally { clearInterval(tick); }
      var took = Math.round((Date.now() - t0) / 1000);
      if (edImgs.join('|') !== imgsAtStart.join('|')) throw new Error('Images changed while laying out — tap Auto layout again');

      // validate + fill in
      const n = imgsAtStart.length;
      const okIdx = (i, pool, d) => (Number.isInteger(i) && i >= 0 && i < n && (!pool.length || pool.includes(i)) ? i : d);
      const firstPhoto = photos.length ? photos[0] : 0;
      let slides = (out.slides || []).map((s) => {
        const type = ['hook', 'card', 'full'].includes(s.type) ? s.type : 'card';
        const base = { ...(type === 'card' ? DEF_CARD : DEF_HOOK), type };
        base.aspect = ['orig', '9:16', '3:4', '4:5', '1:1'].includes(s.aspect) ? s.aspect : 'orig';
        base.panX = clamp(s.panX, 0, 1, 0.5); base.panY = clamp(s.panY, 0, 1, 0.5);
        base.zoom = type === 'full' ? 1 : clamp(s.zoom, 1, 1.8, 1);
        base.dim = clamp(s.dim, 0, 0.4, 0);
        if (type !== 'full') base.bg = okIdx(s.bg, photos, firstPhoto);
        if (type !== 'hook') {
          base.card = okIdx(s.card, excerpts, excerpts[0] != null ? excerpts[0] : Math.min(1, n - 1));
          if (type === 'card' && info[base.card] && info[base.card].trim) base.crop = info[base.card].trim;
        }
        if (type === 'hook') base.y = clamp(s.y, 0.12, 0.88, 0.52);
        if (type === 'card') { base.cardW = clamp(s.cardW, 0.5, 0.85, 0.68); base.cardY = clamp(s.cardY, 0.3, 0.7, 0.53); }
        base.text = type === 'full' ? '' : String(s.text || '');
        return base;
      });
      // never trust rewritten text: hook slide gets the hook verbatim, first card the title
      let firstCard = true;
      slides.forEach((s) => {
        if (s.type === 'hook') s.text = hook;
        else if (s.type === 'card') { s.text = firstCard ? title : ''; firstCard = false; }
      });
      // make sure every excerpt is used
      for (const e of excerpts) if (!slides.some((s) => s.card === e && s.type !== 'hook')) slides.push({ ...DEF_CARD, bg: firstPhoto, card: e, text: '', aspect: (slides[0] || {}).aspect || 'orig', crop: info[e].trim });
      if (!slides.length) throw new Error('No slides came back');
      plan = slides; sel = 0;
      dirtyBuild = built.length > 0;
      setAiMsg(`✨ Laid out ${plan.length} slide${plan.length > 1 ? 's' : ''} in ${took}s — tweak anything, then Build.`);
      draw();
    } catch (e) {
      setAiMsg('Auto layout: ' + e.message);
    } finally {
      aiBusy = false;
      const b = document.getElementById('sbAuto'); if (b) b.disabled = false;
    }
  }

  function openSettings() {
    const c = aiCfg();
    const ov = document.createElement('div');
    ov.className = 'tt-ov';
    ov.innerHTML = `<div class="tt-md">
  <h3>AI settings</h3>
  <div class="sb-note" style="margin-top:0">Saved on this device only.</div>
  <div class="sb-lab">Gateway base URL</div><input class="sb-in" id="aiBase" value="${escA(c.base)}" placeholder="http://127.0.0.1:2048/v1beta">
  <div class="sb-lab">API key</div><input class="sb-in" id="aiKey" type="password" value="${escA(c.key)}" autocomplete="off">
  <div class="sb-lab">Model</div><input class="sb-in" id="aiModel" value="${escA(c.model)}" placeholder="gemini-4-neon">
  <div class="sb-lab">Thinking</div><select class="sb-in" id="aiThink">${[['low', 'Low — fastest (recommended for layouts)'], ['medium', 'Medium'], ['high', 'High — slowest'], ['default', 'Model default']].map(([v, l]) => `<option value="${v}" ${c.think === v ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <label class="sb-note" style="display:flex;gap:8px;align-items:flex-start;cursor:pointer"><input type="checkbox" id="aiSimple" ${c.simple ? 'checked' : ''}> Simple request — key in the URL, plain-text body (skips the CORS preflight; only if your gateway accepts it)</label>
  <div id="aiWarn"></div>
  <div class="tt-log" id="aiLog"></div>
  <div class="sb-btns"><button class="sv-btn out" id="aiTest">Test connection</button><button class="sv-btn pri" id="aiSave">Save</button></div>
</div>`;
    document.body.appendChild(ov);
    const $ = (id) => ov.querySelector('#' + id);
    const warn = () => { $('aiWarn').innerHTML = mixedContentRisk($('aiBase').value) ? '<div class="sb-warn">Browsers block an https page from calling a plain-http address other than 127.0.0.1/localhost. From another device, serve the gateway over https.</div>' : ''; };
    $('aiBase').oninput = warn; warn();
    const save = () => {
      lsSet(LS.base, $('aiBase').value.trim() || 'http://127.0.0.1:2048/v1beta');
      lsSet(LS.key, $('aiKey').value.trim());
      lsSet(LS.model, $('aiModel').value.trim() || 'gemini-4-neon');
      lsSet(LS.simple, $('aiSimple').checked ? '1' : '0');
      lsSet(LS.think, $('aiThink').value);
    };
    ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
    $('aiSave').onclick = () => { save(); ov.remove(); toast('AI settings saved'); };
    $('aiTest').onclick = async () => {
      save(); $('aiLog').textContent = 'Testing…';
      try {
        const r = await gemini({ parts: [{ text: 'Reply with {"ok":true}' }], schema: { type: 'OBJECT', properties: { ok: { type: 'BOOLEAN' } }, required: ['ok'] } });
        $('aiLog').textContent = r && r.ok ? 'Connected ✓' : 'Got a reply, but not the expected one: ' + JSON.stringify(r).slice(0, 120);
      } catch (e) { $('aiLog').textContent = 'Error: ' + e.message; }
    };
  }

  window.SlideBuilder = { mount, refresh, saveFields, renderSlide, drawTikTokText };
})();
