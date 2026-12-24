// Make your own plate: adds up the choices, says what the kitchen waits for, and tells the 3D table what to put down.
// Prices and minutes are on the inputs.
(() => {
  const $ = id => document.getElementById(id), form = $('form'), PLATING = 3;
  let ticked = [...form.querySelectorAll('[name=side]:checked')]; // oldest first
  const money = v => '$' + (v % 1 ? v.toFixed(2) : v);
  // everything cooks side by side, so the slowest thing sets the time
  const work = parts => {
    const slow = parts.reduce((a, b) => (b.min > a.min ? b : a));
    return { slow, total: parts.reduce((a, b) => a + b.price, 0), minutes: slow.min + PLATING };
  };
  const demo = work([{ price: 9, min: 9 }, { price: 3.5, min: 10 }]);
  console.assert(demo.total === 12.5 && demo.minutes === 13, 'plate adds up');

  const show = (off = '') => {
    const on = [...form.querySelectorAll(':checked')], parts = on.map(e => ({ name: e.value, price: +e.dataset.price, min: +e.dataset.min }));
    const { slow, total, minutes } = work(parts), pick = n => form.querySelector(`[name=${n}]:checked`).dataset.f;
    $('price').textContent = money(total);
    $('why').textContent = `Ready in ${minutes} minutes. The ${slow.name.toLowerCase()} ${/(toes|cakes|eggs|greens)$/i.test(slow.name) ? 'take' : 'takes'} longest.`;
    $('off').textContent = off && `. The ${off} came off`;
    dispatchEvent(new CustomEvent('plate', { detail: window.plate = { base: pick('base'), eggs: pick('eggs'), sides: ticked.map(e => e.dataset.f) } }));
  };
  form.addEventListener('change', ({ target: t }) => {
    let off = '';
    if (t.name === 'side') {
      ticked = ticked.filter(s => s !== t);
      if (t.checked) ticked.push(t);
      if (ticked.length > 2) { const out = ticked.shift(); out.checked = false; off = out.value.toLowerCase(); }
    }
    show(off);
  });
  form.addEventListener('submit', e => e.preventDefault());
  show();

  // today's row stands out in the opening hours
  const row = document.querySelectorAll('#hours tr')[[3, 0, 1, 2, 2, 2, 3][new Date().getDay()]];
  row.className = 'today';
  row.cells[0].append(', today');

})();
// The change: the picture cracks like an egg and the two halves of the shell come apart. On a computer the crack runs from top to bottom, on a phone from side to side.
const PV = {
  d: 1300, w: .38,
  swap({ box, a, b, W, H, P, copy, mv, el, poly }) {
    const n = P ? 9 : 11, L = P ? W : H, M = (P ? H : W) / 2, z = L / n, off = [.3, -.5, .55, -.28, .7, -.62, .35, -.6, .5, -.35, .6, -.4];
    // the crack as [along, across]; the shell shows a little beyond it
    const line = (t, s) => Array.from({ length: n + 1 }, (_, i) => [i * z, M + off[i] * z * .8 + t * (1 + .5 * Math.sin(i * 2.4)) * s]);
    const at = p => P ? p : [p[1], p[0]], far = 3 * (W + H);
    const half = (s, t) => { const l = line(t, s); return poly([[-far, M - s * far], [-far, l[0][1]], ...l, [far, l[n][1]], [far, M - s * far]].map(at)); };
    const T = Math.max(7, L * .013), out = (s, k, r) => ({ transform: P ? `translate(${s * W * .06 * k}px,${s * H * .66 * k}px) rotate(${s * r}deg)` : `translate(${s * W * .64 * k}px,${s * H * .05 * k}px) rotate(${s * r}deg)` });
    for (const s of [-1, 1]) {
      const h = el('fxh', box);
      // shell: outer brown edge, white inside
      el('fxh', h, `background:#c79a62;clip-path:${half(-s, T * 1.35)}`); el('fxh', h, `background:#fff6e6;clip-path:${half(-s, T)}`);
      const c = el('fxh', h, `clip-path:${half(-s, 0)}`); copy(a, c);
      mv(h, [{ ...out(s, 0, 0), offset: 0, easing: 'cubic-bezier(.3,0,.2,1)' }, { ...out(s, .012, .25), offset: .1, easing: 'linear' }, { ...out(s, .012, .25), offset: .2, easing: 'cubic-bezier(.3,0,.2,1)' }, { ...out(s, .05, 1), offset: .32, easing: 'cubic-bezier(.6,0,.3,1)' }, { ...out(s, 1, 9), offset: 1 }]);
    }
    return b;
  }
};
// Photo version: one full-screen photograph per stop. Scrolling, the buttons, a sideways swipe or a tap on the picture bring the next one.
// How it changes is the site's own PV.swap: it puts the moving pieces into box and returns the scene that lies underneath; going back plays the same thing backwards.
(() => {
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)], { min, max, abs, round } = Math;
  const RM = matchMedia('(prefers-reduced-motion:reduce)').matches, show = $('.pv'), wall = $('.pw', show), SC = $$('.ps', wall), SAY = $$('.py>*', show), TB = $$('[data-go]', show);
  const N = SC.length - 1, D = PV.d || 1100, EZ = 'cubic-bezier(.66,0,.2,1)';
  let cur = 0, want = 0, busy = false, hold = null, ht = 0, drift = [];
  const el = (c, p, css = '', html = '') => { const e = document.createElement('div'); e.className = c; e.style.cssText = css; e.innerHTML = html; p?.append(e); return e; };
  const poly = P => `polygon(${P.map(p => `${p[0].toFixed(1)}px ${p[1].toFixed(1)}px`).join(',')})`;

  function prep(a, b, back) {
    const W = wall.clientWidth, H = wall.clientHeight, A = [], box = el('fx');
    box.setAttribute('aria-hidden', 'true');
    // a second copy of a whole scene, in the state it is in now
    const copy = (s, p, x = 0, y = 0) => {
      const c = s.cloneNode(true), t = getComputedStyle($('img', s)).transform;
      c.classList.add('on'); c.style.cssText += `;inset:auto;left:${x}px;top:${y}px;width:${W}px;height:${H}px`;
      $$('img', c).forEach(i => { i.style.transform = t; }); p?.append(c); return c;
    };
    // mv(piece, from, to, start 0..1, end 0..1, easing) or mv(piece, whole list of keyframes)
    const mv = (e, f, to, t0 = 0, t1 = 1, ez = EZ) => {
      let K = f;
      if (!Array.isArray(f)) { K = [{ ...f, offset: 0 }]; if (t0) K.push({ ...f, offset: t0 }); K.at(-1).easing = ez; K.push({ ...to, offset: t1 }); if (t1 < 1) K.push({ ...to, offset: 1 }); }
      A.push(e.animate(K, { duration: D, fill: 'both', direction: back ? 'reverse' : 'normal' })); return e;
    };
    // a window of radius R (css gives its shape) that moves and grows over the picture while scene b stands still behind it; f(0..1) gives x, y from the middle and the scale
    const iris = (R, css, f, t0 = 0, t1 = 1) => {
      const k0 = 2 * R / min(W, H), w = el('fxl', box, `left:${W / 2 - R}px;top:${H / 2 - R}px;width:${2 * R}px;height:${2 * R}px;${css}`), i = el('fxh', w), n = 44, K = [], L = [];
      copy(b, i, W / 2 * -1 + R, H / 2 * -1 + R);
      for (let j = 0; j <= n; j++) {
        const { x = 0, y = 0, s } = f(j / n), g = min(1, s * k0), o = t0 + (t1 - t0) * j / n;
        K.push({ transform: `translate(${x}px,${y}px) scale(${s})`, offset: o }); L.push({ transform: `scale(${min(k0, 1 / s)}) translate(${-x * g}px,${-y * g}px)`, offset: o });
      }
      [K, L].forEach(q => { if (t0) q.unshift({ ...q[0], offset: 0 }); if (t1 < 1) q.push({ ...q.at(-1), offset: 1 }); });
      mv(w, K); mv(i, L); return w;
    };
    // for coverings: scene a is there until the middle, then it is gone
    const till = (t = .5) => mv(copy(a, box), [{ opacity: 1, offset: 0 }, { opacity: 1, offset: t }, { opacity: 0, offset: t }, { opacity: 0, offset: 1 }]);
    const under = PV.swap({ box, a, b, W, H, P: W < H, copy, mv, el, poly, till, iris });
    if (!back && under == b) {
      $$('img', b).forEach(i => mv(i, { transform: 'scale(1.12)' }, { transform: 'none' }, .1, 1, 'cubic-bezier(.2,.6,.2,1)'));
      $$('.pt', b).forEach((e, i) => mv(e, { translate: '0 .4em', opacity: 0 }, { translate: '0 0', opacity: 1 }, min(.6, (PV.w ?? .4) + .08 * i), 1, 'cubic-bezier(.2,.7,.2,1)'));
    }
    return { box, A, under };
  }
  async function swing(a, b, back) {
    const { box, A, under } = prep(a, b, back);
    under.classList.add('on'); wall.append(box); (under == b ? a : b).classList.remove('on');
    await Promise.all(A.map(x => x.finished));
    (back ? a : b).classList.add('on'); (back ? b : a).classList.remove('on'); A.forEach(x => x.cancel()); box.remove();
  }
  const ready = s => Promise.race([Promise.all($$('img', s).map(m => { m.loading = 'eager'; return m.decode().catch(() => { }); })), new Promise(r => setTimeout(r, 900))]);
  const ui = i => {
    show.dataset.i = i;
    const s = SC[i].style;
    document.documentElement.style.setProperty('--hk', s.getPropertyValue('--h') || s.getPropertyValue('--k'));
    SAY.forEach((e, k) => e.classList.toggle('on', k == i));
    TB.forEach(e => e.setAttribute('aria-pressed', e.dataset.go == i));
    dispatchEvent(new CustomEvent('stop', { detail: i }));
  };
  // while a picture stands still the camera moves in a little
  const live = () => { drift.forEach(d => d.cancel()); if (!RM) drift = $$('img', SC[cur]).map(i => i.animate([{ transform: 'none' }, { transform: 'scale(1.05)' }], { duration: 9000, easing: 'cubic-bezier(.35,0,.65,1)', fill: 'forwards' })); };
  async function go(i) {
    want = i; ui(i); if (busy) return; busy = true;
    while (cur != want) {
      const a = cur, b = want;
      await ready(SC[b]);
      if (!RM) await swing(SC[min(a, b)], SC[max(a, b)], b < a);
      cur = b; SC.forEach((s, k) => s.classList.toggle('on', k == b)); live();
    }
    busy = false;
  }
  const span = () => show.offsetHeight - innerHeight, at = () => round(min(1, max(0, (scrollY - show.offsetTop) / span())) * N);
  // a button goes straight to its picture; the scroll position follows without playing the ones in between
  const jump = i => {
    hold = show.offsetTop + span() * i / N; clearTimeout(ht); ht = setTimeout(() => { hold = null; }, 1800);
    scrollTo({ top: hold, behavior: RM ? 'instant' : 'smooth' }); go(i);
  };
  addEventListener('scroll', () => {
    if (hold != null) { if (abs(scrollY - hold) < 3) hold = null; return; }
    const i = at(); if (i != want) go(i);
  }, { passive: true });
  ['wheel', 'touchstart'].forEach(e => addEventListener(e, () => { hold = null; }, { passive: true }));
  TB.forEach(b => b.addEventListener('click', () => jump(+b.dataset.go)));
  let x0 = 0, y0 = 0;
  wall.addEventListener('pointerdown', e => { x0 = e.clientX; y0 = e.clientY; });
  wall.addEventListener('pointerup', e => {
    if (e.button || e.target.closest('a,button,label')) return;
    const x = e.clientX - x0, y = e.clientY - y0, i = abs(x) > 44 && abs(x) > 1.4 * abs(y) ? want - Math.sign(x) : abs(x) + abs(y) < 9 ? want + 1 : want;
    if (i != want && i >= 0 && i <= N) jump(i);
  });
  // the first time such layers are drawn costs a hitch: draw the middle of one change once, almost transparent, right after loading
  addEventListener('load', async () => {
    for (const s of SC) await ready(s);
    if (RM || busy || cur) return;
    const { box, A } = prep(SC[0], SC[1]);
    box.style.opacity = .004;
    A.forEach(x => { if (box.contains(x.effect.target)) { x.pause(); x.currentTime = D * .45; } else x.cancel(); });
    wall.append(box); setTimeout(() => { A.forEach(x => x.cancel()); box.remove(); }, 250);
  });
  ui(0); live(); if (at()) go(at());
})();
