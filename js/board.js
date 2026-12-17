/* Whiteboard for the deck
   - corner button (bottom-left) or W opens it; Esc or ✕ closes it
   - pen, highlighter, eraser; 7 colours; 3 sizes; undo / redo / clear
   - "স্লাইড" writes on top of the slide (marks stay on that slide, also after closing);
     "সাদা" and "খাতা" give a blank white / grid board for that slide
   - ← → and the footer buttons still change slides while it is open
   - rub with the back of the hand (or palm) to erase while the pen stays selected; ✋ button turns this on/off
   - graphics tablet / stylus: a pointer follows the pen (also while hovering, and as a red dot while the board is closed),
     line thickness follows pen pressure, the eraser end and the side button erase, and a resting palm is ignored
   keys while open: P pen · H highlighter · E eraser · 1–7 colour · Ctrl+Z undo · Ctrl+Y redo */
(function () {
  const deck = document.getElementById('deck');
  if (!deck) return;
  const W = 1600, H = 900;
  const slides = Array.from(deck.querySelectorAll('.slide'));

  const COLORS = [['#1B365D', 'নেভি'], ['#005A9C', 'নীল'], ['#D7263D', 'লাল'], ['#1E9E58', 'সবুজ'], ['#F28C28', 'কমলা'], ['#111111', 'কালো'], ['#FFFFFF', 'সাদা']];
  const SIZES = [3, 6, 11];
  const TOOLS = { pen: 'কলম (P)', hl: 'হাইলাইটার (H)', er: 'ইরেজার (E)' };
  const ICON = {
    pen: 'M4 20l4.5-1L19 8.5 15.5 5 5 15.5 4 20zM13.5 7l3.5 3.5',
    hl: 'M5 19h6M7.5 15.5l-2 2.5h4l1.5-1.5M7.5 15.5l7-7 4 4-7 7zM14.5 8.5l2-2 4 4-2 2',
    er: 'M9 20h11M4.6 14.6l8.8-8.8a2 2 0 0 1 2.8 0l2.8 2.8a2 2 0 0 1 0 2.8L11 19.4H8.6l-4-4a.6.6 0 0 1 0-.8zM9 10l5 5',
    undo: 'M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
    redo: 'M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13',
    clear: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
    palm: 'M18 11V6a2 2 0 0 0-4 0v5M14 10V4a2 2 0 0 0-4 0v6M10 10.5V6a2 2 0 0 0-4 0v8M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.9-6-2.3l-3.6-3.6a2 2 0 0 1 2.8-2.8L7 15',
    close: 'M6 6l12 12M18 6L6 18',
  };
  const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;

  const st = { on: false, tool: 'pen', color: COLORS[0][0], size: 1, bg: 'slide' };
  st.palm = true;                     // rub with the back of the hand / palm to erase
  const pages = new Map();            // key → { acts: [strokes and 'clear' marks], redo: [] }
  let activeId = (slides[window.deckIndex || 0] || slides[0]).id;

  /* ---------- saved in this browser (localStorage) until cleared ---------- */
  const STORE = 'ba-whiteboard:' + location.pathname;
  let saveT = 0;
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(STORE) || 'null');
      if (!d || d.v !== 1) return;
      Object.entries(d.pages || {}).forEach(([k, list]) => pages.set(k, {
        acts: list.map((s) => {
          const pts = s.p.reduce((a, v, i) => (i % 2 ? a[a.length - 1].push(v) : a.push([v]), a), []);
          if (s.q) pts.forEach((p, i) => p.push(s.q[i] || s.w));
          return { t: s.t, c: s.c, w: s.w, pts };
        }),
        redo: [],
      }));
      if (d.st) ['tool', 'color', 'size', 'bg', 'palm'].forEach((x) => { if (d.st[x] !== undefined) st[x] = d.st[x]; });
    } catch (e) { /* unreadable save: start clean */ }
  }
  function saveNow() {
    clearTimeout(saveT);
    const out = { v: 1, st: { tool: st.tool, color: st.color, size: st.size, bg: st.bg, palm: st.palm }, pages: {} };
    pages.forEach((pg, k) => {
      const vis = visible(pg);
      if (vis.length) out.pages[k] = vis.map((s) => {
        const o = { t: s.t, c: s.c, w: s.w, p: s.pts.flatMap(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]) };
        if (s.t === 'er' || s.pts[0].length > 2) o.q = s.pts.map((p) => Math.round((p[2] || s.w) * 10) / 10);   // width per point: hand erasing, pen pressure
        return o;
      });
    });
    try { localStorage.setItem(STORE, JSON.stringify(out)); }
    catch (e) { console.warn('Whiteboard: browser storage is full, the newest marks were not saved.'); }
  }
  const save = () => { clearTimeout(saveT); saveT = setTimeout(saveNow, 400); };
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) saveNow(); });

  /* ---------- DOM ---------- */
  deck.insertAdjacentHTML('beforeend', `
    <div class="wb no-adv no-swipe" aria-hidden="true"><canvas class="wb-main"></canvas><canvas class="wb-live"></canvas></div>
    <button class="wb-btn no-adv" title="হোয়াইটবোর্ড (W)" aria-label="হোয়াইটবোর্ড">${svg(ICON.pen)}</button>
    <div class="wb-bar no-adv no-swipe" role="toolbar" aria-label="হোয়াইটবোর্ড">
      ${Object.keys(TOOLS).map((t) => `<button data-tool="${t}" title="${TOOLS[t]}" aria-label="${TOOLS[t]}">${svg(ICON[t])}</button>`).join('')}
      <button data-act="palm" class="palm" title="হাতের পিঠ বা তালু ঘষে মোছা — চালু / বন্ধ" aria-label="হাত দিয়ে মোছা">${svg(ICON.palm)}</button>
      <span class="sep"></span>
      ${COLORS.map(([c, n], i) => `<button class="sw" data-color="${c}" style="--c:${c}" title="${n} (${i + 1})" aria-label="${n}"></button>`).join('')}
      <span class="sep"></span>
      ${SIZES.map((s, i) => `<button class="sz" data-size="${i}" title="${['সরু', 'মাঝারি', 'মোটা'][i]}" aria-label="${['সরু', 'মাঝারি', 'মোটা'][i]}"><i style="width:${s + 3}px;height:${s + 3}px"></i></button>`).join('')}
      <span class="sep"></span>
      <button data-act="undo" title="আগের অবস্থা (Ctrl+Z)" aria-label="আগের অবস্থা">${svg(ICON.undo)}</button>
      <button data-act="redo" title="আবার (Ctrl+Y)" aria-label="আবার">${svg(ICON.redo)}</button>
      <button data-act="clear" title="সব মুছে ফেলো" aria-label="সব মুছে ফেলো">${svg(ICON.clear)}</button>
      <span class="sep"></span>
      <div class="seg">${[['slide', 'স্লাইড'], ['white', 'সাদা'], ['grid', 'খাতা']].map(([b, n]) => `<button data-bg="${b}" title="${b === 'slide' ? 'স্লাইডের উপর লেখো' : b === 'white' ? 'সাদা বোর্ড' : 'খাতার ঘর'}">${n}</button>`).join('')}</div>
      <span class="sep"></span>
      <button data-act="close" title="বন্ধ (Esc)" aria-label="বন্ধ">${svg(ICON.close)}</button>
    </div>`);
  const layer = deck.querySelector('.wb'), bar = deck.querySelector('.wb-bar'), btn = deck.querySelector('.wb-btn');
  const main = layer.querySelector('.wb-main'), live = layer.querySelector('.wb-live');
  const ptr = document.createElement('div');          // the pointer everyone sees; on <body> so it stays above every panel
  ptr.className = 'wb-ptr'; ptr.innerHTML = '<i></i><b></b>';
  document.body.append(ptr);
  const mctx = main.getContext('2d'), lctx = live.getContext('2d');

  /* ---------- pages ---------- */
  const keyNow = () => (st.on && st.bg !== 'slide' ? 'b:' : 's:') + activeId;
  function page(k = keyNow()) { if (!pages.has(k)) pages.set(k, { acts: [], redo: [] }); return pages.get(k); }
  const visible = (pg) => { const i = pg.acts.lastIndexOf('clear'); return pg.acts.slice(i + 1); };

  /* ---------- drawing ---------- */
  /* pressure ink: every point carries its own width; from > 1 draws only the newest part */
  function drawInk(ctx, p, from = 1) {
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (from === 1) { ctx.beginPath(); ctx.arc(p[0][0], p[0][1], p[0][2] / 2, 0, Math.PI * 2); ctx.fill(); }
    for (let i = Math.max(1, from); i < p.length; i++) {
      const a = i === 1 ? p[0] : mid(p[i - 2], p[i - 1]), b = mid(p[i - 1], p[i]);
      ctx.lineWidth = (p[i - 1][2] + p[i][2]) / 2;
      ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.quadraticCurveTo(p[i - 1][0], p[i - 1][1], b[0], b[1]);
      if (i === p.length - 1) ctx.lineTo(p[i][0], p[i][1]);
      ctx.stroke();
    }
  }
  function drawStroke(ctx, s, from) {
    const p = s.pts;
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.lineWidth = s.w;
    ctx.strokeStyle = ctx.fillStyle = s.c;
    if (s.t === 'er') {
      // eraser: segment by segment, so a hand-sized eraser can change width as the hand moves
      ctx.globalCompositeOperation = 'destination-out'; ctx.strokeStyle = ctx.fillStyle = '#000';
      const w0 = p[0][2] || s.w;
      ctx.beginPath(); ctx.arc(p[0][0], p[0][1], w0 / 2, 0, Math.PI * 2); ctx.fill();
      for (let i = 1; i < p.length; i++) {
        ctx.lineWidth = p[i][2] || s.w;
        ctx.beginPath(); ctx.moveTo(p[i - 1][0], p[i - 1][1]); ctx.lineTo(p[i][0], p[i][1]); ctx.stroke();
      }
      ctx.restore();
      return;
    }
    if (s.t === 'pen' && p[0].length > 2) { drawInk(ctx, p, from); ctx.restore(); return; }
    if (s.t === 'hl') ctx.globalAlpha = 0.32;
    if (p.length < 3) {
      ctx.beginPath(); ctx.arc(p[0][0], p[0][1], s.w / 2, 0, Math.PI * 2); ctx.fill();
      if (p.length === 2) { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); ctx.lineTo(p[1][0], p[1][1]); ctx.stroke(); }
    } else {
      ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]);
      for (let i = 1; i < p.length - 1; i++) {
        const mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
        ctx.quadraticCurveTo(p[i][0], p[i][1], mx, my);
      }
      const l = p[p.length - 1]; ctx.lineTo(l[0], l[1]); ctx.stroke();
    }
    ctx.restore();
  }
  function redraw() {
    mctx.clearRect(0, 0, W, H); lctx.clearRect(0, 0, W, H);
    visible(page()).forEach((s) => drawStroke(mctx, s));
    sync();
  }
  function resize() {
    const k = Math.min(3, Math.max(1, (window.stageScale || 1) * (window.devicePixelRatio || 1)));
    [main, live].forEach((c) => { c.width = Math.round(W * k); c.height = Math.round(H * k); });
    [mctx, lctx].forEach((x) => x.setTransform(c2k(main), 0, 0, c2k(main), 0, 0));
    redraw();
  }
  const c2k = (c) => c.width / W;
  window.addEventListener('resize', () => requestAnimationFrame(resize));

  /* ---------- pointer ---------- */
  const width = () => (st.tool === 'pen' ? SIZES[st.size] : st.tool === 'hl' ? SIZES[st.size] * 4 + 8 : SIZES[st.size] * 5 + 16);
  function pt(e) {
    const r = layer.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
  }
  /* pressure: 0.5 (what a pen without pressure reports) gives exactly the chosen size */
  const pressW = (e, w, last) => {
    const t = Math.max(1.6, w * (0.4 + 1.2 * (e.pressure || 0)));
    return last ? last + (t - last) * 0.35 : t;        // eased, so the line does not wobble
  };

  /* ---------- the visible pointer ----------
     on the open board: a ring in the pen's colour around the real nib size (or the eraser's circle), for pen and mouse
     anywhere else: a red dot for a pen, because a hovering pen has no arrow of its own in many tablets and screen shares */
  let at = null, penT = 0;                             // last pointer position; time of the last pen event
  const penNear = () => at && at.type === 'pen' && performance.now() - penT < 800;
  function drawPtr() {
    const onBoard = at && st.on && at.board;
    const mode = onBoard ? (at.er || st.tool === 'er' ? 'er' : 'ink') : at && at.type === 'pen' ? 'spot' : '';
    document.documentElement.classList.toggle('pen-in', !!at && at.type === 'pen');
    ptr.className = 'wb-ptr' + (mode ? ' show ' + mode : '') + (at && at.down ? ' down' : '');
    if (!mode) return;
    const k = window.stageScale || 1;
    const nib = mode === 'spot' ? 16 : mode === 'er' ? SIZES[st.size] * 5 + 16 : width();
    ptr.style.setProperty('--nib', nib * k + 'px');
    ptr.style.setProperty('--ring', Math.max(mode === 'spot' ? 46 : 36, mode === 'ink' ? nib + 16 : 0) * k + 'px');
    ptr.style.setProperty('--c', mode === 'ink' ? st.color : '#D7263D');
    ptr.style.setProperty('--na', mode === 'ink' && st.tool === 'hl' ? 0.4 : 1);
    ptr.style.transform = `translate(${at.x}px,${at.y}px)`;
  }
  function track(e) {
    if (e.pointerType === 'pen') penT = performance.now();
    if (e.pointerType === 'touch') { if (!penNear()) { at = null; drawPtr(); } return; }
    const s = strokes.get(e.pointerId);
    at = { x: e.clientX, y: e.clientY, type: e.pointerType, board: !!s || layer.contains(e.target), down: e.buttons > 0, er: !!s && s.t === 'er' };
    drawPtr();
  }
  ['pointermove', 'pointerdown', 'pointerup'].forEach((n) => window.addEventListener(n, track, { passive: true }));
  document.addEventListener('pointerout', (e) => { if (!e.relatedTarget && at && e.pointerType === at.type) { at = null; drawPtr(); } });
  window.addEventListener('blur', () => { at = null; drawPtr(); });
  function refreshPtr() {                              // tool, slide or board changed under a still pen
    if (at) at.board = layer.contains(document.elementFromPoint(at.x, at.y));
    drawPtr();
  }

  /* hand erasing, without touching the eraser button:
     - a touch much bigger than a fingertip (back of the hand, palm) erases, as wide as the hand
     - 3 or more touches at once are a hand too (for screens that report every touch as the same size)
     - the eraser end or the side button of a stylus, or the right mouse button, also erases (at the eraser's own size) */
  const HAND_PX = 34;                 // contact wider than this (screen px) = hand, not a finger
  const HAND_MIN = 90;                // smallest hand eraser, in stage px
  const scr = () => layer.getBoundingClientRect().width / W;          // screen px per stage px
  const contact = (e) => Math.max(e.width || 0, e.height || 0);
  const bigTouch = (e) => st.palm && e.pointerType === 'touch' && contact(e) >= HAND_PX;
  const handW = (e) => Math.min(420, Math.max(HAND_MIN, (contact(e) / scr()) * 1.25));
  const altErase = (e) => (e.pointerType === 'pen' && (e.button === 5 || e.button === 2 || (e.buttons & 34))) || (e.pointerType === 'mouse' && e.button === 2);

  const strokes = new Map();          // pointerId → stroke being drawn (several fingers / hands at once)
  function renderLive() { lctx.clearRect(0, 0, W, H); strokes.forEach((s) => { if (s.t !== 'er') drawStroke(lctx, s); }); }
  function toHand(s, e) {             // turn a pen stroke in progress into a hand eraser (its ink is not kept)
    const l = s.pts[s.pts.length - 1];
    s.t = 'er'; s.hand = true; s.w = e ? handW(e) : HAND_MIN;
    s.pts = [[l[0], l[1], s.w]];
    drawStroke(mctx, s);
  }
  layer.addEventListener('pointerdown', (e) => {
    if (!st.on) return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;
    if (e.pointerType === 'touch' && penNear()) { e.preventDefault(); return; }   // the hand resting on a pen display
    e.preventDefault();
    try { layer.setPointerCapture(e.pointerId); } catch (_) { /* synthetic events */ }
    const p = pt(e);
    let s;
    if (bigTouch(e) || altErase(e)) { const w = bigTouch(e) ? handW(e) : SIZES[st.size] * 5 + 16; s = { t: 'er', hand: bigTouch(e), w, pts: [[p[0], p[1], w]] }; }
    else s = { t: st.tool, c: st.color, w: width(), pts: [st.tool === 'er' ? [p[0], p[1], width()] : st.tool === 'pen' && e.pointerType === 'pen' ? [p[0], p[1], pressW(e, width())] : p] };
    s.kind = e.pointerType;
    strokes.set(e.pointerId, s);
    // a hand that lands as several touches: every touch becomes part of the eraser
    if (st.palm && e.pointerType === 'touch') {
      const touches = [...strokes.values()].filter((x) => x.kind === 'touch');
      if (touches.length >= 3) touches.forEach((x) => { if (x.t !== 'er') toHand(x); });
    }
    if (s.t === 'er') drawStroke(mctx, s);
    renderLive();
  });
  layer.addEventListener('pointermove', (e) => {
    if (!st.on) return;
    const s = strokes.get(e.pointerId);
    if (!s) return;
    if (!s.hand && bigTouch(e)) toHand(s, e);          // the hand was laid down after the first touch
    const evs = (e.getCoalescedEvents && e.getCoalescedEvents().length) ? e.getCoalescedEvents() : [e];
    const before = s.pts.length;
    evs.forEach((ev) => {
      const q = pt(ev), l = s.pts[s.pts.length - 1];
      if (Math.hypot(q[0] - l[0], q[1] - l[1]) <= 1.2) return;
      if (s.t === 'er') q.push(s.hand && bigTouch(ev) ? handW(ev) : s.hand ? Math.max(l[2] || s.w, HAND_MIN) : s.w);
      else if (l.length > 2) q.push(pressW(ev, s.w, l[2]));
      s.pts.push(q);
    });
    if (s.t === 'er') drawStroke(mctx, { ...s, pts: s.pts.slice(Math.max(0, before - 1)) });
    else if (s.pts[0].length > 2 && strokes.size === 1) { if (s.pts.length > before) drawStroke(lctx, s, before); }   // only the new part: no lag on long lines
    else renderLive();
  });
  function finish(e) {
    const s = strokes.get(e.pointerId);
    if (!s) return;
    strokes.delete(e.pointerId);
    if (s.t !== 'er') drawStroke(mctx, s);
    renderLive();
    const pg = page(); pg.acts.push({ t: s.t, c: s.c, w: s.w, pts: s.pts }); pg.redo = [];
    sync(); save();
  }
  layer.addEventListener('pointerup', finish);
  layer.addEventListener('pointercancel', finish);
  layer.addEventListener('contextmenu', (e) => { if (st.on) e.preventDefault(); });
  layer.addEventListener('click', (e) => e.stopPropagation());

  /* ---------- actions ---------- */
  function undo() { const pg = page(); if (!pg.acts.length) return; pg.redo.push(pg.acts.pop()); redraw(); save(); }
  function redo() { const pg = page(); if (!pg.redo.length) return; pg.acts.push(pg.redo.pop()); redraw(); save(); }
  function clear() { const pg = page(); if (!visible(pg).length) return; pg.acts.push('clear'); pg.redo = []; redraw(); save(); }
  function setTool(t) { st.tool = t; sync(); save(); }
  function setColor(c) { st.color = c; if (st.tool === 'er') st.tool = 'pen'; sync(); save(); }
  function setBg(b) { st.bg = b; layer.classList.toggle('bg-white', b === 'white'); layer.classList.toggle('bg-grid', b === 'grid'); redraw(); save(); }
  function open() {
    st.on = true; deck.classList.add('wb-on');
    // dark slides: start with a light pen so it shows
    const s = slides.find((x) => x.id === activeId);
    if (st.bg === 'slide' && s && (s.classList.contains('dark') || s.classList.contains('section')) && /^#(1B365D|005A9C|111111)$/.test(st.color)) st.color = '#FFFFFF';
    setBg(st.bg);
  }
  function close() { st.on = false; strokes.clear(); deck.classList.remove('wb-on'); redraw(); }
  const toggle = () => (st.on ? close() : open());

  function sync() {
    bar.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === st.tool));
    bar.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', b.dataset.color === st.color && st.tool !== 'er'));
    bar.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('on', +b.dataset.size === st.size));
    bar.querySelectorAll('[data-bg]').forEach((b) => b.classList.toggle('on', b.dataset.bg === st.bg));
    const palmBtn = bar.querySelector('[data-act=palm]');
    palmBtn.classList.toggle('lit', st.palm);
    palmBtn.title = `হাতের পিঠ বা তালু ঘষে মোছা — ${st.palm ? 'চালু (বন্ধ করতে চাপো)' : 'বন্ধ (চালু করতে চাপো)'}`;
    const pg = page();
    bar.querySelector('[data-act=undo]').disabled = !pg.acts.length;
    bar.querySelector('[data-act=redo]').disabled = !pg.redo.length;
    bar.querySelector('[data-act=clear]').disabled = !visible(pg).length;
    refreshPtr();
  }

  btn.addEventListener('click', (e) => { e.currentTarget.blur(); toggle(); });
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    b.blur();
    if (b.dataset.tool) setTool(b.dataset.tool);
    else if (b.dataset.color) setColor(b.dataset.color);
    else if (b.dataset.size) { st.size = +b.dataset.size; sync(); save(); }
    else if (b.dataset.bg) setBg(b.dataset.bg);
    else if (b.dataset.act === 'palm') { st.palm = !st.palm; sync(); save(); }
    else ({ undo, redo, clear, close })[b.dataset.act]?.();
  });

  /* ---------- keys (capture, so the deck does not also act on them) ---------- */
  const typing = (el) => el && (/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) || el.isContentEditable);
  document.addEventListener('keydown', (e) => {
    if (typing(document.activeElement)) return;
    const k = e.key.toLowerCase();
    if (!e.ctrlKey && !e.metaKey && !e.altKey && k === 'w') { e.preventDefault(); toggle(); return; }
    if (!st.on) return;
    let hit = true;
    if ((e.ctrlKey || e.metaKey) && k === 'z') (e.shiftKey ? redo : undo)();
    else if ((e.ctrlKey || e.metaKey) && k === 'y') redo();
    else if (e.ctrlKey || e.metaKey || e.altKey) hit = false;
    else if (k === 'escape') close();
    else if (k === 'p') setTool('pen');
    else if (k === 'h') setTool('hl');
    else if (k === 'e') setTool('er');
    else if (/^[1-7]$/.test(k)) setColor(COLORS[+k - 1][0]);
    else hit = false;
    if (hit) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  /* ---------- follow the deck ---------- */
  slides.forEach((s) => s.addEventListener('slide:enter', () => { activeId = s.id; strokes.clear(); redraw(); }));
  window.deckBoard = { open, close, toggle };
  load();
  resize();
})();
