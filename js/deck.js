/* Binary Academy deck engine — "bit notebook":
   - 1600x900 stage scaled to the screen; slides cross-fade, blocks rise in reading order
   - → / click: next point, then the next solver step, then the next slide (← goes back one step)
   - footer = an 8-bit register, one bit per section; ☰ opens the table of contents */
(function () {
  const BN = '০১২৩৪৫৬৭৮৯';
  const bn = (n) => String(n).replace(/[0-9]/g, (d) => BN[d]);
  window.bn = bn;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));

  const deck = $('#deck');
  const slides = $$('.slide', deck);
  const total = slides.length;
  let cur = 0;

  /* ---------- sections ---------- */
  const secs = [];
  slides.forEach((s, i) => {
    if (s.dataset.start) secs.push({ start: i, el: s, title: s.dataset.start });   // no divider slides here: a section starts on its first slide
    s.dataset.secIdx = secs.length - 1;
  });
  secs.forEach((x, k) => { x.end = k + 1 < secs.length ? secs[k + 1].start : total; });
  const titleOf = (s) => s.dataset.title || '';

  /* section dividers: the number and its binary on the left, the slides inside on the right */
  secs.forEach((x, k) => {
    const num = $('.sec-num', x.el); if (!num) return;
    const side = document.createElement('div'); side.className = 'sec-side';
    num.before(side); side.append(num);
    side.insertAdjacentHTML('beforeend', `<div class="sec-bin">= ${(k + 1).toString(2).padStart(3, '0')}<sub>2</sub><small>বাইনারিতে অংশ নম্বর</small></div>`);
    const right = side.nextElementSibling; if (!right) return;
    const items = slides.slice(x.start + 1, x.end).filter((s) => !s.classList.contains('endsc'))
      .map((s) => `<button data-goto="${s.id}"><i>${String(slides.indexOf(s) + 1).padStart(2, '0')}</i><span>${titleOf(s)}</span></button>`).join('');
    right.insertAdjacentHTML('beforeend', `<div class="sec-list"><div class="sl-h">এই অংশে যা আছে (ক্লিক করলে সরাসরি যাবে)</div><div class="sl-g">${items}</div></div>`);
  });

  /* 0/1 cells for any ".bits" text */
  $$('.bits').forEach((e) => { e.innerHTML = [...e.textContent.trim()].map((c) => `<i class="${c === '1' ? 'one' : ''}">${c}</i>`).join(''); });

  /* ---------- entrances: top-level blocks rise one after another ---------- */
  const BLOCK = '.eyebrow,h1,h2,.lead,p.small,.defn,.story,.card,table,.kbox,.tr-root,.tr-node,.parts,.flow,.sutra,[data-w],.tiles,ol.rules,.ftags,.pbox,.pvrow,.divbox,.unit,.volt2,.fq,.cq-q,.road .rd,.sec-side,.sec-list,.cv-txt>*,.cvc,.e-txt>*,.bytes,.ob';
  slides.forEach((s) => {
    let k = 0;
    $$(BLOCK, s).forEach((e) => {
      const p = e.parentElement.closest(BLOCK);
      if (p && s.contains(p)) return;                         // nested: moves with its parent
      if (e.classList.contains('f') || e.closest('.f')) return; // click-parts appear on their own click
      e.classList.add('ent'); e.style.setProperty('--i', Math.min(k++, 9));
    });
  });
  const play = (els) => { els.forEach((e) => e.classList.remove('go')); void deck.offsetWidth; els.forEach((e) => e.classList.add('go')); };

  /* ---------- footer (inside the stage) ---------- */
  const ico = { menu: 'M4 6h16M4 12h16M4 18h16', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' };
  const svg = (d) => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  deck.insertAdjacentHTML('beforeend', `<footer class="ft no-adv">
    <div class="ft-l"><img class="ft-logo" alt="Binary Academy" src="assets/ba-logo-horizontal-color.svg"></div>
    <div class="ft-m"><div class="reg" title="প্রতিটি ঘর একটি অংশ — শেষ হলে 1">${secs.map((x, k) => `<button class="rb" data-k="${k}" title="${bn(String(k + 1).padStart(2, '0'))} · ${x.title}">0<i><b></b></i></button>`).join('')}</div>
    <span class="ft-sec"></span></div>
    <div class="ft-r"><span class="ft-pg"></span>
    <div class="ft-btn"><button id="bm" title="সূচিপত্র (M)" aria-label="সূচিপত্র">${svg(ico.menu)}</button><button id="bp" title="আগে (←)" aria-label="আগে">${svg(ico.prev)}</button><button id="bn" class="pri" title="পরে (→ / স্পেস)" aria-label="পরে">${svg(ico.next)}</button><button id="bf" title="ফুলস্ক্রিন (F)" aria-label="ফুলস্ক্রিন">${svg(ico.full)}</button></div></div>
  </footer>`);
  const logo = $('.ft-logo', deck);

  /* ---------- scale the 1600x900 stage ---------- */
  function fit() {
    const s = Math.min(window.innerWidth / 1600, window.innerHeight / 900);
    deck.style.transform = `scale(${s})`;
    window.stageScale = s;
  }
  window.addEventListener('resize', fit);
  fit();

  /* ---------- click-parts ---------- */
  const frags = (sl) => $$('.f', sl).filter((el) => !el.closest('[data-steps]'))
    .sort((a, b) => (+a.dataset.i || 0) - (+b.dataset.i || 0));
  function setFrags(sl, all) { frags(sl).forEach((f) => { f.classList.toggle('in', all); f.classList.toggle('seen', all); }); }

  /* ---------- solver steps, driven by next / prev ---------- */
  const bars = (sl) => $$('.stepbar', sl).filter((b) => b.offsetParent !== null);
  function follow(sl) {
    $$('.s.cur,.new.now', sl).forEach((x) => x.classList.remove('cur', 'now'));
    $$('.bk', sl).forEach((b) => { const n = $$('.bk-vis .new', b).pop(); if (n) n.classList.add('now'); });
    const lastS = $$('[data-steps] .s.in', sl).pop(); if (lastS) lastS.classList.add('cur');
    $$('.bk-vis,.cq-ans,[data-steps]', sl).forEach((box) => {
      if (box.scrollHeight <= box.clientHeight + 4) return;
      const t = $$('.new,.s.in,.bk-res', box).pop();
      if (!t) { box.scrollTop = 0; return; }
      const sc = window.stageScale || 1;
      const top = (t.getBoundingClientRect().top - box.getBoundingClientRect().top) / sc + box.scrollTop;
      const bottom = top + t.getBoundingClientRect().height / sc;
      if (bottom > box.scrollTop + box.clientHeight - 24) box.scrollTo({ top: bottom - box.clientHeight + 48, behavior: 'smooth' });
      else if (top < box.scrollTop) box.scrollTo({ top: Math.max(0, top - 24), behavior: 'smooth' });
    });
  }
  window.deckFollow = () => follow(slides[cur]);
  function stepFwd(sl) {
    const nx = bars(sl).map((b) => $('.nx', b)).find((b) => b && !b.disabled);
    if (!nx) return false;
    nx.click(); return true;
  }
  function stepBack(sl) {
    const b = bars(sl).reverse().find((x) => x.back && x.at && x.at() > 0);
    if (!b) return false;
    b.back(); requestAnimationFrame(() => follow(sl)); return true;
  }

  /* ---------- show a slide (cross-fade) ---------- */
  let leaving = null, leaveT = 0;
  function render() {
    const s = slides[cur];
    const id = s.id || String(cur + 1);
    if (location.hash.slice(2) !== id) history.replaceState(null, '', '#/' + id);
    document.title = `${titleOf(s) || 'ওরিয়েন্টেশন'} · Binary Academy`;
    window.deckIndex = cur;
    const si = +s.dataset.secIdx;
    $$('.rb', deck).forEach((b, k) => {
      const x = secs[k], state = k < si ? 'done' : k === si ? 'now' : '';
      b.className = 'rb ' + state; b.firstChild.nodeValue = k <= si ? '1' : '0';
      $('b', b).style.width = k === si ? `${((cur - x.start + 1) / (x.end - x.start)) * 100}%` : '0';
    });
    $('.ft-sec', deck).textContent = s.dataset.sec || '';
    $('.ft-pg', deck).textContent = `${bn(cur + 1)} / ${bn(total)}`;
    const dark = s.classList.contains('dark');
    logo.src = `assets/${s.classList.contains('section') || dark ? 'ba-logo-horizontal-reversed' : 'ba-logo-horizontal-color'}.svg`;
    deck.classList.toggle('on-dark', dark);
    deck.classList.toggle('on-cover', s.classList.contains('title'));
  }
  function show(i, opts = {}) {
    i = Math.max(0, Math.min(total - 1, i));
    const A = slides[cur], B = slides[i];
    if (A === B && !opts.force) return;
    if (leaving) { clearTimeout(leaveT); leaving.classList.remove('active', 'leaving'); leaving = null; }
    setFrags(B, !!opts.revealAll);
    B.classList.add('active');
    if (A !== B) {
      A.dispatchEvent(new CustomEvent('slide:leave'));
      const dur = matchMedia('(prefers-reduced-motion: reduce)').matches || opts.instant ? 1 : 280;
      A.classList.add('leaving'); leaving = A;
      A.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur, easing: 'ease-out' });
      B.animate([{ opacity: 0 }, { opacity: 1 }], { duration: dur, easing: 'ease-out' });
      leaveT = setTimeout(() => { A.classList.remove('active', 'leaving'); leaving = null; }, dur);
    }
    cur = i;
    B.dispatchEvent(new CustomEvent('slide:enter'));
    play($$('.ent', B));
    render();
    requestAnimationFrame(() => follow(B));
    tocMark();
  }
  function next() {
    const sl = slides[cur];
    const fr = frags(sl).find((f) => !f.classList.contains('in'));
    if (fr) { fr.classList.add('in'); fr.dispatchEvent(new CustomEvent('frag:in', { bubbles: true })); return; }
    if (stepFwd(sl)) return;
    if (cur < total - 1) show(cur + 1);
  }
  function prev() {
    const sl = slides[cur];
    if (stepBack(sl)) return;
    const shown = frags(sl).filter((f) => f.classList.contains('in'));
    if (shown.length) { shown[shown.length - 1].classList.remove('in', 'seen'); return; }
    if (cur > 0) show(cur - 1, { revealAll: true });
  }
  function goto(target) {
    let i = typeof target === 'number' ? target : slides.findIndex((s) => s.id === target);
    if (i < 0) i = parseInt(target, 10) - 1;
    if (!isNaN(i) && i !== cur) show(i, { force: true });
  }
  window.deckAPI = { next, prev, goto, get index() { return cur; } };

  /* any solver button / input: keep the newest row highlighted and in view */
  document.addEventListener('click', (e) => { if (e.target.closest('.stepbar,.pre,.bk-ctl,.seg')) setTimeout(() => follow(slides[cur]), 20); });
  document.addEventListener('input', () => setTimeout(() => follow(slides[cur]), 20));

  /* ---------- table of contents ---------- */
  document.body.insertAdjacentHTML('beforeend', `<aside class="toc" id="toc" aria-label="সূচিপত্র"><div class="toc-h"><b>সূচিপত্র</b><button class="toc-x" aria-label="বন্ধ">✕</button></div><div class="toc-b"></div></aside><div class="toc-bg"></div>`);
  const toc = $('#toc'), tocBg = $('.toc-bg');
  const link = (s) => `<a data-go="${slides.indexOf(s)}"><small>${String(slides.indexOf(s) + 1).padStart(2, '0')}</small>${titleOf(s)}</a>`;
  $('.toc-b', toc).innerHTML = `<h4>শুরু</h4>${slides.slice(0, secs[0] ? secs[0].start : total).map(link).join('')}` +
    secs.map((x, k) => `<h4><code>${(k + 1).toString(2).padStart(3, '0')}</code>${bn(String(k + 1).padStart(2, '0'))} · ${x.title}</h4>${slides.slice(x.start, x.end).map(link).join('')}`).join('');
  function tocMark() { $$('a', toc).forEach((a) => a.classList.toggle('now', +a.dataset.go === cur)); }
  function menu(force) {
    const on = force === undefined ? !toc.classList.contains('open') : force;
    toc.classList.toggle('open', on); tocBg.classList.toggle('open', on);
    if (on) setTimeout(() => $('a.now', toc)?.scrollIntoView({ block: 'center' }), 60);
  }
  toc.onclick = (e) => { const a = e.target.closest('[data-go]'); if (a) { menu(false); goto(+a.dataset.go); } if (e.target.closest('.toc-x')) menu(false); };
  tocBg.onclick = () => menu(false);

  /* ---------- input ---------- */
  const isTyping = (el) => el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const ae = document.activeElement;
    if (e.key === 'Escape') { menu(false); if (isTyping(ae)) ae.blur(); return; }
    if (isTyping(ae)) return;
    const onBtn = ae && ae.tagName === 'BUTTON';
    switch (e.key) {
      case 'ArrowRight': case 'PageDown': case 'ArrowDown': e.preventDefault(); if (onBtn) ae.blur(); next(); break;
      case ' ': if (onBtn) return; e.preventDefault(); next(); break;
      case 'ArrowLeft': case 'PageUp': case 'ArrowUp': case 'Backspace': e.preventDefault(); if (onBtn) ae.blur(); prev(); break;
      case 'Home': goto(0); break;
      case 'End': show(total - 1, { revealAll: true }); break;
      case 'm': case 'M': case 'o': case 'O': menu(); break;
      case 'f': case 'F': toggleFull(); break;
    }
  });
  // click on the slide = next (left fifth = back); buttons, inputs and tools keep their own clicks,
  // but a tap on the solver's khata shows its next step
  deck.addEventListener('click', (e) => {
    const t = e.target;
    if (t.closest('button,input,select,textarea,a,label,[data-goto],.quiz,.no-adv')) return;
    if (t.closest('[data-w],[data-steps]') && !t.closest('.bk-vis,.cq-ans')) return;
    if (window.getSelection && String(window.getSelection()).length) return;
    const r = deck.getBoundingClientRect();
    (e.clientX - r.left) / r.width < 0.2 ? prev() : next();
  });
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-goto]');
    if (g) { e.preventDefault(); goto(g.dataset.goto); }
  });
  let tx = null, ty = null, byPen = false;
  deck.addEventListener('pointerdown', (e) => { byPen = e.pointerType === 'pen'; }, true);   // a pen points and writes; only fingers swipe
  deck.addEventListener('touchstart', (e) => {
    if (byPen || e.target.closest('input,select,button,[data-w] svg,.no-swipe')) { tx = null; return; }
    tx = e.touches[0].clientX; ty = e.touches[0].clientY;
  }, { passive: true });
  deck.addEventListener('touchend', (e) => {
    if (tx === null) return;
    const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    tx = null;
  });
  $('#bp').onclick = (e) => { e.currentTarget.blur(); prev(); };
  $('#bn').onclick = (e) => { e.currentTarget.blur(); next(); };
  $('#bm').onclick = (e) => { e.currentTarget.blur(); menu(); };
  $('#bf').onclick = (e) => { e.currentTarget.blur(); toggleFull(); };
  $('.reg', deck).onclick = (e) => { const b = e.target.closest('.rb'); if (b) goto(secs[+b.dataset.k].start); };
  function toggleFull() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
    else document.exitFullscreen?.();
  }

  /* ---------- cover: one number shown in all four systems, counting up ---------- */
  const cvc = $('#cvc');
  if (cvc) {
    const rows = [[10, 'দশমিক', 3], [2, 'বাইনারি', 8], [8, 'অক্টাল', 3], [16, 'হেক্সাডেসিমাল', 2]];
    $('.cvc-rows', cvc).innerHTML = rows.map(([b, name, w]) => `<div class="cv-r" data-b="${b}"><span class="cv-l">${name}<small>বেস ${bn(b)}</small></span><span class="cv-d">${'<i>0</i>'.repeat(w)}</span><span class="cv-b">${b}</span></div>`).join('');
    let n = 0, timer = null;
    const set = (v) => rows.forEach(([b, , w]) => {
      const s = v.toString(b).toUpperCase().padStart(w, '0'); const lead = s.search(/[^0]/);
      $$(`.cv-r[data-b="${b}"] i`, cvc).forEach((c, k) => {
        if (c.textContent !== s[k]) { c.textContent = s[k]; c.classList.remove('flip'); void c.offsetWidth; c.classList.add('flip'); }
        c.classList.toggle('one', s[k] === '1' && b === 2);
        c.classList.toggle('z', b !== 2 && (lead < 0 ? k < w - 1 : k < lead));
      });
    });
    const tick = () => { n = (n + 1) % 256; set(n); };
    const cover = cvc.closest('.slide');
    cover.addEventListener('slide:enter', () => { clearInterval(timer); n = 0; set(0); timer = setInterval(tick, 1100); });
    cover.addEventListener('slide:leave', () => clearInterval(timer));
    set(0);
  }

  /* ---------- start ---------- */
  window.addEventListener('hashchange', () => {
    const h = location.hash.slice(2);
    const i = slides.findIndex((s) => s.id === h);
    const k = i >= 0 ? i : parseInt(h, 10) - 1;
    if (!isNaN(k) && k !== cur) show(k, { force: true, instant: true });
  });
  const h0 = location.hash.slice(2);
  const i0 = slides.findIndex((s) => s.id === h0);
  cur = i0 >= 0 ? i0 : Math.max(0, (parseInt(h0, 10) || 1) - 1);
  slides[cur].classList.add('active');
  setFrags(slides[cur], false);
  slides[cur].dispatchEvent(new CustomEvent('slide:enter'));
  play($$('.ent', slides[cur]));
  render(); tocMark();
})();
