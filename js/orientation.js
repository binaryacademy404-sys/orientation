/* Orientation deck widgets. Loaded before deck.js, so the engine sees the finished slides.
   A ".stepbar" with a ".nx" button is driven by → and ←, like the solvers in the chapter decks. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const bn = (n) => String(n).replace(/[0-9]/g, (d) => '০১২৩৪৫৬৭৮৯'[d]);
  const CH = window.CHAPTERS, MAP = window.ROADMAP;
  const cls = { '৩ক': 'c3a', '৩খ': 'c3b', '৪': 'c4', '৫': 'c5', '৬': 'c6', '১': 'c1', '২': 'c2', '১+২': 'c1', R: 'cr' };
  const W = {};

  /* a widget the → key walks through: show(i) draws state i of n */
  function steps(el, n, show) {
    let i = 0;
    const bar = $('.stepbar', el), nx = $('.nx', bar);
    const go = (k) => { i = Math.max(0, Math.min(n - 1, k)); show(i); nx.disabled = i === n - 1; };
    nx.onclick = (e) => { e.currentTarget.blur(); go(i + 1); };
    bar.back = () => go(i - 1);
    bar.at = () => i;
    go(0);
    return go;
  }

  /* ---------- roadmap overview: both batches on one 24-week scale ---------- */
  W.gantt = (el) => {
    const runs = (b) => MAP[b].weeks.reduce((a, w) => { const l = a[a.length - 1]; if (l && l.ch === w.ch) l.n++; else a.push({ ch: w.ch, n: 1 }); return a; }, []);
    const row = (b, name, sub) => `<div class="g-b"><div class="g-n"><b>${name}</b><span>${sub}</span></div>
      <div class="g-r">${runs(b).map((r) => `<div class="g-s ${cls[r.ch]}" style="grid-column:span ${r.n}">${r.ch}</div>`).join('')}</div></div>`;
    const has = (b, c) => MAP[b].weeks.filter((w) => w.ch === c).length;
    const wk = (c) => (has(27, c) ? `${bn(has(27, c))} সপ্তাহ` : '১ সপ্তাহে একসাথে');
    el.innerHTML = `<div class="g-m">${[1, 2, 3, 4, 5, 6].map((m) => `<span>মাস ${bn(m)}</span>`).join('')}</div>
      ${row(28, 'HSC ২০২৮ ব্যাচ', '৬ মাস · সপ্তাহে ২ দিন · ৪৮টি ক্লাস')}
      ${row(27, 'HSC ২০২৭ ব্যাচ', '৩ মাস · সপ্তাহে ২ দিন · ২৪টি ক্লাস')}
      <div class="g-k">${Object.entries(CH).map(([c, n]) => `<div><i class="${cls[c]}">${c}</i><span><b>${n}</b><small>২০২৮: ${bn(has(28, c))} সপ্তাহ · ২০২৭: ${wk(c)}</small></span></div>`).join('')}</div>`;
  };

  /* ---------- week-by-week plan, one month per step ---------- */
  W.plan = (el) => {
    const { cols, weeks } = MAP[el.dataset.batch];
    const n = weeks.length / 4;
    const chOf = (m) => [...new Set(weeks.slice(m * 4, m * 4 + 4).map((w) => w.ch))];
    const label = (c) => (c === 'R' ? 'রিভিশন' : c);
    el.innerHTML = `<div class="pl"><div class="pl-tabs">${Array.from({ length: n }, (_, m) => {
      const cs = chOf(m), num = cs.filter((c) => c !== 'R').map(label);
      return `<button data-m="${m}"><b>মাস ${bn(m + 1)}</b><small>${[num.length ? 'অধ্যায় ' + num.join(', ') : '', cs.includes('R') ? 'রিভিশন' : ''].filter(Boolean).join(' · ')}</small></button>`;
    }).join('')}</div>
      <div class="pl-t"><div class="pl-h"><span>সপ্তাহ</span><span>${cols[0]}</span><span>${cols[1]}</span></div><div class="pl-b"></div></div></div>
      <div class="stepbar"><button class="btn sm nx">পরের মাস ▸</button></div>`;
    const go = steps(el, n, (m) => {
      $$('.pl-tabs button', el).forEach((b, k) => b.classList.toggle('on', k === m));
      $('.pl-b', el).innerHTML = weeks.slice(m * 4, m * 4 + 4).map((w, k) => `<div class="pl-r" style="--k:${k}">
        <div class="pl-w"><b>${bn(m * 4 + k + 1)}</b><i class="${cls[w.ch]}">${w.ch === 'R' ? 'রিভিশন' : 'অধ্যায় ' + w.ch}</i></div>
        <div class="pl-c">${w.a}</div><div class="pl-c">${w.b}${w.test ? '<em>অধ্যায় টেস্ট</em>' : ''}</div></div>`).join('');
    });
    $$('.pl-tabs button', el).forEach((b) => (b.onclick = () => { b.blur(); go(+b.dataset.m); }));
  };

  /* ---------- the four parts of a creative question ---------- */
  W.cq = (el) => {
    const P = [
      ['ক', 'জ্ঞানমূলক', 1, 'সংজ্ঞা বা তথ্য', '১–২ লাইন, বইয়ের ভাষায়', 'বিট কী?', 'বাইনারি সংখ্যা পদ্ধতির অঙ্ক 0 ও 1-কে বিট বলে। এটি তথ্যের ক্ষুদ্রতম একক।'],
      ['খ', 'অনুধাবনমূলক', 2, 'কেন বা কীভাবে, তার ব্যাখ্যা', '৪–৬ লাইন, সাথে একটি উদাহরণ', '1 + 1 = 10 ব্যাখ্যা করো।', 'বাইনারিতে অঙ্ক শুধু 0 ও 1। তাই 1 + 1 = 2-কে লিখতে হয় (10)<sub>2</sub>: যোগফলে 0, হাতে 1। দশমিকে 9 + 1 = 10 হওয়ার মতোই।'],
      ['গ', 'প্রয়োগমূলক', 3, 'উদ্দীপকের তথ্য দিয়ে সমাধান', 'সব ধাপ দেখিয়ে, শেষে উত্তর বক্স করে', '(25.625)<sub>10</sub> কে বাইনারিতে রূপান্তর করো।', 'পূর্ণাংশে বারবার 2 দিয়ে ভাগ, ভগ্নাংশে বারবার 2 দিয়ে গুণ। দুই অংশের সব ধাপ লিখে উত্তর: (11001.101)<sub>2</sub>'],
      ['ঘ', 'উচ্চতর দক্ষতা', 4, 'বিশ্লেষণ, তুলনা ও যুক্তি', 'সমাধান, বিশ্লেষণ, তারপর সিদ্ধান্ত', '2-এর পরিপূরক দিয়ে উক্তিটির যথার্থতা যাচাই করো।', '৮ বিটে সংখ্যা লিখে 2-এর পরিপূরক, যোগ, ক্যারি বাদ, দশমিকে মিলানো। শেষে স্পষ্ট লেখো: “সুতরাং উক্তিটি যথার্থ।”'],
    ];
    el.innerHTML = `<div class="cqx"><div class="cq-l">${P.map((p, k) => `<button data-k="${k}"><i>${p[0]}</i><b>${p[1]}</b><span class="num">${p[2]}</span></button>`).join('')}</div><div class="cq-p"></div></div>
      <div class="stepbar"><button class="btn sm nx">পরের অংশ ▸</button></div>`;
    const go = steps(el, 4, (k) => {
      const p = P[k];
      $$('.cq-l button', el).forEach((b, j) => b.classList.toggle('on', j === k));
      $('.cq-p', el).innerHTML = `<div class="cq-f"><div><small>কী চায়</small><b>${p[3]}</b></div><div><small>কতটুকু লিখবে</small><b>${p[4]}</b></div></div>
        <div class="cq-s"><small>নমুনা প্রশ্ন</small><p class="q">${p[5]}</p><small>যেভাবে লিখলে পূর্ণ নম্বর</small><p>${p[6]}</p></div>`;
    });
    $$('.cq-l button', el).forEach((b) => (b.onclick = () => { b.blur(); go(+b.dataset.k); }));
  };

  /* ---------- quick quiz: → shows the answer, → again goes to the next question ---------- */
  W.quiz = (el) => {
    const Q = [
      ['কম্পিউটার ভেতরে কোন সংখ্যা পদ্ধতিতে কাজ করে?', ['দশমিক', 'বাইনারি', 'রোমান', 'অক্টাল'], 1, 'সার্কিটের অন আর অফ, এই দুই অবস্থাই 1 আর 0।'],
      ['১ বাইট = কত বিট?', ['২', '৪', '৮', '১০'], 2, 'ইংরেজি একটি অক্ষর রাখতে সাধারণত ১ বাইট লাগে।'],
      ['দশমিক 5-এর বাইনারি রূপ কোনটি?', ['101', '110', '111', '100'], 0, '5 = 4 + 1, তাই 101। একটু পরেই কার্ড দিয়ে বানাব।'],
      ['ওয়েবপেজ তৈরির মূল ভাষা কোনটি?', ['C', 'HTML', 'SQL', 'BCD'], 1, 'অধ্যায় ৪-এ নিজের একটি পেজ লিখবে।'],
      ['সমস্যা সমাধানের ধাপগুলো ক্রমানুসারে লেখাকে কী বলে?', ['অ্যালগরিদম', 'ট্যাগ', 'টপোলজি', 'প্রোটোকল'], 0, 'প্রোগ্রাম লেখার আগে এটাই প্রথম কাজ।'],
      ['বাংলা লেখা কম্পিউটারে সংরক্ষণের কোড কোনটি?', ['ASCII', 'BCD', 'ইউনিকোড', 'EBCDIC'], 2, 'ইউনিকোডে পৃথিবীর প্রায় সব ভাষার অক্ষর আছে।'],
    ];
    el.innerHTML = `<div class="qz"><div class="qz-d">${Q.map((_, k) => `<i>${bn(k + 1)}</i>`).join('')}</div><p class="qz-q"></p><div class="qz-o"></div><p class="qz-n"></p></div>
      <div class="stepbar"><button class="btn nx"></button></div>`;
    let go, pick = -1;
    go = steps(el, Q.length * 2, (i) => {
      const k = i >> 1, open = i % 2 === 1, [q, o, a, note] = Q[k];
      if (!open) pick = -1;
      $$('.qz-d i', el).forEach((d, j) => (d.className = j < k || (j === k && open) ? 'done' : j === k ? 'now' : ''));
      $('.qz-q', el).textContent = q;
      $('.qz-o', el).innerHTML = o.map((t, j) => `<button data-j="${j}" class="${open ? (j === a ? 'ok' : j === pick ? 'no' : 'dim') : ''}" ${open ? 'disabled' : ''}><i>${'কখগঘ'[j]}</i>${t}${open && j === a ? '<em>✔</em>' : open && j === pick ? '<em>✘</em>' : ''}</button>`).join('');
      $('.qz-n', el).textContent = open ? note : '';
      $('.nx', el).textContent = open ? 'পরের প্রশ্ন ▸' : 'উত্তর দেখাও';
      $$('.qz-o button', el).forEach((b) => (b.onclick = () => { pick = +b.dataset.j; go(i + 1); }));
    });
  };

  /* ---------- binary cards ---------- */
  W.cards = (el) => {
    const V = [16, 8, 4, 2, 1], on = V.map(() => false);
    const T = [6, 9, 13, 21, 31]; let target = 6;
    el.innerHTML = `<div class="bc">${V.map((v, k) => `<button data-k="${k}" aria-label="${v}"><span class="bc-i"><span class="bc-f"><span class="dots d${v}">${'<i></i>'.repeat(v)}</span><b>${v}</b></span><span class="bc-k">0</span></span></button>`).join('')}</div>
      <div class="bc-b"><div class="bits2"></div><div class="bc-s"></div></div>
      <div class="bc-t"><span>এই সংখ্যাটি বানাও:</span>${T.map((t) => `<button class="chip" data-t="${t}">${t}</button>`).join('')}<button class="btn ghost sm rs">সব উল্টাও</button><span class="bc-m"></span></div>`;
    const up = () => {
      const sum = V.reduce((a, v, k) => a + (on[k] ? v : 0), 0);
      $$('.bc button', el).forEach((b, k) => b.classList.toggle('up', on[k]));
      $('.bits2', el).innerHTML = on.map((x) => `<i class="${x ? 'one' : ''}">${x ? 1 : 0}</i>`).join('');
      const parts = V.filter((v, k) => on[k]);
      $('.bc-s', el).innerHTML = parts.length > 1 ? `${parts.join(' + ')} = <b>${sum}</b>` : `= <b>${sum}</b>`;
      $$('.bc-t [data-t]', el).forEach((c) => c.classList.toggle('navy', +c.dataset.t === target));
      const ok = sum === target;
      $('.bc-m', el).className = 'bc-m' + (ok ? ' ok' : '');
      $('.bc-m', el).textContent = ok ? `ঠিক! ${target} মিলে গেছে` : '';
    };
    $$('.bc button', el).forEach((b, k) => (b.onclick = () => { b.blur(); on[k] = !on[k]; up(); }));
    $$('.bc-t [data-t]', el).forEach((c) => (c.onclick = () => { c.blur(); target = +c.dataset.t; on.fill(false); up(); }));
    $('.rs', el).onclick = (e) => { e.currentTarget.blur(); on.fill(false); up(); };
    up();
  };

  /* ---------- a name in ASCII ---------- */
  W.name = (el) => {
    el.innerHTML = `<div class="nm"><div class="nm-l"><label for="nmi">ইংরেজিতে নাম লেখো (সর্বোচ্চ ৮ অক্ষর)</label><input id="nmi" class="inp num" maxlength="8" value="BINARY" autocomplete="off" spellcheck="false">
      <p>A = 65, B = 66, এভাবে Z = 90। প্রতিটি কোড ৮টি বিটে রাখা হয়, মানে এক অক্ষরে ১ বাইট।</p><p class="nm-c"></p></div><div class="nm-r"></div></div>`;
    const inp = $('input', el);
    const up = () => {
      const s = inp.value.toUpperCase().replace(/[^A-Z]/g, '');
      if (inp.value !== s) inp.value = s;
      $('.nm-r', el).innerHTML = [...s].map((c) => { const n = c.charCodeAt(0); return `<div><b>${c}</b><span class="num">${n}</span><span class="bits2">${[...n.toString(2).padStart(8, '0')].map((x) => `<i class="${x === '1' ? 'one' : ''}">${x}</i>`).join('')}</span></div>`; }).join('') || '<p class="small">A থেকে Z পর্যন্ত অক্ষর লেখো।</p>';
      $('.nm-c', el).innerHTML = s ? `তোমার নামে <b>${bn(s.length)} বাইট</b> = <b>${bn(s.length * 8)} বিট</b>` : '';
    };
    inp.oninput = up; up();
  };

  $$('[data-w]').forEach((el) => W[el.dataset.w](el));
})();
