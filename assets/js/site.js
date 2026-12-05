/* Sanjeev Manivannan — portfolio interactions. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------------------------------------------------------------- toast */
  const toastEl = $('#toast');
  let toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1800);
  }
  async function copy(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg); }
    catch { toast('Copy failed, select the text instead'); }
  }

  /* ---------------------------------------------------------------- theme */
  function setTheme(t) {
    root.dataset.theme = t;
    localStorage.setItem('theme', t);
    $('meta[name="theme-color"]').setAttribute('content', t === 'light' ? '#f7f7f5' : '#0a0c11');
    window.dispatchEvent(new Event('themechange'));
  }
  const toggleTheme = () => setTheme(root.dataset.theme === 'light' ? 'dark' : 'light');
  $('#theme').addEventListener('click', toggleTheme);

  /* --------------------------------------------------------------- header */
  const top = $('#top');
  const onScroll = () => top.classList.toggle('scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const nav = $('#nav'), menu = $('#menu');
  menu.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    menu.setAttribute('aria-expanded', open);
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) { nav.classList.remove('open'); menu.setAttribute('aria-expanded', 'false'); }
  });

  // Scroll spy
  const navLinks = $$('#nav a');
  const spy = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      navLinks.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + en.target.id));
    });
  }, { rootMargin: '-40% 0px -55% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) spy.observe(s); });

  /* --------------------------------------------------------------- reveal */
  const revealer = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); revealer.unobserve(en.target); } });
  }, { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal').forEach(el => revealer.observe(el));

  // Count-up stats
  const counter = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      counter.unobserve(en.target);
      const el = en.target, end = +el.dataset.count;
      if (reduced) return;
      const t0 = performance.now(), dur = 900;
      const step = now => {
        const k = Math.min(1, (now - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  }, { threshold: .6 });
  $$('[data-count]').forEach(el => counter.observe(el));

  /* ----------------------------------------------------------------- tilt */
  if (finePointer && !reduced) {
    $$('.tilt').forEach(el => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        const max = r.width > 600 ? 1.6 : 4;
        el.style.setProperty('--ry', ((px - .5) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--rx', ((.5 - py) * max * 2).toFixed(2) + 'deg');
        el.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (py * 100).toFixed(1) + '%');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* --------------------------------------------------------- skills chips */
  function splitTop(text) {
    const out = []; let depth = 0, cur = '';
    for (const ch of text) {
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; } else cur += ch;
    }
    if (cur.trim()) out.push(cur.trim());
    return out;
  }
  $$('.skill dd').forEach(dd => {
    const items = splitTop(dd.textContent);
    dd.textContent = '';
    items.forEach(t => { const s = document.createElement('span'); s.textContent = t; dd.append(s); });
  });

  /* -------------------------------------------------------------- filters */
  function makeFilter(groupSel, itemSel, extraButtons = []) {
    const buttons = [...$$(groupSel + ' [data-filter]'), ...extraButtons];
    const items = $$(itemSel);
    function apply(f) {
      buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.filter === f));
      items.forEach(it => { it.hidden = f !== 'all' && !it.dataset.tags.split(' ').includes(f); });
    }
    buttons.forEach(b => b.addEventListener('click', () => {
      const f = b.dataset.filter;
      const pressed = b.getAttribute('aria-pressed') === 'true';
      apply(pressed && f !== 'all' ? 'all' : f);
    }));
    return apply;
  }
  const filterPubs = makeFilter('#pub-filters', '#pubs .pub', $$('.thread'));
  makeFilter('#proj-filters', '#project-grid .proj');
  $$('[data-n]').forEach(n => { n.textContent = $$('#pubs .pub').filter(p => p.dataset.tags.split(' ').includes(n.dataset.n)).length; });

  /* --------------------------------------------------------------- BibTeX */
  $$('.bib-btn').forEach(b => b.addEventListener('click', () => {
    const bib = b.closest('.body').querySelector('.bib');
    const open = bib.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    if (open) copy(bib.textContent.trim(), 'BibTeX copied to clipboard');
  }));

  /* ------------------------------------------------------------- lightbox */
  const box = $('#lightbox'), big = $('img', box), cap = $('.cap', box);
  $$('[data-zoom]').forEach(b => b.addEventListener('click', () => {
    const i = $('img', b);
    big.src = b.dataset.src || i.currentSrc || i.src; big.alt = i.alt; cap.textContent = i.alt;
    box.showModal();
  }));
  box.addEventListener('click', e => { if (e.target !== big) box.close(); });

  /* ----------------------------------------------------------- copy email */
  $('#copy-email').addEventListener('click', e => copy(e.currentTarget.dataset.email, 'Email address copied'));

  /* ------------------------------------------------------- MP-MNCA player */
  (() => {
    const player = $('#player'); if (!player) return;
    const frames = $$('.frames img', player), track = $('.track', player), play = $('.play', player);
    const DUR = 1600;
    let cur = 0, timer = null;
    const btns = frames.map((f, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.innerHTML = '<span></span><i class="bar"></i>';
      b.firstChild.textContent = 'Ep ' + f.dataset.e;
      b.setAttribute('aria-label', 'Epoch ' + f.dataset.e);
      b.style.setProperty('--dur', DUR + 'ms');
      b.addEventListener('click', () => { stop(); show(i); });
      track.append(b); return b;
    });
    function show(i) {
      cur = i;
      frames.forEach((f, j) => f.classList.toggle('on', j === i));
      btns.forEach((b, j) => { b.setAttribute('aria-pressed', j === i); b.classList.remove('run'); });
      if (timer) { void btns[i].offsetWidth; btns[i].classList.add('run'); }
    }
    function setIcon(paused) {
      play.innerHTML = `<svg aria-hidden="true"><use href="#i-${paused ? 'play' : 'pause'}"/></svg>`;
      play.setAttribute('aria-label', paused ? 'Play' : 'Pause');
    }
    function stop() { clearInterval(timer); timer = null; setIcon(true); btns.forEach(b => b.classList.remove('run')); }
    function start() { timer = setInterval(() => show((cur + 1) % frames.length), DUR); setIcon(false); show(cur); }
    play.addEventListener('click', () => timer ? stop() : start());
    setIcon(true); show(0);
    if (!reduced) {
      let userStopped = false;
      play.addEventListener('click', () => { userStopped = !timer; });
      btns.forEach(b => b.addEventListener('click', () => { userStopped = true; }));
      new IntersectionObserver(([en]) => {
        if (en.isIntersecting && !timer && !userStopped) start();
        else if (!en.isIntersecting && timer) { clearInterval(timer); timer = null; setIcon(true); }
      }, { threshold: .4 }).observe(player);
    }
  })();

  /* -------------------------------------------------- BoardroomAI demo DAG */
  (() => {
    const svg = $('#dag'); if (!svg) return;
    const NS = 'http://www.w3.org/2000/svg';
    const W = 146, H = 52;
    const cols = [80, 295, 510, 725, 918];
    const nodes = [
      { id: 'mkt', n: 'Market size', r: 'strategy agent', c: 0, y: 95 },
      { id: 'bud', n: 'Budget', r: 'finance agent', c: 0, y: 215 },
      { id: 'reg', n: 'Regulation', r: 'legal agent', c: 0, y: 335 },
      { id: 'prc', n: 'Pricing', r: 'pricing agent', c: 1, y: 55, p: ['mkt'] },
      { id: 'hir', n: 'Hiring plan', r: 'people agent', c: 1, y: 160, p: ['bud'] },
      { id: 'ven', n: 'Vendor choice', r: 'ops agent', c: 1, y: 265, p: ['bud'] },
      { id: 'cmp', n: 'Compliance', r: 'legal agent', c: 1, y: 370, p: ['reg'] },
      { id: 'mar', n: 'Marketing', r: 'growth agent', c: 2, y: 80, p: ['prc', 'bud'] },
      { id: 'rdm', n: 'Roadmap', r: 'product agent', c: 2, y: 212, p: ['hir', 'ven'] },
      { id: 'rsk', n: 'Risk review', r: 'risk agent', c: 2, y: 345, p: ['cmp', 'ven'] },
      { id: 'fct', n: 'Forecast', r: 'finance agent', c: 3, y: 130, p: ['prc', 'mar'] },
      { id: 'lch', n: 'Launch date', r: 'PM agent', c: 3, y: 290, p: ['rdm', 'rsk'] },
      { id: 'brd', n: 'Board approval', r: 'chair agent', c: 4, y: 212, p: ['fct', 'lch'] },
    ];
    const byId = Object.fromEntries(nodes.map(n => [n.id, n]));
    nodes.forEach(n => { n.x = cols[n.c]; n.kids = []; });
    const edges = [];
    nodes.forEach(n => (n.p || []).forEach(pid => { edges.push({ a: byId[pid], b: n }); byId[pid].kids.push(n); }));

    const gE = document.createElementNS(NS, 'g'), gN = document.createElementNS(NS, 'g');
    svg.append(gE, gN);
    edges.forEach(e => {
      const x1 = e.a.x + W / 2, y1 = e.a.y, x2 = e.b.x - W / 2, y2 = e.b.y, mx = (x1 + x2) / 2;
      const p = document.createElementNS(NS, 'path');
      p.setAttribute('d', `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`);
      p.setAttribute('class', 'edge');
      gE.append(p); e.el = p;
    });
    nodes.forEach(n => {
      const g = document.createElementNS(NS, 'g');
      g.setAttribute('class', 'node'); g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
      g.setAttribute('aria-label', `Edit ${n.n} (${n.r})`);
      g.innerHTML = `<rect x="${n.x - W / 2}" y="${n.y - H / 2}" width="${W}" height="${H}" rx="10"/>` +
        `<text x="${n.x}" y="${n.y - 3}" text-anchor="middle"></text><text class="role" x="${n.x}" y="${n.y + 14}" text-anchor="middle"></text>`;
      const [t1, t2] = g.querySelectorAll('text'); t1.textContent = n.n; t2.textContent = n.r;
      gN.append(g); n.el = g;
      g.addEventListener('click', () => run(n));
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(n); } });
    });

    const demo = $('#demo'), val = $('#dag-val'), bar = $('#dag-bar'), lbl = $('#dag-lbl'), log = $('#dag-log');
    const total = nodes.length;
    let timers = [];
    function reset() {
      timers.forEach(clearTimeout); timers = [];
      nodes.forEach(n => n.el.classList.remove('src', 'hit'));
      edges.forEach(e => e.el.classList.remove('hot', 'flow'));
    }
    function setCount(k) {
      val.firstChild.nodeValue = String(k);
      bar.style.width = (k / total * 100) + '%';
    }
    function esc(s) { return s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
    function run(src) {
      reset();
      demo.classList.add('active');
      // BFS by depth (longest-path layering keeps waves ordered)
      const depth = new Map([[src, 0]]), order = [src];
      for (let i = 0; i < order.length; i++) {
        const u = order[i];
        u.kids.forEach(v => { const d = depth.get(u) + 1; if (!depth.has(v) || depth.get(v) < d) { if (!depth.has(v)) order.push(v); depth.set(v, d); } });
      }
      const maxD = Math.max(...depth.values());
      const step = reduced ? 0 : 520;
      src.el.classList.add('src');
      setCount(1);
      const lines = [`<span class="k">edit</span> · human changes “${esc(src.n)}”`];
      log.innerHTML = lines.join('<br>');
      let count = 1;
      for (let d = 1; d <= maxD; d++) {
        const wave = order.filter(n => depth.get(n) === d);
        timers.push(setTimeout(() => {
          edges.forEach(e => { if (depth.has(e.a) && depth.get(e.a) < d && wave.includes(e.b)) e.el.classList.add('hot', 'flow'); });
          wave.forEach(n => n.el.classList.add('hit'));
          count += wave.length; setCount(count);
          lines.push(`<span class="k">t+${d}</span> · ${wave.map(n => esc(n.r)).join(', ')}`);
          log.innerHTML = lines.slice(-5).join('<br>');
        }, d * step));
      }
      timers.push(setTimeout(() => {
        edges.forEach(e => e.el.classList.remove('flow'));
        const pct = Math.round(order.length / total * 100);
        lines.push(`<span class="k">done</span> · ${total - order.length} agents left untouched`);
        log.innerHTML = lines.slice(-5).join('<br>');
        lbl.textContent = `${pct}% of the graph re-deliberated, versus 100% for a naive rerun`;
      }, (maxD + 1) * step + 200));
    }
    // Auto-demo once, when first scrolled into view
    if (!reduced) {
      const io = new IntersectionObserver(([en]) => {
        if (en.isIntersecting) { io.disconnect(); setTimeout(() => { if (!demo.classList.contains('active')) run(byId.bud); }, 600); }
      }, { threshold: .5 });
      io.observe(demo);
    }
  })();

  /* ------------------------------------------------ Hero manifold (3D) */
  (() => {
    const canvas = $('#manifold'); if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const capEl = $('#stage-cap');
    const modeBtns = $$('.seg [data-mode]');
    const small = innerWidth < 700;
    const N = small ? 900 : 1500;
    const TAU = Math.PI * 2;

    const captions = {
      noise: 'raw observations · the structure is hidden in the noise',
      roll: 'data manifold · a 2D sheet curled up in 3D space',
      flat: 'learned embedding · unrolled, neighbours stay neighbours',
    };

    // Gaussian sampler
    const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); };

    const P = new Array(N);
    for (let i = 0; i < N; i++) {
      const u = Math.random(), h = Math.random() * 2 - 1;
      const t = 1.5 * Math.PI + 3 * Math.PI * u;
      const R = t / (4.5 * Math.PI);
      P[i] = {
        u, d: u * 0.55 + Math.random() * 0.15,
        noise: [gauss() * .55, gauss() * .55, gauss() * .55],
        roll: [R * Math.cos(t) * 1.1, R * Math.sin(t) * 1.1, h * .62],
        flat: [(u - .5) * 2.3, h * .55, 0],
        x: 0, y: 0, z: 0, s: 0,
      };
    }
    // Colors (theme aware)
    let palette;
    function buildPalette() {
      const light = root.dataset.theme === 'light';
      const stops = light ? [[15, 155, 136], [59, 79, 216], [194, 122, 7]] : [[94, 234, 212], [139, 157, 255], [245, 184, 75]];
      palette = P.map(p => {
        const k = p.u * 2, i = Math.min(1, Math.floor(k)), f = k - i;
        const a = stops[i], b = stops[i + 1];
        return `rgb(${a.map((c, j) => Math.round(c + (b[j] - c) * f)).join(',')})`;
      });
    }
    buildPalette();
    addEventListener('themechange', () => { buildPalette(); dirty = true; });

    // State: p = noise(0)→roll(1), f = flat weight
    const targets = { noise: [0, 0], roll: [1, 0], flat: [1, 1] };
    let from = [0, 0], to = [0, 0], g = 1, mode = 'noise';
    const DUR = 2200;
    let tStart = 0;
    function setMode(m, user) {
      if (user) auto = false;
      // capture current blended global state as the new start (approximate via current to/from + g)
      const e = ease(Math.min(1, g));
      from = [from[0] + (to[0] - from[0]) * e, from[1] + (to[1] - from[1]) * e];
      to = targets[m]; mode = m; g = reduced ? 1 : 0; tStart = performance.now();
      if (reduced) from = to.slice();
      modeBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m));
      capEl.textContent = captions[m];
      dirty = true;
    }
    const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    modeBtns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode, true)));

    // View
    let yaw = .55, pitch = .38, vy = 0, vp = 0, dragging = false, lx = 0, ly = 0, auto = !reduced, dirty = true;
    let w = 0, h = 0, dpr = 1;
    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      dirty = true;
    }
    new ResizeObserver(() => { resize(); loop(); }).observe(canvas);
    resize();

    canvas.addEventListener('pointerdown', e => { dragging = true; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
      vy = dx * .006; vp = dy * .004; yaw += vy; pitch = Math.max(-1.2, Math.min(1.2, pitch + vp)); dirty = true;
    });
    const end = () => { dragging = false; };
    canvas.addEventListener('pointerup', end); canvas.addEventListener('pointercancel', end);
    canvas.addEventListener('dblclick', () => setMode(mode === 'flat' ? 'roll' : 'flat', true));

    // Auto story: noise → roll → flat → roll → noise …
    const story = ['roll', 'flat', 'roll', 'noise'];
    let storyI = 0, storyAt = performance.now() + 700;

    let visible = true;
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) loop(); }, { threshold: 0 }).observe(canvas);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });

    const idx = Array.from({ length: N }, (_, i) => i);
    let running = false, last = performance.now();
    function loop() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

    function frame(now) {
      if (!visible || document.hidden) { running = false; return; }
      const dt = Math.min(50, now - last); last = now;

      if (auto && now > storyAt) { setMode(story[storyI % story.length]); storyI++; storyAt = now + (mode === 'noise' ? 2600 : 5200); }
      if (g < 1) { g = Math.min(1, (now - tStart) / DUR); dirty = true; }
      if (!dragging) {
        yaw += (reduced ? 0 : .00018 * dt) + vy;
        vy *= .94; vp *= .94;
        if (Math.abs(vy) > 1e-4 || !reduced) dirty = true;
      }
      if (dirty) draw(now);
      dirty = false;
      if (reduced && g >= 1 && !dragging && Math.abs(vy) < 1e-4) { running = false; return; }
      requestAnimationFrame(frame);
    }

    function draw(now) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const D = 3.3, scale = Math.min(w, h) * .4;
      const cx = w / 2, cyy = h * .45;
      const sway = reduced ? 0 : Math.sin(now / 2400) * .18;
      const fcp = Math.cos(.42), fsp = Math.sin(.42), fcy = Math.cos(sway), fsy = Math.sin(sway);
      const k = g >= 1 ? 1 : g * 1.55;
      for (let i = 0; i < N; i++) {
        const p = P[i];
        const local = ease(Math.max(0, Math.min(1, (k - p.d * .55) / .9)));
        const pp = from[0] + (to[0] - from[0]) * local, ff = from[1] + (to[1] - from[1]) * local;
        // world blend noise→roll, then rotate with the camera
        const wx = p.noise[0] + (p.roll[0] - p.noise[0]) * pp;
        const wy = p.noise[1] + (p.roll[1] - p.noise[1]) * pp;
        const wz = p.noise[2] + (p.roll[2] - p.noise[2]) * pp;
        let x = wx * cy - wz * sy, z = wx * sy + wz * cy, y = wy * cp - z * sp; z = wy * sp + z * cp;
        // flat embedding lives in view space, gently tilted
        const fx0 = p.flat[0], fy0 = p.flat[1];
        let fx = fx0 * fcy, fz = fx0 * fsy;
        const fy = fy0 * fcp - fz * fsp; fz = fy0 * fsp + fz * fcp;
        x += (fx - x) * ff; y += (fy - y) * ff; z += (fz - z) * ff;
        const s = D / (D + z);
        p.x = cx + x * scale * s; p.y = cyy - y * scale * s; p.z = z; p.s = s;
      }
      idx.sort((a, b) => P[b].z - P[a].z);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const base = small ? 1.5 : 1.35;
      for (let j = 0; j < N; j++) {
        const i = idx[j], p = P[i];
        const r = base * p.s * p.s;
        ctx.globalAlpha = Math.max(.18, Math.min(1, .25 + (p.s - .7) * 1.6));
        ctx.fillStyle = palette[i];
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, TAU); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    setMode('noise');
    if (reduced) setMode('roll');
    loop();
  })();

  /* -------------------------------------------------------- command palette */
  (() => {
    const dlg = $('#palette'), input = $('input', dlg), list = $('#pal-list');
    const items = [];
    navLinks.forEach(a => items.push({ label: a.textContent, group: 'Section', icon: '#', run: () => go(a.getAttribute('href')) }));
    items.push({ label: 'Contact', group: 'Section', icon: '#', run: () => go('#contact') });
    items.push({ label: 'BoardroomAI interactive demo', group: 'Demo', icon: '▶', run: () => go('#demo') });
    $$('#pubs .pub').forEach(p => items.push({ label: $('h3', p).textContent, group: 'Paper', icon: 'P', run: () => { filterPubs('all'); go('#' + p.id); } }));
    [
      ['Resume (PDF)', 'SanjeevM_ML_Engineer.pdf'],
      ['GitHub', 'https://github.com/SanjeevM2004'],
      ['Google Scholar', 'https://scholar.google.com/citations?user=QOOM9V4AAAAJ'],
      ['LinkedIn', 'http://www.linkedin.com/in/sanjeevmtechprophecy'],
      ['Kaggle', 'https://www.kaggle.com/sanjeevmbe21b034'],
    ].forEach(([label, href]) => items.push({ label, group: 'Link', icon: '↗', run: () => open(href, '_blank', 'noopener') }));
    items.push({ label: 'Copy email address', group: 'Action', icon: '@', run: () => $('#copy-email').click() });
    items.push({ label: 'Toggle light / dark theme', group: 'Action', icon: '◐', run: toggleTheme });

    let shown = [], sel = 0;
    function go(hash) { const el = $(hash); if (el) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' }); history.replaceState(null, '', hash); }
    function render() {
      const q = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
      shown = items.filter(it => { const s = (it.label + ' ' + it.group).toLowerCase(); return q.every(t => s.includes(t)); });
      sel = Math.min(sel, Math.max(0, shown.length - 1));
      list.innerHTML = '';
      if (!shown.length) { list.innerHTML = '<li class="empty" role="presentation">No matches</li>'; return; }
      shown.forEach((it, i) => {
        const li = document.createElement('li');
        li.setAttribute('role', 'option'); li.id = 'pal-' + i; li.setAttribute('aria-selected', i === sel);
        li.innerHTML = '<span class="ic" aria-hidden="true"></span><span class="lb"></span><span class="grp"></span>';
        li.children[0].textContent = it.icon; li.children[1].textContent = it.label; li.children[2].textContent = it.group;
        li.addEventListener('click', () => choose(i));
        li.addEventListener('mousemove', () => { if (sel !== i) { sel = i; mark(); } });
        list.append(li);
      });
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
    }
    function mark() {
      $$('li[role=option]', list).forEach((li, i) => li.setAttribute('aria-selected', i === sel));
      const cur = $('#pal-' + sel); if (cur) cur.scrollIntoView({ block: 'nearest' });
      input.setAttribute('aria-activedescendant', 'pal-' + sel);
    }
    function choose(i) { const it = shown[i]; if (!it) return; dlg.close(); it.run(); }
    function openPalette() { input.value = ''; sel = 0; render(); dlg.showModal(); input.focus(); }
    input.addEventListener('input', () => { sel = 0; render(); });
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, shown.length); mark(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(1, shown.length); mark(); }
      else if (e.key === 'Enter') { e.preventDefault(); choose(sel); }
    });
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    $('#open-palette').addEventListener('click', openPalette);
    addEventListener('keydown', e => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); dlg.open ? dlg.close() : openPalette(); }
      else if (e.key === '/' && !dlg.open && !/input|textarea/i.test(document.activeElement.tagName)) { e.preventDefault(); openPalette(); }
    });
    if (/Mac|iPhone|iPad/.test(navigator.platform)) $$('.pk-hint, .foot kbd:first-child').forEach(k => { k.textContent = k.textContent.replace('Ctrl', '⌘'); });
  })();
})();
