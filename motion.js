// Sunny Side motion: egg intro (once per session), reveals, pinned "weekend plate",
// lightbox, desktop cursor + magnetic buttons. Scroll work writes only transform/opacity in one rAF.
(() => {
  const R = document.documentElement;
  R.classList.add('js');
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
  const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2); // lands with a small overshoot

  /* ---------- lightbox (works with or without motion) ---------- */
  const lb = $('#lightbox'), lbImg = $('#lb-img');
  $$('.zoomable').forEach(b => b.addEventListener('click', () => {
    lbImg.src = b.dataset.full; lbImg.alt = b.getAttribute('aria-label').replace('Enlarge photo: ', '');
    lb.showModal();
  }));
  $('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); });

  const heroIn = () => $$('.hero .lines, .hero .reveal').forEach(e => e.classList.add('in'));
  const reveals = $$('.lines, .reveal');
  if (RM || !('IntersectionObserver' in window)) { reveals.forEach(e => e.classList.add('in')); R.classList.remove('pre'); return; }

  /* ---------- intro: only the first visit in this tab session ---------- */
  if (!R.classList.contains('seen')) {
    try { sessionStorage.setItem('ssk-intro', '1'); } catch (e) {}
    setTimeout(() => {
      R.classList.add('go');
      setTimeout(heroIn, 250);
      setTimeout(() => R.classList.remove('pre', 'go'), 800);
    }, 2100);
  } else { R.classList.remove('pre'); heroIn(); }

  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting || e.target.closest('.hero')) return;
    e.target.classList.add('in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  reveals.forEach(e => io.observe(e));

  /* ---------- scroll scenes ---------- */
  const bar = $('.progress i'), nav = $('.nav'), pillImg = $('.pill img');
  const wp = $('.wp'), plate = $('.plate'), spin = $('.plate-spin'), nEl = $('.wp-n');
  const items = $$('.pi').map(el => {
    const [sx, sy, sr] = el.dataset.s.split(',').map(Number);
    return { el, tag: $('.tag', el), x: +el.style.getPropertyValue('--x'), y: +el.style.getPropertyValue('--y'), sx, sy, sr };
  });
  // landing order: ring first, the centre toast last
  const order = [1, 2, 3, 4, 5, 0];
  let M = {}, lastN = -1, done = false, queued = false;

  const measure = () => {
    const y = scrollY, r = wp.getBoundingClientRect();
    M = { vw: innerWidth, vh: innerHeight, max: R.scrollHeight - innerHeight, top: r.top + y, h: wp.offsetHeight, D: plate.offsetWidth };
    frame();
  };

  const frame = () => {
    queued = false;
    const y = scrollY, { vw, vh, D } = M;
    bar.style.transform = `scaleX(${clamp(y / M.max)})`;
    nav.classList.toggle('scrolled', y > 8);
    if (y < vh) pillImg.style.transform = `translate3d(${-y * .04}px,0,0) scale(1.15)`;

    const t = y - M.top, span = M.h - vh;
    if (t > -vh && t < span + vh) {
      const p = clamp(t / span);
      let n = 0;
      order.forEach((idx, k) => {
        const it = items[idx], raw = clamp((p - .04 - k * .085) / .2), e = back(raw);
        if (raw >= 1) n++;
        const x = (it.sx * vw) * (1 - e) + it.x * D * e, yy = (it.sy * vh) * (1 - e) + it.y * D * e;
        it.el.style.transform = `translate3d(${x}px,${yy}px,0) rotate(${it.sr * (1 - ease(raw))}deg) scale(${1.25 - .25 * ease(raw)})`;
      });
      // once everything has landed the plate turns slowly; labels counter-rotate so they stay readable
      const rot = ease(clamp((p - .7) / .3)) * 120;
      spin.style.transform = `rotate(${rot}deg)`;
      items.forEach(it => { it.tag.style.transform = `rotate(${-rot}deg)`; });
      if (n !== lastN) { nEl.textContent = n; lastN = n; }
      if ((p > .72) !== done) { done = p > .72; wp.classList.toggle('done', done); }
    }
  };
  const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => requestAnimationFrame(measure));
  addEventListener('load', measure);
  measure();

  /* ---------- desktop only: cursor + magnetic buttons ---------- */
  if (!FINE) return;
  const cur = $('.cursor'), dot = $('.c-dot'), ring = $('.c-ring');
  let mx = -100, my = -100, rx = -100, ry = -100, running = false;
  const loop = () => {
    rx += (mx - rx) * .2; ry += (my - ry) * .2;
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    if (Math.abs(mx - rx) + Math.abs(my - ry) > .3) requestAnimationFrame(loop); else running = false;
  };
  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
    cur.classList.remove('hide');
    if (!running) { running = true; requestAnimationFrame(loop); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => cur.classList.add('hide'));
  $$('.zoomable').forEach(el => {
    el.addEventListener('pointerenter', () => cur.classList.add('big'));
    el.addEventListener('pointerleave', () => cur.classList.remove('big'));
  });
  $$('.mag').forEach(b => {
    b.addEventListener('pointermove', e => {
      const r = b.getBoundingClientRect();
      b.style.transition = 'background-color .3s, transform .2s';
      b.style.transform = `translate3d(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px,0)`;
    });
    b.addEventListener('pointerleave', () => { b.style.transition = 'background-color .3s, transform .7s cubic-bezier(.34,1.56,.64,1)'; b.style.transform = ''; });
  });
})();
