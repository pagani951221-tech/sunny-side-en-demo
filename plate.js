// Make your own plate: adds up the ticks and shows what the kitchen is waiting for. Prices and minutes are on the inputs.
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

  const show = (note = '') => {
    const parts = [...form.querySelectorAll(':checked')].filter(e => +e.dataset.min)
      .map(e => ({ name: e.value, price: +e.dataset.price, min: +e.dataset.min }));
    const { slow, total, minutes } = work(parts);
    const price = document.createElement('span'), time = document.createElement('span');
    price.textContent = money(total); time.textContent = `ready in ${minutes} minutes`;
    $('sum').replaceChildren(price, time);
    $('bars').replaceChildren(...parts.map(p => bar(p.name, 0, p.min, minutes, p === slow ? 'slow' : '')), bar('On the plate', slow.min, PLATING, minutes, 'last'));
    $('why').textContent = `${note}Everything cooks at once, so you wait for the ${slow.name.toLowerCase()}.`;
  };

  form.addEventListener('change', e => {
    let note = '';
    if (e.target.name === 'side') {
      ticked = ticked.filter(s => s !== e.target);
      if (e.target.checked) ticked.push(e.target);
      if (ticked.length > 2) {
        const out = ticked.shift();
        out.checked = false;
        note = `Two sides at most, so we took off the ${out.value.toLowerCase()}. `;
      }
    }
    show(note);
  });
  form.addEventListener('submit', e => e.preventDefault());
  show();
})();
