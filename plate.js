// "Build your plate" + "open now" badge. Sample prices and kitchen times for a fictional café.
(() => {
  const BASE = {
    toast: { name: 'Sourdough toast', price: 7, min: 4, color: '#E0A35F' },
    pancakes: { name: 'Pancakes', price: 9, min: 9, color: '#F3CB79' },
    granola: { name: 'Granola bowl', price: 8, min: 2, color: '#E9D8B6' }
  };
  const EGGS = {
    poached: { name: 'Poached eggs', short: 'Poached', price: 3.5, min: 6 },
    fried: { name: 'Fried eggs', short: 'Fried', price: 3, min: 4 },
    scrambled: { name: 'Scrambled eggs', short: 'Scrambled', price: 3.5, min: 5 },
    none: { name: '', price: 0, min: 0 }
  };
  const SIDES = {
    bacon: { name: 'Crispy bacon', price: 4, min: 8, color: '#E7906F' },
    avocado: { name: 'Smashed avocado', price: 3.5, min: 2, color: '#B9D27E' },
    tomatoes: { name: 'Roast tomatoes', price: 3, min: 7, color: '#F09A7E' },
    hash: { name: 'Hash brown', price: 3.5, min: 10, color: '#EBC37A' },
    greens: { name: 'Garlic greens', price: 3, min: 5, color: '#A9CF8C' },
    fruit: { name: 'Fresh fruit', price: 3, min: 1, color: '#F4B2C0' }
  };
  const PLATE_MIN = 3; // everything cooks side by side; the slowest item sets the time, then plating

  const state = { base: 'toast', eggs: 'fried', sides: ['avocado'] };
  const $ = id => document.getElementById(id);
  const plate = $('bp-plate'), nameEl = $('bp-name'), priceEl = $('bp-price'), minEl = $('bp-min'), why = $('bp-why');
  const money = v => '$' + (v % 1 ? v.toFixed(2) : v);
  let note = '';

  // pure calc, so it can be checked on its own
  const calc = s => {
    const parts = [{ ...BASE[s.base] }, ...(s.eggs === 'none' ? [] : [EGGS[s.eggs]]), ...s.sides.map(k => SIDES[k])];
    const slow = parts.reduce((a, b) => (b.min > a.min ? b : a));
    return { total: parts.reduce((a, b) => a + b.price, 0), minutes: slow.min + PLATE_MIN, slow };
  };
  console.assert(calc({ base: 'pancakes', eggs: 'none', sides: ['hash', 'fruit'] }).minutes === 13, 'calc minutes');
  console.assert(calc({ base: 'toast', eggs: 'fried', sides: ['bacon', 'avocado'] }).total === 17.5, 'calc total');

  const tick = el => { el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); };
  const food = (cls, label, color, r) => `<span class="food ${cls}" style="--r:${r}deg;${color ? `background:${color}` : ''}"><span>${label}</span></span>`;

  const render = changed => {
    for (const [id, key] of [['bp-base', 'base'], ['bp-eggs', 'eggs']])
      document.querySelectorAll(`#${id} .chip`).forEach(c => c.setAttribute('aria-pressed', c.dataset.v === state[key]));
    document.querySelectorAll('#bp-sides .chip').forEach(c => c.setAttribute('aria-pressed', state.sides.includes(c.dataset.v)));

    const b = BASE[state.base], e = EGGS[state.eggs], { total, minutes, slow } = calc(state);
    // only the layer that changed re-lands; the rest stays put
    const html = food(`base ${state.base}${changed === 'base' ? '' : ' still'}`, b.name, b.color, -4) +
      (state.eggs === 'none' ? '' : food(`egg ${state.eggs}${changed === 'eggs' ? '' : ' still'}`, e.short, '', 6)) +
      state.sides.map((k, i) => food(`side s${i}${changed === k ? '' : ' still'}`, SIDES[k].name, SIDES[k].color, i ? 5 : -6)).join('');
    plate.innerHTML = html;
    if (changed) plate.querySelectorAll('.still').forEach(el => (el.style.animation = 'none'));

    const list = [b.name, e.name, ...state.sides.map(k => SIDES[k].name)].filter(Boolean);
    nameEl.textContent = list.length > 1 ? list.slice(0, -1).join(', ') + ' & ' + list.at(-1) : list[0];
    if (priceEl.textContent !== money(total)) { priceEl.textContent = money(total); tick(priceEl); }
    if (minEl.textContent !== String(minutes)) { minEl.textContent = minutes; tick(minEl.parentElement); }
    why.textContent = (note ? note + ' ' : '') + `${slow.name} takes longest (${slow.min} min), then ${PLATE_MIN} min to plate.`;
    note = '';
  };

  const pick = (id, fn) => $(id).addEventListener('click', ev => { const c = ev.target.closest('.chip'); if (c) fn(c.dataset.v); });
  pick('bp-base', v => { state.base = v; render('base'); });
  pick('bp-eggs', v => { state.eggs = v; render('eggs'); });
  pick('bp-sides', v => {
    const i = state.sides.indexOf(v);
    if (i > -1) state.sides.splice(i, 1);
    else {
      if (state.sides.length === 2) note = `Two sides max, so ${SIDES[state.sides.shift()].name.toLowerCase()} came off.`;
      state.sides.push(v);
    }
    render(v);
  });
  render();

  // Open-now badge (visitor's own clock; demo only)
  const OPEN = { 0: [8, 15.5], 1: [8, 15], 2: null, 3: [8, 15], 4: [8, 15], 5: [8, 15], 6: [8, 15.5] };
  const now = new Date(), o = OPEN[now.getDay()], h = now.getHours() + now.getMinutes() / 60;
  const badge = $('open-now'), isOpen = o && h >= o[0] && h < o[1];
  badge.classList.toggle('yes', !!isOpen);
  badge.querySelector('span').textContent = isOpen ? `Open now · kitchen until ${o[1] === 15 ? '3:00' : '3:30'}pm` : 'Closed right now (by your device’s clock)';
  document.querySelectorAll('.hours [data-d]').forEach(r => r.classList.toggle('today', r.dataset.d.split(',').includes(String(now.getDay()))));
})();
