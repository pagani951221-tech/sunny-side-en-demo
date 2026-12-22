// Make your own plate: puts the food on the plate, adds up the ticks and shows what the kitchen is waiting for.
// Prices and minutes are on the inputs.
(() => {
  const $ = id => document.getElementById(id), form = $('plate'), PLATING = 3;
  const sides = [...form.querySelectorAll('[name=side]')];
  let ticked = sides.filter(s => s.checked); // oldest first
  const money = v => '$' + (v % 1 ? v.toFixed(2) : v);

  // everything cooks side by side, so the slowest thing sets the time
  const work = parts => {
    const slow = parts.reduce((a, b) => (b.min > a.min ? b : a));
    return { slow, total: parts.reduce((a, b) => a + b.price, 0), minutes: slow.min + PLATING };
  };
  const demo = work([{ price: 9, min: 9 }, { price: 3.5, min: 10 }]);
  console.assert(demo.total === 12.5 && demo.minutes === 13, 'plate adds up');

  const bar = (name, from, min, scale, cls) => {
    const row = document.createElement('div'), label = document.createElement('span'), i = document.createElement('i');
    row.className = 'bar ' + cls;
    label.textContent = `${name}, ${min} min`;
    i.style.cssText = `width:${min / scale * 100}%;margin-left:${from / scale * 100}%`;
    row.append(label, i);
    return row;
  };

  // where each thing lies: width, x, y in % of the plate, turned by degrees. Sides have two places.
  const round = $('round'), still = matchMedia('(prefers-reduced-motion:reduce)');
  const SPOT = {
    toast: [[56, 33, 39, 0]], pancakes: [[54, 34, 40, 0]], granola: [[56, 35, 40, 0]],
    fried: [[54, 60, 68, 0]], poached: [[33, 65, 66, -30]], scrambled: [[50, 64, 68, -6]],
    bacon: [[33, 76, 31, 12], [34, 30, 76, 70]], avocado: [[40, 75, 30, 10], [36, 30, 75, -8]],
    tomatoes: [[41, 75, 30, 8], [36, 30, 75, -14]], potato: [[44, 74, 30, 0], [42, 29, 77, 0]],
    greens: [[42, 75, 30, 14], [44, 29, 77, 0]], fruit: [[33, 74, 30, 0], [32, 28, 76, 0]]
  };
  const LAYER = { base: 1, side: 2, eggs: 3 };
  const on = new Map(); // input -> { el, place }

  const put = (input, first) => {
    const from = input.parentNode.querySelector('img');
    if (!from) return; // no eggs
    const spots = SPOT[from.getAttribute('src').match(/(\w+)\.webp/)[1]];
    const place = input.name === 'side' && [...on].some(([i, o]) => i.name === 'side' && o.place === 0) ? 1 : 0;
    const [w, x, y, r] = spots[place], el = new Image();
    el.src = from.getAttribute('src'); el.alt = ''; el.className = 'bit';
    el.style.cssText = `width:${w}%;left:${x}%;top:${y}%;--r:${r}deg;z-index:${LAYER[input.name]}`;
    round.append(el);
    on.set(input, { el, place });
    if (first || still.matches) return;
    const a = from.getBoundingClientRect(), b = el.getBoundingClientRect();
    if (!a.width) { el.animate({ opacity: [0, 1], scale: [1.12, 1] }, { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); return; }
    // the picture leaves the counter, rises a little and comes down on the plate
    const dx = a.x + a.width / 2 - b.x - b.width / 2, dy = a.y + a.height / 2 - b.y - b.height / 2, s = a.width / el.offsetWidth;
    el.style.zIndex = 9;
    el.animate([
      { translate: `${dx}px ${dy}px`, scale: s, easing: 'cubic-bezier(.4,0,.5,1)' },
      { translate: `${dx * .3}px ${dy * .22 - 14}px`, scale: 1.1, offset: .66, easing: 'cubic-bezier(.5,0,.8,.6)' },
      { translate: '0 0', scale: 1 }
    ], 440).finished.then(() => {
      el.style.zIndex = LAYER[input.name];
      round.animate({ translate: ['0 0', '0 3px', '0 0'] }, { duration: 200, easing: 'ease-out' });
      navigator.vibrate?.(8);
    }, () => {});
  };
  const take = input => {
    const { el } = on.get(input);
    on.delete(input);
    if (still.matches) return el.remove();
    el.animate({ opacity: [1, 0], scale: [1, .9] }, { duration: 160, fill: 'forwards' }).finished.then(() => el.remove(), () => {});
  };
  const serve = first => {
    for (const i of [...on.keys()]) if (!i.checked) take(i);
    form.querySelectorAll(':checked').forEach(i => on.has(i) || put(i, first));
  };

  const show = (off = '') => {
    const parts = [...form.querySelectorAll(':checked')].filter(e => +e.dataset.min)
      .map(e => ({ name: e.value, price: +e.dataset.price, min: +e.dataset.min }));
    const { slow, total, minutes } = work(parts);
    const price = document.createElement('span'), time = document.createElement('span');
    price.textContent = money(total); time.textContent = `ready in ${minutes}\u00a0minutes`;
    $('sum').replaceChildren(price, time);
    $('bars').replaceChildren(...parts.map(p => bar(p.name, 0, p.min, minutes, p === slow ? 'slow' : '')), bar('On the plate', slow.min, PLATING, minutes, 'last'));
    const n = document.createElement('span');
    n.className = 'n'; n.textContent = off && `Two sides at most, so we took off the ${off}. `;
    $('why').replaceChildren(n, `Everything cooks at once, so you wait for the ${slow.name.toLowerCase()}.`);
    if (off) $('note').textContent = `The ${off} came off.`;
  };

  form.addEventListener('change', e => {
    let off = '';
    if (e.target.name === 'side') {
      ticked = ticked.filter(s => s !== e.target);
      if (e.target.checked) ticked.push(e.target);
      if (ticked.length > 2) {
        const out = ticked.shift();
        out.checked = false;
        off = out.value.toLowerCase();
      }
    }
    show(off);
    serve();
  });
  form.addEventListener('submit', e => e.preventDefault());
  show();
  // the food waits until the first screen is in, but is there before anyone can reach the plate
  const phone = matchMedia('(max-width:640px)').matches;
  addEventListener('load', () => {
    (phone ? form : round).querySelectorAll('img').forEach(i => i.loading = 'eager');
    serve(true);
  });

  if (phone) {
    const row = document.querySelectorAll('#hours tr')[[3, 0, 1, 2, 2, 2, 3][new Date().getDay()]];
    row.className = 'today';
    row.cells[0].append(', today');
  }
})();
