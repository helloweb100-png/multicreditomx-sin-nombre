/* ==========================================================
   PROVELAV · «El Ciclo Provelav»
   Un solo bucle rAF para todo lo ligado al scroll.
   El contenido es visible por defecto: JS solo lo mejora.
   ========================================================== */

// Número de WhatsApp (10 dígitos, sin lada país). Única fuente de verdad.
const WHATSAPP_NUMBER = "5529380347";

(() => {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const mqPin = matchMedia('(min-width:900px) and (prefers-reduced-motion: no-preference)');
  const mqDesk = matchMedia('(min-width:900px)');

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);

  let vw = innerWidth, vh = innerHeight;
  let lastY = -1, forceUpdate = true, lenis = null;
  const tickers = [];

  /* ---------------- WhatsApp ---------------- */
  const hasWA = /^\d{10}$/.test(WHATSAPP_NUMBER);
  const waURL = msg => hasWA ? `https://wa.me/52${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}` : '#contacto';
  if (!hasWA) root.classList.add('no-wa');
  $$('[data-wa]').forEach(a => {
    a.href = waURL(a.dataset.wa);
    if (hasWA) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
  });

  /* ---------------- Pin (secciones fijadas) ---------------- */
  function applyPin() {
    root.classList.toggle('pin', mqPin.matches);
    measureAll();
  }

  /* ---------------- Cargador ---------------- */
  const loader = $('#loader');
  const loadNum = $('#loadNum');
  const loadPhase = $('#loadPhase');
  const phases = ['PRELAVADO', 'LAVADO', 'ENJUAGUE', 'CENTRIFUGADO', 'LISTO'];
  let isReady = false;

  function setReady() {
    if (isReady) return;
    isReady = true;
    root.classList.add('ready');
    if (loader) loader.classList.add('is-out');
    if (lenis) lenis.start();
    setTimeout(revealVisible, 400);
    setTimeout(() => { const tip = $('#waTip'); if (tip && hasWA) { tip.classList.add('is-on'); setTimeout(() => tip.classList.remove('is-on'), 5000); } }, 4000);
  }

  if (loader) {
    const dur = reduce ? 600 : 1800;
    const t0 = performance.now();
    const step = now => {
      const k = clamp((now - t0) / dur);
      const e = reduce ? k : ease(k);
      const pct = Math.round(e * 100);
      loader.style.setProperty('--load', pct + '%');
      loader.style.setProperty('--n', e.toFixed(3));
      if (loadNum) loadNum.textContent = String(pct).padStart(2, '0');
      if (loadPhase) loadPhase.textContent = phases[Math.min(4, Math.floor(e * 5))];
      if (k < 1) requestAnimationFrame(step); else setTimeout(setReady, 150);
    };
    requestAnimationFrame(step);
  }
  setTimeout(setReady, 2600); // respaldo si rAF se pausa

  /* ---------------- Lenis (scroll suave) ---------------- */
  function initLenis() {
    if (!window.Lenis || !finePointer || reduce) return;
    try {
      lenis = new Lenis({ lerp: .085, smoothWheel: true });
      if (!isReady) lenis.stop();
    } catch (e) { lenis = null; }
  }

  /* ---------------- Anclas ---------------- */
  function closeMenu() {
    if (!menu || !menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    root.classList.remove('menu-open');
    burger.setAttribute('aria-expanded', 'false');
    burger.setAttribute('aria-label', 'Abrir menú');
    menu.setAttribute('aria-hidden', 'true');
    if (lenis) lenis.start();
  }
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const target = document.querySelector(id);
    if (!target) return;
    if (a.hasAttribute('data-wa') && hasWA) return; // abre WhatsApp
    e.preventDefault();
    closeMenu();
    const offset = id === '#inicio' ? 0 : -(mqDesk.matches ? 76 : 64);
    if (lenis) lenis.scrollTo(target, { offset, duration: 1.4 });
    else target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  });

  /* ---------------- Encabezado + menú ---------------- */
  const header = $('#header');
  const burger = $('#burger');
  const menu = $('#menu');
  if (burger && menu) {
    burger.addEventListener('click', () => {
      const open = !menu.classList.contains('is-open');
      menu.classList.toggle('is-open', open);
      root.classList.toggle('menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      burger.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
      menu.setAttribute('aria-hidden', String(!open));
      if (lenis) open ? lenis.stop() : lenis.start();
    });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeMenu(); });
  }

  /* ---------------- Revelado ---------------- */
  const revealEls = $$('[data-reveal],[data-reveal-tile]');
  const stats = $$('.stat');
  let io = null;

  function tween(dur, fn, easing, done) {
    if (window.anime) {
      const o = { k: 0 };
      anime({ targets: o, k: 1, duration: dur, easing: 'easeOutExpo', update: () => fn(o.k), complete: () => done && done() });
    } else {
      const t0 = performance.now();
      const st = now => {
        const k = clamp((now - t0) / dur);
        fn(easing(k));
        if (k < 1) requestAnimationFrame(st); else done && done();
      };
      requestAnimationFrame(st);
    }
  }

  function startStat(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    if (reduce) return;
    const num = $('.stat__num', el);
    const bar = $('.r-bar', el);
    const target = +num.dataset.count;
    const v = parseFloat(getComputedStyle(el).getPropertyValue('--v')) || .5;
    tween(1700, k => {
      num.textContent = Math.round(target * k);
      bar.style.strokeDashoffset = (1 - v * k).toFixed(3);
    }, easeOut, () => { num.textContent = target; bar.style.strokeDashoffset = ''; });
  }

  function reveal(el) {
    el.classList.add('is-in');
    if (el.classList.contains('stat')) startStat(el);
  }

  if ('IntersectionObserver' in window) {
    io = new IntersectionObserver(entries => {
      entries.forEach(en => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
    }, { threshold: .15, rootMargin: '0px 0px -8% 0px' });
    revealEls.forEach(el => io.observe(el));
  } else {
    revealEls.forEach(reveal);
  }

  // Respaldo por geometría: nada se queda oculto aunque el observador falle
  function revealVisible() {
    revealEls.forEach(el => {
      if (el.classList.contains('is-in')) return;
      const r = el.getBoundingClientRect();
      // también lo que ya quedó por encima (scroll rápido): nunca se queda oculto
      if (r.top < innerHeight * .96) reveal(el);
    });
  }
  // Respaldo extra: revisión periódica ligera mientras falte algo por revelar
  const geoTimer = setInterval(() => {
    if (revealEls.every(el => el.classList.contains('is-in'))) { clearInterval(geoTimer); return; }
    revealVisible();
  }, 400);
  let geoQueued = false;
  function queueGeo() {
    if (geoQueued) return;
    geoQueued = true;
    requestAnimationFrame(() => { geoQueued = false; revealVisible(); });
  }
  addEventListener('scroll', queueGeo, { passive: true });
  addEventListener('resize', queueGeo);
  addEventListener('load', () => { setTimeout(revealVisible, 2000); setTimeout(revealVisible, 3500); });
  setTimeout(revealVisible, 2000);

  /* ---------------- Burbujas (canvas) ---------------- */
  function makeBubbles(canvas, opt) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let w = 0, h = 0, bubbles = [], visible = false, mx = -999, my = -999;
    const { count = 28, stroke, fill, repel = false } = opt;

    function init() {
      bubbles = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h, r: 4 + Math.random() * 22,
        vy: .15 + Math.random() * .45, ph: Math.random() * 6.28, ps: .5 + Math.random() * 1.1,
        amp: 6 + Math.random() * 16, ox: 0
      }));
    }
    function size() {
      const r = canvas.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio || 1, 2);
      w = r.width; h = r.height;
      canvas.width = Math.max(1, w * dpr); canvas.height = Math.max(1, h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (!bubbles.length) init();
      if (reduce) draw(0, true);
    }
    function draw(t, still) {
      ctx.clearRect(0, 0, w, h);
      for (const b of bubbles) {
        if (!still) {
          b.y -= b.vy;
          if (b.y < -b.r * 2) { b.y = h + b.r * 2; b.x = Math.random() * w; }
        }
        let x = b.x + (still ? 0 : Math.sin(t / 1000 * b.ps + b.ph) * b.amp);
        if (repel && !still) {
          const dx = x + b.ox - mx, dy = b.y - my, d = Math.hypot(dx, dy);
          if (d < 120 && d > 0) b.ox += dx / d * (120 - d) / 120 * 3;
          b.ox *= .95;
        }
        x += b.ox;
        ctx.beginPath(); ctx.arc(x, b.y, b.r, 0, 6.2832);
        ctx.fillStyle = fill; ctx.fill();
        ctx.lineWidth = 1; ctx.strokeStyle = stroke; ctx.stroke();
        ctx.beginPath(); ctx.arc(x - b.r * .35, b.y - b.r * .35, Math.max(1.2, b.r * .2), 0, 6.2832);
        ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.fill();
      }
    }
    size();
    addEventListener('resize', () => { clearTimeout(size._t); size._t = setTimeout(size, 200); });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(en => { visible = en[0].isIntersecting; }, { rootMargin: '100px' }).observe(canvas);
    } else visible = true;
    if (repel) {
      addEventListener('pointermove', e => {
        const r = canvas.getBoundingClientRect();
        mx = e.clientX - r.left; my = e.clientY - r.top;
      }, { passive: true });
    }
    if (!reduce) tickers.push(t => { if (visible) draw(t, false); });
  }

  makeBubbles($('#cvHero'), { count: 28, stroke: 'rgba(10,165,233,.65)', fill: 'rgba(125,211,247,.10)', repel: true });
  makeBubbles($('#cvMf'), { count: 22, stroke: 'rgba(125,211,247,.5)', fill: 'rgba(125,211,247,.06)' });
  makeBubbles($('#cvCt'), { count: 22, stroke: 'rgba(125,211,247,.5)', fill: 'rgba(125,211,247,.06)' });

  /* ---------------- HERO ---------------- */
  const hero = $('#inicio');
  const heroSticky = $('#heroSticky');
  const eyeWrap = $('#eyeWrap');
  const eyeTilt = $('#eyeTilt');
  const eye = $('#eye');
  const glass = $('#eyeGlass');
  const heroCopy = $('#heroCopy');
  const waterFill = $('#waterFill');
  let eyeCx = 0, eyeCy = 0, glassD = 1, Smax = 8, heroP = 0, heroDirty = false;

  function measureHero() {
    if (!eyeWrap || !heroSticky) return;
    const prevW = eyeWrap.style.transform, prevT = eyeTilt.style.transform;
    eyeWrap.style.transform = 'none'; eyeTilt.style.transform = 'none';
    const sr = heroSticky.getBoundingClientRect();
    const r = eyeWrap.getBoundingClientRect();
    eyeCx = r.left - sr.left + r.width / 2;
    eyeCy = r.top - sr.top + r.height / 2;
    glassD = glass.offsetWidth || 1;
    Smax = Math.hypot(vw, vh) / glassD * 1.05;
    eyeWrap.style.transform = prevW; eyeTilt.style.transform = prevT;
  }

  function updateHero() {
    if (!hero) return;
    if (!root.classList.contains('pin')) {
      if (heroDirty) {
        eyeWrap.style.transform = ''; heroCopy.style.cssText = ''; waterFill.style.transform = ''; eye.style.removeProperty('--fade');
        heroDirty = false;
      }
      heroP = 0;
      return;
    }
    const r = hero.getBoundingClientRect();
    if (r.bottom < -50) return;
    heroDirty = true;
    const total = Math.max(1, r.height - vh);
    const p = clamp(-r.top / total);
    heroP = p;
    const e = ease(clamp(p / .85));
    const s = 1 + (Smax - 1) * e;
    eyeWrap.style.transform = `translate3d(${((vw / 2 - eyeCx) * e).toFixed(1)}px,${((vh / 2 - eyeCy) * e).toFixed(1)}px,0) scale(${s.toFixed(4)})`;
    heroCopy.style.opacity = clamp(1 - p * 2.2).toFixed(3);
    heroCopy.style.transform = `translate3d(0,${(-p * 90).toFixed(1)}px,0)`;
    heroCopy.style.pointerEvents = p > .4 ? 'none' : '';
    eye.style.setProperty('--fade', clamp(1 - (p - .18) / .17).toFixed(3));
    const w = clamp((p - .35) / .57);
    waterFill.style.transform = `translate3d(0,${((1 - ease(w)) * 101).toFixed(2)}%,0)`;
  }

  // Inclinación 3D hacia el puntero (o balanceo automático)
  let tgtX = 0, tgtY = 0, curX = 0, curY = 0;
  if (finePointer && !reduce && hero) {
    hero.addEventListener('pointermove', e => {
      tgtY = (e.clientX / vw - .5) * 2 * 7;
      tgtX = -(e.clientY / vh - .5) * 2 * 7;
    }, { passive: true });
    hero.addEventListener('pointerleave', () => { tgtX = 0; tgtY = 0; });
  }
  tickers.push(t => {
    if (!eyeTilt || reduce || scrollY > vh * 2.6) return;
    if (!finePointer) { tgtY = Math.sin(t / 1800) * 3; tgtX = Math.cos(t / 2300) * 2; }
    curX = lerp(curX, tgtX, .08); curY = lerp(curY, tgtY, .08);
    const damp = root.classList.contains('pin') ? 1 - heroP : 1;
    eyeTilt.style.transform = `rotateX(${(curX * damp).toFixed(2)}deg) rotateY(${(curY * damp).toFixed(2)}deg)`;
  });

  /* ---------------- Manifiesto: palabra por palabra ---------------- */
  const mf = $('#mfText');
  const mfWords = [];
  if (mf && !reduce) {
    const text = mf.textContent.trim().replace(/\s+/g, ' ');
    mf.textContent = '';
    text.split(' ').forEach(wd => {
      const s = document.createElement('span');
      s.className = 'mw';
      s.textContent = wd;
      mf.appendChild(s);
      mfWords.push(s);
    });
  }
  function updateManifest() {
    if (!mfWords.length) return;
    const r = mf.getBoundingClientRect();
    if (r.bottom < -200 || r.top > vh + 200) return;
    const p = clamp((vh * .88 - r.top) / (vh * .88 - vh * .42 + r.height));
    const n = mfWords.length;
    mfWords.forEach((w, i) => {
      const s = (i / n) * .8;
      w.style.opacity = (.18 + .82 * clamp((p - s) / .2)).toFixed(2);
    });
  }

  /* ---------------- Ciclo: perilla + tambor ---------------- */
  const cyList = $('#cycleList');
  const cards = $$('.ccard');
  const knobDial = $('#knobDial');
  const drumWater = $('#drumWater');
  const knobNum = $('#knobNum');
  const phaseNum = $('#cyclePhaseNum');
  const phaseName = $('#cyclePhaseName');
  const meter = $('#cycleMeter');
  const cycleSide = $('#cycleSide');
  let cyIdx = -1;

  const ticksG = $('#knobTicks');
  if (ticksG) {
    const ns = 'http://www.w3.org/2000/svg';
    for (let i = 0; i < 5; i++) {
      const a = (-120 + i * 60) * Math.PI / 180;
      const ln = document.createElementNS(ns, 'line');
      ln.setAttribute('x1', 160 + 126 * Math.sin(a)); ln.setAttribute('y1', 160 - 126 * Math.cos(a));
      ln.setAttribute('x2', 160 + 137 * Math.sin(a)); ln.setAttribute('y2', 160 - 137 * Math.cos(a));
      ln.setAttribute('stroke', '#1E3473'); ln.setAttribute('stroke-width', '3'); ln.setAttribute('stroke-linecap', 'round');
      const tx = document.createElementNS(ns, 'text');
      tx.setAttribute('x', 160 + 150 * Math.sin(a)); tx.setAttribute('y', 160 - 150 * Math.cos(a) + 4);
      tx.setAttribute('text-anchor', 'middle'); tx.setAttribute('font-size', '12');
      tx.setAttribute('font-family', 'JetBrains Mono, monospace'); tx.setAttribute('fill', '#1E3473');
      tx.textContent = '0' + (i + 1);
      ticksG.appendChild(ln); ticksG.appendChild(tx);
    }
  }

  function updateCycle() {
    if (!cyList || !cards.length) return;
    const lr = cyList.getBoundingClientRect();
    if (lr.bottom < -100 || lr.top > vh + 100) return;
    const n = cards.length;
    const mid = vh * .5;
    const centers = cards.map(c => { const r = c.getBoundingClientRect(); return r.top + r.height / 2; });
    let f = 0;
    if (mid >= centers[n - 1]) f = n - 1;
    else if (mid > centers[0]) {
      for (let i = 0; i < n - 1; i++) {
        if (mid >= centers[i] && mid <= centers[i + 1]) { f = i + (mid - centers[i]) / (centers[i + 1] - centers[i]); break; }
      }
    }
    const idx = Math.round(f);
    const lvl = .1 + .9 * (f / (n - 1));
    if (knobDial) knobDial.style.transform = `rotate(${(-120 + f / (n - 1) * 240).toFixed(1)}deg)`;
    if (drumWater) drumWater.style.transform = `translateY(${(240 - (lvl - .1) / .9 * 160 - 160).toFixed(1)}px)`;
    if (meter) meter.style.setProperty('--lvl', lvl.toFixed(3));
    if (idx !== cyIdx) {
      cyIdx = idx;
      cards.forEach((c, i) => c.classList.toggle('is-active', i === idx));
      const num = String(idx + 1).padStart(2, '0');
      if (phaseNum) phaseNum.textContent = num;
      if (knobNum) knobNum.textContent = num;
      if (phaseName) phaseName.textContent = cards[idx].dataset.name || '';
    }
  }

  /* ---------------- Instalación: la foto que se abre ---------------- */
  const expand = $('#instalacion');
  const exSticky = $('#expandSticky');
  const exMedia = $('#expandMedia');
  const exContent = $('#expandContent');
  const exL = $('#exL');
  const exR = $('#exR');
  function updateExpand() {
    if (!expand || !root.classList.contains('pin')) return;
    const r = expand.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    const e = ease(clamp(p / .6));
    exMedia.style.setProperty('--e', e.toFixed(4));
    exMedia.style.setProperty('--z', (1.25 - .25 * e).toFixed(4));
    exL.style.transform = `translate3d(${(-e * 55).toFixed(1)}vw,0,0)`;
    exR.style.transform = `translate3d(${(e * 55).toFixed(1)}vw,0,0)`;
    exSticky.style.setProperty('--wo', clamp(1 - e * 1.3).toFixed(3));
    const t = clamp((p - .6) / .22);
    exSticky.style.setProperty('--t', t.toFixed(3));
    exContent.classList.toggle('on', t > .15);
  }

  /* ---------------- Reconstrucción: scroll horizontal ---------------- */
  const hs = $('#reconstruccion');
  const hsSticky = $('#hsSticky');
  const hsTrack = $('#hsTrack');
  let hsDist = 0;
  function sizeHs() {
    if (!hs) return;
    if (root.classList.contains('pin')) {
      hsDist = Math.max(0, hsTrack.scrollWidth - vw);
      hs.style.height = (hsDist + vh) + 'px';
    } else {
      hs.style.height = '';
      hsTrack.style.transform = '';
      hsDist = 0;
    }
  }
  function updateHs() {
    if (!hs || !root.classList.contains('pin')) return;
    const r = hs.getBoundingClientRect();
    if (r.bottom < -50 || r.top > vh + 50) return;
    const p = clamp(-r.top / Math.max(1, r.height - vh));
    hsTrack.style.transform = `translate3d(${(-p * hsDist).toFixed(1)}px,0,0)`;
    hsSticky.style.setProperty('--hp', p.toFixed(4));
  }

  /* ---------------- Envíos: la ruta ---------------- */
  const route = $('#route');
  const routes = [];
  function setupRoute() {
    routes.length = 0;
    $$('.route__svg', route || document).forEach(svg => {
      const path = $('.route__draw', svg);
      if (!path || !path.getTotalLength) return;
      const L = path.getTotalLength();
      const truck = $('.truck', svg);
      const pts = [0, .25, 1].map(f => path.getPointAtLength(L * f));
      $$('.rnode', svg).forEach((nd, i) => nd.setAttribute('transform', `translate(${pts[i].x.toFixed(1)},${pts[i].y.toFixed(1)})`));
      routes.push({ svg, path, L, truck });
    });
  }
  function updateRoute() {
    if (!route || !routes.length) return;
    const r = route.getBoundingClientRect();
    if (r.bottom < -100 || r.top > vh + 100) return;
    const p = clamp((vh * .8 - r.top) / (r.height + vh * .15));
    route.style.setProperty('--rp', p.toFixed(4));
    routes.forEach(o => {
      const pt = o.path.getPointAtLength(o.L * p);
      if (o.truck) o.truck.setAttribute('transform', `translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})`);
    });
  }

  /* ---------------- Parallax genérico ---------------- */
  const parItems = [
    ...$$('[data-parallax]').map(el => ({ el, host: el, speed: parseFloat(el.dataset.parallax) })),
    ...$$('[data-speed]').map(el => ({ el: el.parentElement, host: el.parentElement, speed: parseFloat(el.dataset.speed) }))
  ];
  function updateParallax() {
    if (reduce) return;
    parItems.forEach(it => {
      const r = it.host.getBoundingClientRect();
      if (r.bottom < -120 || r.top > vh + 120) return;
      const c = r.top + r.height / 2 - vh / 2;
      const lim = r.height * .06;
      it.el.style.setProperty('--py', clamp(c * it.speed, -lim, lim).toFixed(1) + 'px');
    });
  }

  /* ---------------- Botón flotante ---------------- */
  const waFloat = $('#waFloat');
  const progress = $('.progress');

  function updateScroll(y) {
    if (header) header.classList.toggle('is-scrolled', y > 40);
    if (progress) progress.style.setProperty('--page-p', clamp(y / Math.max(1, root.scrollHeight - vh)).toFixed(4));
    if (waFloat) waFloat.classList.toggle('is-on', y > vh * .6);
    updateHero(); updateManifest(); updateCycle(); updateExpand(); updateHs(); updateRoute(); updateParallax();
  }

  /* ---------------- Cursor burbuja ---------------- */
  const cursor = $('.cursor');
  if (cursor && finePointer) {
    let cx = -100, cy = -100, tx = -100, ty = -100, sc = 1, tsc = 1;
    addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; cursor.classList.add('is-on'); }, { passive: true });
    document.addEventListener('pointerover', e => {
      const hot = e.target.closest && e.target.closest('a,button,summary,label,.panel,.strip,[role="button"]');
      tsc = hot ? 2.4 : 1;
      cursor.classList.toggle('is-big', !!hot);
    });
    document.addEventListener('pointerleave', () => cursor.classList.remove('is-on'));
    tickers.push(() => {
      cx = lerp(cx, tx, .2); cy = lerp(cy, ty, .2); sc = lerp(sc, tsc, .15);
      cursor.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0) scale(${sc.toFixed(3)})`;
    });
  }

  /* ---------------- Marcas: paneles acordeón ---------------- */
  const panels = $$('.panel');
  const openPanel = p => panels.forEach(x => x.classList.toggle('is-open', x === p));
  panels.forEach(p => {
    p.addEventListener('mouseenter', () => { if (mqDesk.matches && finePointer) openPanel(p); });
    p.addEventListener('focusin', () => { if (mqDesk.matches) openPanel(p); });
    p.addEventListener('click', () => { if (mqDesk.matches) openPanel(p); });
  });

  /* ---------------- Industrias: franjas acordeón ---------------- */
  const stripsWrap = $('#strips');
  if (stripsWrap) {
    stripsWrap.classList.add('is-armed');
    const strips = $$('.strip', stripsWrap);
    const openStrip = s => strips.forEach(x => {
      const on = x === s;
      x.classList.toggle('is-open', on);
      $('.strip__head', x).setAttribute('aria-expanded', String(on));
    });
    strips.forEach(s => {
      $('.strip__head', s).addEventListener('click', () => openStrip(s));
      s.addEventListener('mouseenter', () => { if (mqDesk.matches && finePointer) openStrip(s); });
      $('.strip__head', s).addEventListener('focus', () => { if (mqDesk.matches) openStrip(s); });
    });
  }

  /* ---------------- FAQ con alto animado ---------------- */
  $$('.qa').forEach(d => {
    d.classList.add('is-armed');
    if (d.open) d.classList.add('is-open');
    const sum = $('summary', d);
    sum.addEventListener('click', e => {
      e.preventDefault();
      if (d.classList.contains('is-open')) {
        d.classList.remove('is-open');
        setTimeout(() => { if (!d.classList.contains('is-open')) d.removeAttribute('open'); }, 520);
      } else {
        d.setAttribute('open', '');
        requestAnimationFrame(() => requestAnimationFrame(() => d.classList.add('is-open')));
      }
    });
  });

  /* ---------------- Tilt 3D (Por qué) ---------------- */
  if (finePointer && !reduce) {
    $$('.tiltwrap').forEach(wrap => {
      const card = $('.tilt', wrap);
      wrap.addEventListener('pointermove', e => {
        const r = wrap.getBoundingClientRect();
        const nx = clamp((e.clientX - r.left) / r.width), ny = clamp((e.clientY - r.top) / r.height);
        card.style.setProperty('--ry', ((nx - .5) * 14).toFixed(2) + 'deg');
        card.style.setProperty('--rx', (-(ny - .5) * 14).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (nx * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (ny * 100).toFixed(1) + '%');
        card.style.setProperty('--g', '1');
      });
      wrap.addEventListener('pointerleave', () => {
        ['--rx', '--ry'].forEach(k => card.style.setProperty(k, '0deg'));
        card.style.setProperty('--g', '.5');
      });
    });
  }

  /* ---------------- Lightbox ---------------- */
  const lb = $('#lightbox');
  const lbImg = $('#lbImg');
  const lbCap = $('#lbCap');
  const tileBtns = $$('.tile__open');
  const lbItems = tileBtns.map(b => { const im = $('img', b); return { src: im.getAttribute('src'), alt: im.alt }; });
  let lbIdx = 0;
  function showLb(i) {
    lbIdx = (i + lbItems.length) % lbItems.length;
    lbImg.src = lbItems[lbIdx].src;
    lbImg.alt = lbItems[lbIdx].alt;
    lbCap.textContent = lbItems[lbIdx].alt;
  }
  function openLb(i) {
    if (!lb) return;
    showLb(i);
    if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
    if (lenis) lenis.stop();
  }
  function closeLb() {
    if (!lb) return;
    if (typeof lb.close === 'function') lb.close(); else lb.removeAttribute('open');
    if (lenis) lenis.start();
  }
  if (lb) {
    tileBtns.forEach((b, i) => b.addEventListener('click', () => openLb(i)));
    $('#lbClose').addEventListener('click', closeLb);
    $('#lbPrev').addEventListener('click', () => showLb(lbIdx - 1));
    $('#lbNext').addEventListener('click', () => showLb(lbIdx + 1));
    lb.addEventListener('click', e => { if (e.target === lb) closeLb(); });
    lb.addEventListener('close', () => { if (lenis) lenis.start(); });
    document.addEventListener('keydown', e => {
      if (!lb.open) return;
      if (e.key === 'ArrowLeft') showLb(lbIdx - 1);
      if (e.key === 'ArrowRight') showLb(lbIdx + 1);
    });
  }

  /* ---------------- Formulario → WhatsApp ---------------- */
  const form = $('#contactForm');
  if (form) {
    form.addEventListener('submit', e => {
      e.preventDefault();
      const nameField = $('#f-nombre');
      const err = $('#err-nombre');
      const nombre = nameField.value.trim();
      const wrap = nameField.closest('.field');
      if (!nombre) {
        wrap.classList.add('has-err');
        err.textContent = 'Por favor dinos tu nombre para atenderte mejor.';
        nameField.focus();
        return;
      }
      wrap.classList.remove('has-err');
      err.textContent = '';
      const tipo = $('#f-tipo').value;
      const ciudad = $('#f-ciudad').value.trim();
      const msg = $('#f-msg').value.trim();
      const needs = $$('input[name="need"]:checked', form).map(i => i.value);
      let text = `Hola Provelav, soy ${nombre}.`;
      if (tipo) text += ` Mi negocio es ${tipo}${ciudad ? ' en ' + ciudad : ''}.`;
      else if (ciudad) text += ` Estoy en ${ciudad}.`;
      if (needs.length) text += ` Necesito: ${needs.join(', ')}.`;
      if (msg) text += ` ${msg}`;
      if (!hasWA) return;
      const w = window.open(waURL(text), '_blank', 'noopener');
      if (!w) location.href = waURL(text);
    });
    $('#f-nombre').addEventListener('input', () => {
      $('#f-nombre').closest('.field').classList.remove('has-err');
      $('#err-nombre').textContent = '';
    });
  }

  /* ---------------- Medición y bucle principal ---------------- */
  function measureAll() {
    vw = innerWidth; vh = innerHeight;
    sizeHs();
    measureHero();
    forceUpdate = true;
  }
  let resizeT;
  addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => { measureAll(); setupRoute(); }, 120);
  });
  addEventListener('load', () => { measureAll(); setupRoute(); });
  if (mqPin.addEventListener) mqPin.addEventListener('change', applyPin);

  applyPin();
  setupRoute();
  initLenis();

  function frame(t) {
    if (lenis) lenis.raf(t);
    const y = window.scrollY || window.pageYOffset || 0;
    if (y !== lastY || forceUpdate) {
      lastY = y; forceUpdate = false;
      updateScroll(y);
    }
    for (let i = 0; i < tickers.length; i++) tickers[i](t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
