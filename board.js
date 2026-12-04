/* BookTok Studio — Posts board (replaces the old calendar)
 *
 * One week at a time (Monday–Sunday), grouped by author: each post shows its
 * built slides, its date, and a Send to inbox / Send again button.
 * Desktop also gets a small month view in a pop-open panel.
 *
 * Relies on globals from index.html: user, db, allPosts, AUTHORS, PROJ,
 * profilePics, showEd, toast, esc — and window.SlideBuilder from slides.js.
 */
(function () {
  'use strict';

  const css = `
.pb{max-width:1200px;margin:0 auto}
.pb-hd{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px;margin-bottom:16px}
.pb-t{font-family:'Fraunces',serif;font-weight:700;font-size:1.6rem;margin:0}
.pb-sum{font-size:.82rem;color:var(--txt2);margin-top:2px}
.pb-ctl{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.pb-wk{display:flex;align-items:center;gap:4px;background:var(--white);border:1px solid var(--border);border-radius:10px;padding:3px}
.pb-nb{width:34px;height:34px;border:0;background:none;border-radius:8px;cursor:pointer;font-size:1.05rem;color:var(--txt2)}
.pb-nb:hover{background:var(--bg)}
.pb-wl{font-size:.85rem;font-weight:700;padding:0 6px;white-space:nowrap}
.pb-btn{border:1px solid var(--border);background:var(--white);color:var(--txt);border-radius:10px;padding:9px 13px;font:600 .8rem 'DM Sans',sans-serif;cursor:pointer;white-space:nowrap}
.pb-btn:hover{background:var(--bg-hover)}
.pb-btn.on{background:var(--txt);color:#fff;border-color:var(--txt)}
.pb-seg{display:flex;background:var(--white);border:1px solid var(--border);border-radius:10px;padding:3px}
.pb-seg button{border:0;background:none;border-radius:8px;padding:7px 12px;font:500 .8rem 'DM Sans',sans-serif;color:var(--txt2);cursor:pointer}
.pb-seg button.on{background:var(--txt);color:#fff;font-weight:600}
.pb-go{border:0;background:var(--accent);color:#fff;border-radius:10px;padding:10px 15px;font:600 .82rem 'DM Sans',sans-serif;cursor:pointer;white-space:nowrap}
.pb-go:hover{background:var(--accent-h)}.pb-go:disabled{opacity:.5;cursor:default}
.pb-tabs{display:flex;gap:6px;overflow-x:auto;padding-bottom:4px;margin-bottom:18px;-webkit-overflow-scrolling:touch}
.pb-tab{flex:0 0 auto;display:flex;align-items:center;gap:7px;border:1px solid var(--border);background:var(--white);color:var(--txt);border-radius:999px;padding:5px 11px 5px 5px;min-height:40px;font:600 .8rem 'DM Sans',sans-serif;cursor:pointer}
.pb-tab.all{padding-left:13px}
.pb-tab.on{background:var(--txt);color:#fff;border-color:var(--txt)}
.pb-tab .n{font-size:.68rem;padding:1px 7px;border-radius:999px;background:var(--bg-warm);color:var(--txt2)}
.pb-tab.on .n{background:rgba(255,255,255,.18);color:#fff}
.pb-av{flex:0 0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;overflow:hidden}
.pb-av img{width:100%;height:100%;object-fit:cover}
.pb-sec{margin-bottom:26px}
.pb-sh{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding-bottom:10px;margin-bottom:12px;border-bottom:1px solid var(--border)}
.pb-sn{display:flex;align-items:center;gap:11px}
.pb-sn h2{margin:0;font-size:1.05rem;font-weight:700}
.pb-sm{font-size:.76rem;color:var(--txt2)}
.pb-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px}
.pb-card{background:var(--bg-card);border:1px solid var(--border);border-radius:14px;padding:13px;display:flex;flex-direction:column;gap:10px;box-shadow:var(--sh-s)}
.pb-strip{display:flex;gap:5px;cursor:pointer}
.pb-sl{flex:1 1 0;min-width:0;max-width:33%;aspect-ratio:3/4;border-radius:6px;overflow:hidden;background:var(--bg-warm)}
.pb-sl img{width:100%;height:100%;object-fit:cover;display:block}
.pb-sl.dim img{opacity:.45;filter:grayscale(.4)}
.pb-noimg{display:flex;align-items:center;justify-content:center;font-size:.72rem;color:var(--txt3);aspect-ratio:3/4;max-width:33%;flex:1;border:1px dashed var(--border);border-radius:6px}
.pb-thumb{display:none}
.pb-body{display:flex;flex-direction:column;gap:8px;min-width:0;flex:1}
.pb-dt{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.pb-dt b{font-size:.92rem}.pb-dt span{font-weight:500;color:var(--txt2)}
.pb-rel{font-size:.7rem;font-weight:700;color:var(--accent-h)}
.pb-book{font-size:.86rem;line-height:1.35;color:var(--txt);font-weight:700;cursor:pointer;margin-bottom:-4px}
.pb-hook{font-size:.84rem;line-height:1.4;color:var(--txt2);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;cursor:pointer}
.pb-chips{display:flex;flex-wrap:wrap;gap:5px}
.pb-chip{font-size:.68rem;font-weight:600;padding:3px 8px;border-radius:999px;background:var(--bg-warm);color:var(--txt2)}
.pb-chip.ok{background:var(--ready-bg);color:#1d6b40}.pb-chip.warn{background:#fdf6e8;color:#7a5410}
.pb-chip.sent{background:var(--posted-bg);color:#4338ca}.pb-chip.bad{background:#fdecec;color:#b42318}
.pb-act{display:flex;gap:7px;margin-top:auto}
.pb-send{flex:1;border:0;background:var(--accent);color:#fff;border-radius:10px;padding:10px;min-height:42px;font:600 .84rem 'DM Sans',sans-serif;cursor:pointer}
.pb-send:hover{background:var(--accent-h)}
.pb-send.again{background:var(--white);color:var(--txt);border:1px solid #d8d4cd}
.pb-send.again:hover{background:var(--bg-hover)}
.pb-send.build{background:#fdf6e8;color:#7a5410;border:1px dashed #d8a54a}
.pb-send:disabled{opacity:.6;cursor:default}
.pb-edit{width:42px;border:1px solid var(--border);background:var(--white);border-radius:10px;cursor:pointer;color:var(--txt2);font-size:1rem}
.pb-msg{font-size:.72rem;color:var(--txt2);min-height:0}
.pb-empty{padding:36px;text-align:center;color:var(--txt2);border:1px dashed var(--border);border-radius:14px;background:var(--bg-card);font-size:.88rem}
.pb-none{font-size:.8rem;color:var(--txt3);padding:4px 0 6px}
/* month panel (desktop) */
.pb-mo{position:fixed;inset:0;z-index:250;background:rgba(26,24,21,.3);display:flex;align-items:flex-start;justify-content:flex-end;padding:90px 24px 24px}
.pb-mp{width:360px;background:var(--bg-card);border:1px solid var(--border);border-radius:16px;box-shadow:var(--sh-l);padding:14px}
.pb-mh{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px}
.pb-mh b{font-family:'Fraunces',serif;font-size:1.02rem}
.pb-mg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:3px}
.pb-mw{font-size:.62rem;font-weight:700;color:var(--txt3);text-align:center;padding:4px 0;text-transform:uppercase}
.pb-md{border:0;background:none;border-radius:8px;padding:5px 2px 4px;min-height:44px;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:3px;font:500 .78rem 'DM Sans',sans-serif;color:var(--txt)}
.pb-md:hover{background:var(--bg)}
.pb-md.oth{color:var(--txt3)}
.pb-md.inwk{background:var(--accent-lt)}
.pb-md.today span.d{background:var(--accent);color:#fff;border-radius:50%;width:22px;height:22px;display:flex;align-items:center;justify-content:center}
.pb-dots{display:flex;gap:2px;flex-wrap:wrap;justify-content:center;max-width:34px}
.pb-dots i{width:5px;height:5px;border-radius:50%;display:block}
.pb-ml{font-size:.68rem;color:var(--txt3);margin-top:8px}
@media(max-width:640px){
  .pb-month,.pb-mo{display:none!important}
  .pb-hd{align-items:flex-start}
  .pb-grid{grid-template-columns:minmax(0,1fr);gap:10px}
  .pb-card{flex-direction:row;gap:11px;padding:11px}
  .pb-strip{display:none}
  .pb-thumb{display:block;position:relative;width:80px;flex:0 0 auto;aspect-ratio:3/4;border-radius:7px;overflow:hidden;background:var(--bg-warm);cursor:pointer}
  .pb-thumb img{width:100%;height:100%;object-fit:cover}
  .pb-thumb span{position:absolute;right:4px;bottom:4px;font-size:.62rem;font-weight:700;color:#fff;background:rgba(0,0,0,.55);padding:1px 5px;border-radius:5px}
  .pb-send{min-height:40px;padding:8px}
}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  // ---------- state ----------
  const LS = (k, d) => { try { return localStorage.getItem('pb_' + k) || d; } catch (e) { return d; } };
  const LSset = (k, v) => { try { localStorage.setItem('pb_' + k, v); } catch (e) {} };
  const monday = (d) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parse = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1); };
  const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  let wk = monday(new Date());
  let author = LS('author', 'all');
  let filter = LS('filter', 'all');
  let monthCur = null;
  const sending = {}; // "aid/pid" -> status text while sending
  let root = null;

  const projColor = (a) => (typeof PROJ !== 'undefined' && PROJ[a.project] ? PROJ[a.project].color : '#6b6660');
  const avatar = (a, size) => {
    const pic = typeof profilePics !== 'undefined' && profilePics[a.id];
    return `<span class="pb-av" style="width:${size}px;height:${size}px;font-size:${Math.round(size * 0.36)}px;background:${projColor(a)}">${pic ? `<img src="${esc(pic)}" alt="">` : esc(a.init || a.name.slice(0, 2))}</span>`;
  };
  const isSent = (p) => !!(p.tiktok && p.tiktok.sentAt);
  // Book name comes from the post's Slideshow Title (any leading 📚 or trailing colon is dropped, since the card adds them)
  const bookName = (p) => String(p.slideshowTitle || '').trim().replace(/^\u{1F4DA}[\s:]*/u, '').replace(/\s*:\s*$/, '');
  const isBuilt = (p) => Array.isArray(p.builtImages) && p.builtImages.length > 0;
  const stale = (p) => !!(window.SlideBuilder && SlideBuilder.isStale && SlideBuilder.isStale(p));
  const fmtTime = (t) => { if (!t) return ''; const [h, m] = t.split(':').map(Number); const ap = h >= 12 ? 'PM' : 'AM'; return `${((h + 11) % 12) + 1}:${String(m || 0).padStart(2, '0')} ${ap}`; };
  const fmtDay = (d) => `${DW[d.getDay()]}, ${MO[d.getMonth()]} ${d.getDate()}`;
  const fmtShort = (ms) => { const d = new Date(ms); return `${MO[d.getMonth()]} ${d.getDate()}`; };

  function postsInWeek() {
    const from = ymd(wk), to = ymd(addDays(wk, 6));
    const out = [];
    for (const a of AUTHORS) {
      for (const [pid, p] of Object.entries((allPosts || {})[a.id] || {})) {
        if (!p || !p.scheduledDate || p.scheduledDate < from || p.scheduledDate > to) continue;
        out.push({ aid: a.id, pid, p });
      }
    }
    return out.sort((x, y) => (x.p.scheduledDate).localeCompare(y.p.scheduledDate) || (x.p.scheduledTime || '').localeCompare(y.p.scheduledTime || ''));
  }
  const passes = (r) => filter === 'all' || (filter === 'sent' ? isSent(r.p) : !isSent(r.p));

  // ---------- render ----------
  function render(el) {
    root = el || root || document.getElementById('pgCal');
    if (!root) return;
    const all = postsInWeek();
    const shown = all.filter(passes);
    const end = addDays(wk, 6);
    const thisWk = ymd(wk) === ymd(monday(new Date()));
    const wkLabel = wk.getMonth() === end.getMonth() ? `${MO[wk.getMonth()]} ${wk.getDate()} – ${end.getDate()}` : `${MO[wk.getMonth()]} ${wk.getDate()} – ${MO[end.getMonth()]} ${end.getDate()}`;
    const scope = (r) => author === 'all' || r.aid === author;
    const unsent = all.filter((r) => scope(r) && r.p.status !== 'posted' && !isSent(r.p)).length;
    const sentN = all.filter((r) => isSent(r.p)).length;

    const tabs = [`<button class="pb-tab all ${author === 'all' ? 'on' : ''}" data-author="all">All authors <span class="n">${shown.length}</span></button>`]
      .concat(AUTHORS.map((a) => `<button class="pb-tab ${author === a.id ? 'on' : ''}" data-author="${a.id}">${avatar(a, 28)}${esc(a.name)} <span class="n">${shown.filter((r) => r.aid === a.id).length}</span></button>`));

    const secs = AUTHORS.filter((a) => author === 'all' || author === a.id).map((a) => {
      const mine = all.filter((r) => r.aid === a.id);
      const vis = mine.filter(passes);
      if (author === 'all' && !vis.length) return '';
      const un = mine.filter((r) => r.p.status !== 'posted' && !isSent(r.p)).length;
      return `<section class="pb-sec">
  <div class="pb-sh"><div class="pb-sn">${avatar(a, 38)}<div><h2>${esc(a.name)} <span class="pb-sm" style="font-weight:500">${esc(a.handle || '')}</span></h2><div class="pb-sm">${mine.length} post${mine.length === 1 ? '' : 's'} this week · ${mine.filter((r) => isSent(r.p)).length} in inbox</div></div></div>
  ${un ? `<button class="pb-btn" data-sendall="${a.id}">Send ${un} unsent</button>` : ''}</div>
  ${vis.length ? `<div class="pb-grid">${vis.map(card).join('')}</div>` : `<div class="pb-none">${mine.length ? 'Nothing for this filter.' : 'No posts scheduled this week.'}</div>`}
</section>`;
    }).join('');

    root.innerHTML = `<div class="pb">
<div class="pb-hd">
  <div><h1 class="pb-t">Posts</h1><div class="pb-sum">${all.length} post${all.length === 1 ? '' : 's'} this week across ${new Set(all.map((r) => r.aid)).size} author${new Set(all.map((r) => r.aid)).size === 1 ? '' : 's'} · ${sentN} in inbox</div></div>
  <div class="pb-ctl">
    <div class="pb-wk"><button class="pb-nb" data-wk="-1" aria-label="Previous week">&#8249;</button><span class="pb-wl">${wkLabel}</span><button class="pb-nb" data-wk="1" aria-label="Next week">&#8250;</button></div>
    ${thisWk ? '' : '<button class="pb-btn" data-wk="0">This week</button>'}
    <button class="pb-btn pb-month" data-month="1">&#128197; Month</button>
    <div class="pb-seg" role="group" aria-label="Send status">${[['all', 'All'], ['unsent', 'Not sent'], ['sent', 'Sent']].map(([k, l]) => `<button class="${filter === k ? 'on' : ''}" data-filter="${k}">${l}</button>`).join('')}</div>
    <button class="pb-go" data-sendall="${author}" ${unsent ? '' : 'disabled'}>Send all unsent (${unsent})</button>
  </div>
</div>
<nav class="pb-tabs" aria-label="Authors">${tabs.join('')}</nav>
${secs || `<div class="pb-empty">${all.length ? 'Nothing here for this filter.' : 'No posts scheduled this week. Give posts a date in the editor and they show up here.'}</div>`}
</div>`;
    wire();
  }

  function card(r) {
    const p = r.p, k = `${r.aid}/${r.pid}`;
    const d = parse(p.scheduledDate);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const diff = Math.round((d - today) / 864e5);
    const rel = diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : '';
    const built = isBuilt(p), sent = isSent(p), old = built && stale(p);
    const imgs = built ? p.builtImages : (p.images || []).filter(Boolean);
    const strip = imgs.length
      ? imgs.slice(0, 6).map((u) => `<div class="pb-sl ${built ? '' : 'dim'}"><img src="${esc(u)}" alt="" loading="lazy"></div>`).join('')
      : '<div class="pb-noimg">No images</div>';
    const thumb = imgs.length ? `<div class="pb-thumb" data-open="${k}"><img src="${esc(imgs[0])}" alt="" loading="lazy" style="${built ? '' : 'opacity:.5'}"><span>1/${imgs.length}</span></div>` : '';
    const chips = [];
    if (built) chips.push(old ? '<span class="pb-chip warn">Changed since build</span>' : `<span class="pb-chip ok">&#10003; Built · ${p.builtImages.length} slides</span>`);
    else chips.push('<span class="pb-chip warn">Not built yet</span>');
    if (sent) chips.push(p.tiktok.status === 'FAILED' ? '<span class="pb-chip bad">Send failed</span>' : `<span class="pb-chip sent">In inbox · ${fmtShort(p.tiktok.sentAt)}</span>`);
    if (p.status === 'posted') chips.push('<span class="pb-chip">Posted</span>');
    const busy = sending[k];
    const btn = busy ? `<button class="pb-send" disabled>Sending…</button>`
      : !built ? `<button class="pb-send build" data-open="${k}">Build slides first</button>`
      : sent ? `<button class="pb-send again" data-send="${k}">&#8635; Send again</button>`
      : `<button class="pb-send" data-send="${k}">Send to inbox</button>`;
    return `<article class="pb-card" data-k="${k}">
  <div class="pb-strip" data-open="${k}">${strip}</div>
  ${thumb}
  <div class="pb-body">
    <div class="pb-dt"><b>${fmtDay(d)}${p.scheduledTime ? ` <span>· ${fmtTime(p.scheduledTime)}</span>` : ''}</b>${rel ? `<span class="pb-rel">${rel}</span>` : ''}</div>
    ${bookName(p) ? `<div class="pb-book" data-open="${k}">&#128218; ${esc(bookName(p))}</div>` : ''}
    <div class="pb-hook" data-open="${k}">${esc([p.hook, p.hook2].filter(Boolean).join(' / ') || 'No hook yet')}</div>
    <div class="pb-chips">${chips.join('')}</div>
    <div class="pb-msg">${busy ? esc(busy) : ''}</div>
    <div class="pb-act">${btn}<button class="pb-edit" data-open="${k}" aria-label="Open post">&#9998;</button></div>
  </div>
</article>`;
  }

  function wire() {
    root.querySelectorAll('[data-wk]').forEach((b) => (b.onclick = () => { const n = +b.dataset.wk; wk = n === 0 ? monday(new Date()) : addDays(wk, 7 * n); render(); }));
    root.querySelectorAll('[data-filter]').forEach((b) => (b.onclick = () => { filter = b.dataset.filter; LSset('filter', filter); render(); }));
    root.querySelectorAll('[data-author]').forEach((b) => (b.onclick = () => { author = b.dataset.author; LSset('author', author); render(); }));
    root.querySelectorAll('[data-open]').forEach((b) => (b.onclick = () => { const [aid, pid] = b.dataset.open.split('/'); showEd(pid, aid); }));
    root.querySelectorAll('[data-send]').forEach((b) => (b.onclick = () => { const [aid, pid] = b.dataset.send.split('/'); sendOne(aid, pid); }));
    root.querySelectorAll('[data-sendall]').forEach((b) => (b.onclick = () => sendAll(b.dataset.sendall)));
    const m = root.querySelector('[data-month]'); if (m) m.onclick = openMonth;
  }

  function setMsg(k, msg) {
    if (msg == null) delete sending[k]; else sending[k] = msg;
    const el = root && root.querySelector(`.pb-card[data-k="${k}"] .pb-msg`);
    if (el) el.textContent = msg || '';
  }

  // ---------- send ----------
  async function sendOne(aid, pid) {
    const p = allPosts[aid] && allPosts[aid][pid]; if (!p) return;
    const a = AUTHORS.find((x) => x.id === aid) || { name: aid };
    const k = `${aid}/${pid}`;
    if (!isBuilt(p)) return showEd(pid, aid);
    let map = null;
    try { map = (await db.ref(`users/${user.uid}/tiktokMap/${aid}`).once('value')).val(); } catch (e) {}
    if (!map || !map.openId) {
      if (confirm(`No TikTok account is picked for ${a.name} yet. Open this post and use Send once to pick it?`)) showEd(pid, aid);
      return;
    }
    if (SlideBuilder.sentLast24h(map.openId) >= 5) return toast(`${a.name} already has 5 inbox uploads in the last 24h (TikTok’s limit)`);
    if (isSent(p) && !confirm(`Already sent to ${a.name}’s inbox on ${fmtShort(p.tiktok.sentAt)}. Send again?`)) return;
    if (stale(p) && !confirm('The slides changed since they were built. Send the last built version anyway? (Open the post to rebuild.)')) return;
    const desc = [p.caption || '', p.hashtags || ''].map((x) => String(x).trim()).filter(Boolean).join('\n\n');
    setMsg(k, 'Sending to TikTok…'); render();
    try {
      await SlideBuilder.sendPost({ aid, pid, openId: map.openId, images: p.builtImages, title: p.slideshowTitle || '', description: desc, onMsg: (m) => setMsg(k, m) });
      setMsg(k, null); toast(`In ${a.name}’s TikTok inbox ✓`);
    } catch (e) {
      setMsg(k, null); toast('Send failed: ' + e.message);
    }
    render();
  }

  // Send all unsent: the Prepare & send tool for this week (and author),
  // so it builds what isn't built, pauses if the model is busy, and keeps
  // to TikTok's 5-a-day limit.
  function sendAll(aid) {
    const a = aid && aid !== 'all' ? AUTHORS.find((x) => x.id === aid) : null;
    const end = addDays(wk, 6);
    SlideBuilder.openBatch({
      from: ymd(wk), to: ymd(end), aid: a ? a.id : null, statuses: ['draft', 'ready'],
      title: a ? `Send ${a.name}’s unsent posts` : 'Send all unsent',
      intro: `Posts dated ${fmtShort(wk.getTime())} – ${fmtShort(end.getTime())}${a ? ' for ' + a.name : ''} that aren’t in an inbox yet. Anything not built gets laid out and built first. Untick any you want to skip.`,
    });
  }

  // ---------- month view (desktop) ----------
  function openMonth() {
    const mid = addDays(wk, 3); // the week's Thursday decides its month
    monthCur = monthCur || new Date(mid.getFullYear(), mid.getMonth(), 1);
    const ov = document.createElement('div'); ov.className = 'pb-mo';
    const paint = () => {
      const first = new Date(monthCur.getFullYear(), monthCur.getMonth(), 1);
      const start = monday(first);
      const byDay = {};
      for (const a of AUTHORS) for (const p of Object.values((allPosts || {})[a.id] || {})) {
        if (p && p.scheduledDate) (byDay[p.scheduledDate] = byDay[p.scheduledDate] || []).push({ a, p });
      }
      const todayS = ymd(new Date()), wkS = ymd(wk), wkE = ymd(addDays(wk, 6));
      let cells = '';
      const last = new Date(monthCur.getFullYear(), monthCur.getMonth() + 1, 0);
      for (let i = 0; i < 42; i++) {
        const d = addDays(start, i), s = ymd(d);
        if (i % 7 === 0 && d > last) break;
        const list = (byDay[s] || []).filter((x) => author === 'all' || x.a.id === author);
        const dots = list.slice(0, 8).map((x) => `<i style="background:${isSent(x.p) ? projColor(x.a) : 'transparent'};border:1.5px solid ${projColor(x.a)};box-sizing:border-box" title="${esc(x.a.name)}"></i>`).join('');
        cells += `<button class="pb-md ${d.getMonth() !== monthCur.getMonth() ? 'oth' : ''} ${s >= wkS && s <= wkE ? 'inwk' : ''} ${s === todayS ? 'today' : ''}" data-day="${s}" aria-label="${fmtDay(d)}: ${list.length} post${list.length === 1 ? '' : 's'}"><span class="d">${d.getDate()}</span><span class="pb-dots">${dots}</span></button>`;
      }
      ov.innerHTML = `<div class="pb-mp" role="dialog" aria-label="Month view">
  <div class="pb-mh"><button class="pb-nb" data-m="-1" aria-label="Previous month">&#8249;</button><b>${['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][monthCur.getMonth()]} ${monthCur.getFullYear()}</b><button class="pb-nb" data-m="1" aria-label="Next month">&#8250;</button></div>
  <div class="pb-mg">${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((x) => `<div class="pb-mw">${x}</div>`).join('')}${cells}</div>
  <div class="pb-ml">Each dot is a post (filled = in inbox)${author === 'all' ? '' : ' · ' + esc((AUTHORS.find((x) => x.id === author) || {}).name || '') + ' only'}. Pick a day to jump to its week.</div>
</div>`;
      ov.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { monthCur = new Date(monthCur.getFullYear(), monthCur.getMonth() + +b.dataset.m, 1); paint(); }));
      ov.querySelectorAll('[data-day]').forEach((b) => (b.onclick = () => { wk = monday(parse(b.dataset.day)); ov.remove(); monthCur = null; render(); }));
    };
    ov.onclick = (e) => { if (e.target === ov) { ov.remove(); monthCur = null; } };
    paint();
    document.body.appendChild(ov);
  }

  window.PostBoard = { render };
})();
