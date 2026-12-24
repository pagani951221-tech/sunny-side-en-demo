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

  // until the 3D has started, scrolling shows the same stops with still pictures
  const box = $('show'), pin = box.querySelector('.pin'), stops = [...box.querySelectorAll('[data-stop]')];
  const early = () => {
    if (!document.documentElement.classList.contains('live') || pin.querySelector('canvas.ready')) return removeEventListener('scroll', early);
    const r = box.getBoundingClientRect(), at = Math.max(0, Math.min(7, Math.round(-r.top / (r.height - innerHeight) * 7.55)));
    stops.forEach((e, i) => e.classList.toggle('on', i === at));
    pin.dataset.wait = ['', 'butter', 'eggs', 'lace', 'bacon', 'toast', 'plate', 'plate'][at];
  };
  addEventListener('scroll', early, { passive: true });
  early();

  // tabbing into a part of the pinned scene that is scrolled past brings the page to it
  if (document.documentElement.classList.contains('live')) form.addEventListener('focusin', () => {
    if (!form.classList.contains('on')) $('plate').scrollIntoView();
  });
})();
