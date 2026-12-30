'use strict';
// Working figures for "Integral Cohomology and Modular Decomposition for the Theta Divisor of a Cubic Threefold".
// edges:  one complete-graph block of the Lefschetz map for g = 5 (after Theorem 1.1).
// blocks: the three maps of display (20) over four rings of coefficients (after Theorem 1.4).
// All arithmetic is exact: halves, thirds and residues are kept as integers.
function createPlateControls($, element) {
  const SVG = 'http://www.w3.org/2000/svg', SUBS = '₀₁₂₃₄₅';
  let current = null;

  const common = (a, b) => b ? common(b, a % b) : Math.abs(a);
  // The fraction top/bottom in lowest terms.
  function fraction(top, bottom) {
    const c = common(top, bottom) || 1, a = top / c, b = bottom / c;
    return (a < 0 ? '−' : '') + Math.abs(a) + (b === 1 ? '' : '/' + b);
  }
  function drawn(name, attributes, text) {
    const el = document.createElementNS(SVG, name);
    for (const [key, value] of Object.entries(attributes)) el.setAttribute(key, value);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  // The elements of a control stay in place, so the keyboard focus does too.
  function slider(row, name, get, set) {
    const input = element('input', ''), text = element('label', ''), shown = element('span', '');
    Object.assign(input, { type: 'range', step: 1, id: 'but-' + name });
    input.dataset.control = name;
    text.htmlFor = input.id;
    input.oninput = () => { set(Number(input.value)); current.draw(); };
    row.append(text, input, shown);
    return (label, min, max, value) => {
      input.min = min;
      input.max = max;
      input.value = get();
      text.textContent = label;
      shown.textContent = value;
      input.setAttribute('aria-valuetext', value);
    };
  }
  function choice(row, items, get, set) {
    const buttons = items.map(([value, label]) => {
      const b = element('button', label);
      b.type = 'button';
      b.dataset.value = value;
      b.onclick = () => { set(value); current.draw(); };
      return b;
    });
    row.append(...buttons);
    return () => { for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.value === get())); };
  }
  function rows(body, data) {
    body.replaceChildren(...data.map(cells => {
      const row = element('tr', '');
      row.append(...cells.map(cell => element('td', cell)));
      return row;
    }));
  }

  // The blocks of θ∧ on exterior cubes for g symplectic pairs: how many cubic monomials have three single vectors,
  // and how many basis vectors stand alone beside one full pair.
  function count(g) {
    const found = { single: 0, graph: 0 }, n = 2 * g, pair = v => Math.floor(v / 2);
    for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) for (let c = b + 1; c < n; c++)
      found[new Set([a, b, c].map(pair)).size === 3 ? 'single' : 'graph']++;
    return { single: found.single, graph: found.graph / (g - 1) };
  }

  const PLACES = [[180, 26], [40, 212], [320, 212], [180, 146]];
  const PRESETS = { one: [2, 0, 0, 0], ones: [2, 2, 2, 2], halves: [1, 1, 1, 1], single: [1, 0, 0, 0] };
  function edges(box) {
    box.innerHTML =
      '<svg viewBox="0 0 360 244" role="img"></svg>' +
      '<div class="figure-controls" data-row="preset" role="group" aria-label="Examples of weights"></div>' +
      [0, 1, 2, 3].map(i => '<div class="figure-controls" data-row="w' + i + '"></div>').join('') +
      '<p class="figure-result" role="status"></p><p class="triangle"></p>' +
      '<table><thead><tr><th>Blocks of the map L</th><th>Number</th><th>Smith factors of each</th></tr></thead><tbody></tbody></table>' +
      '<p class="total"></p>';
    // Twice the weights, so that halves stay exact.
    let twice = [...PRESETS.one];
    const q = part => box.querySelector(part);
    const named = () => Object.keys(PRESETS).find(key => PRESETS[key].join() === twice.join()) || '';
    const preset = choice(q('[data-row=preset]'), [['one', 'One vertex 1'], ['ones', 'All 1'], ['halves', 'All 1/2'], ['single', 'One vertex 1/2']],
      named, key => { twice = [...PRESETS[key]]; });
    const weights = [0, 1, 2, 3].map(i => slider(q('[data-row=w' + i + ']'), 'w' + (i + 1), () => twice[i], v => { twice[i] = v; }));
    const { single, graph } = count(5);
    rows(q('tbody'), [
      ['Three single vectors', String(single), '1'],
      ['The graph drawn here', String(graph), '1, 1, 1, 2'],
    ]);
    q('.total').textContent = 'Together: rank ' + (single + 4 * graph) + ', with ' + (single + 3 * graph) + ' factors 1 and ' + graph + ' factors 2.';

    function draw() {
      preset();
      weights.forEach((update, i) => update('Weight of x' + SUBS[i + 1], -4, 4, fraction(twice[i], 2)));
      const svg = q('svg'), sums = [];
      svg.replaceChildren();
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) {
        const [x1, y1] = PLACES[i], [x2, y2] = PLACES[j], sum = twice[i] + twice[j], whole = sum % 2 === 0;
        sums.push({ sum, whole, name: 'x' + SUBS[i + 1] + 'x' + SUBS[j + 1], x: (x1 + x2) / 2, y: (y1 + y2) / 2 });
        svg.append(drawn('line', { x1, y1, x2, y2, class: whole ? 'edge' : 'edge broken' }));
      }
      for (const { sum, whole, x, y } of sums) svg.append(
        drawn('rect', { x: x - 19, y: y - 11, width: 38, height: 22, rx: 4, class: 'tag' }),
        drawn('text', { x, y, class: whole ? 'sum' : 'sum broken' }, fraction(sum, 2)));
      PLACES.forEach(([x, y], i) => svg.append(
        drawn('circle', { cx: x, cy: y, r: 19, class: 'vertex' }),
        drawn('text', { x, y }, fraction(twice[i], 2)),
        drawn('text', { x: x + (i === 1 ? -30 : 30), y: y + (i === 3 ? -14 : 0), class: 'name' }, 'x' + SUBS[i + 1])));
      svg.setAttribute('aria-label', 'Four vertices, each joined to every other. Edge sums: ' + sums.map(e => e.name + ' ' + fraction(e.sum, 2)).join(', ') + '.');
      const lattice = sums.every(e => e.whole), image = twice.every(w => w % 2 === 0);
      const all = sums.every(e => e.sum === sums[0].sum) ? fraction(sums[0].sum, 2) : '';
      const out = q('.figure-result');
      out.classList.toggle('figure-cool', image);
      out.classList.toggle('figure-warm', !image);
      out.textContent = (all ? 'All six edges are ' + all + '. ' : '') + (image
        ? 'The weights are integers, so this edge vector lies in the image.'
        : lattice
          ? 'The edges are integers but the weights are not. This vector lies in the saturation and not in the image. Twice the vector lies in the image.'
          : 'Not every edge is an integer, so this is not a vector of the lattice.');
      const three = twice[0] + twice[1] + twice[2];
      q('.triangle').textContent = 'The edges of the outer triangle add up to ' + fraction(2 * three, 2) + ', twice the sum of its three weights. ' +
        'With integer weights this total is even. Three edges equal to 1 would give 3.';
    }
    return { draw, save: () => ({ twice: [...twice] }), restore: v => { twice = [...v.twice]; draw(); } };
  }

  // unit: the numbers that count as invertible. A multiplier is steps/bottom.
  const RINGS = {
    integers: { label: 'Integers', where: 'Over the integers', min: -3, max: 3, bottom: 1, p: 0 },
    third: { label: 'Integers with 1/3', where: 'With 1/3 added', min: -9, max: 9, bottom: 3, p: 0 },
    two: { label: 'Modulo 2', where: 'Modulo 2', min: 0, max: 1, bottom: 1, p: 2 },
    three: { label: 'Modulo 3', where: 'Modulo 3', min: 0, max: 2, bottom: 1, p: 3 },
  };
  const MAPS = { first: ['1', 'h', 1], middle: ['h', 'ℓ', 3], last: ['ℓ', '[pt]', 1] };
  const invertible = (ring, d) => ring.p ? d % ring.p !== 0 : d === 1 || ring.bottom === 3;
  function blocks(box) {
    box.innerHTML =
      '<svg viewBox="0 0 360 156" role="img"></svg>' +
      '<div class="figure-controls" data-row="ring" role="group" aria-label="Coefficients"></div>' +
      '<div class="figure-controls" data-row="map" role="group" aria-label="Map to test"></div>' +
      '<div class="figure-controls" data-row="times"></div>' +
      '<p class="figure-result" role="status"></p>' +
      '<table><thead><tr><th>With these coefficients</th><th></th></tr></thead><tbody></tbody></table>';
    let ring = 'integers', map = 'middle', steps = 1;
    const q = part => box.querySelector(part);
    const update = [
      choice(q('[data-row=ring]'), Object.entries(RINGS).map(([key, r]) => [key, r.label]), () => ring, v => { ring = v; steps = RINGS[v].bottom; }),
      choice(q('[data-row=map]'), [['first', 'First map'], ['middle', 'Middle map'], ['last', 'Last map']], () => map, v => { map = v; }),
    ];
    const times = slider(q('[data-row=times]'), 'times', () => steps, v => { steps = v; });

    function draw() {
      update.forEach(f => f());
      const r = RINGS[ring], [from, to, d] = MAPS[map], residue = n => (n % r.p + r.p) % r.p;
      const multiple = fraction(steps, r.bottom);
      times('Multiple of ' + from, r.min, r.max, multiple);
      const image = r.p ? residue(-d * steps) : -d * steps, shown = fraction(image, r.bottom), hit = image === r.bottom;
      const svg = q('svg');
      svg.replaceChildren(drawn('text', { x: 8, y: 26, class: 'side' }, 'costalk'), drawn('text', { x: 8, y: 106, class: 'side' }, 'stalk'));
      Object.entries(MAPS).forEach(([key, [a, b, size]], i) => {
        const x = 110 + i * 98, unit = invertible(r, size), now = key === map;
        if (now) svg.append(drawn('rect', { x: x - 38, y: 6, width: 86, height: 144, rx: 6, class: 'chosen' }));
        svg.append(drawn('text', { x, y: 26 }, a), drawn('text', { x, y: 106 }, b),
          drawn('line', { x1: x, y1: 40, x2: x, y2: 82, class: unit ? 'arrow unit' : 'arrow' }),
          drawn('path', { d: 'M' + (x - 5) + ' 82H' + (x + 5) + 'L' + x + ' 92Z', class: unit ? 'head unit' : 'head' }),
          drawn('text', { x: x + 24, y: 62 }, r.p ? String(residue(-size)) : '−' + size),
          drawn('text', { x: x + 5, y: 136, class: unit ? 'verdict unit' : 'verdict' }, unit ? 'splits off' : 'no splitting'));
      });
      const splits = Object.values(MAPS).filter(m => invertible(r, m[2])).length;
      svg.setAttribute('aria-label', 'Three maps from costalk to stalk: ' + Object.values(MAPS).map(([a, b, size]) =>
        a + ' to ' + (r.p ? residue(-size) : '−' + size) + ' times ' + b + (invertible(r, size) ? ', splits off' : ', does not split off')).join('; ') + '.');
      const out = q('.figure-result'), unit = invertible(r, d);
      out.classList.toggle('figure-cool', hit);
      out.classList.toggle('figure-warm', !hit);
      out.textContent = multiple + ' times ' + from + ' goes to ' + shown + ' times ' + to + '. ' + (hit
        ? 'This is the generator, so the map is invertible and a point summand splits off.'
        : unit
          ? 'Another multiple reaches the generator ' + to + '.'
          : r.p
            ? 'Modulo 3 every image is 0, so no multiple reaches the generator ' + to + '.'
            : 'Every image is a multiple of 3, so no multiple reaches the generator ' + to + '.');
      const middle = invertible(r, 3);
      rows(q('tbody'), [
        ['Point summands of the direct image', String(splits)],
        ['Middle factor', middle ? 'intersection complex and a point, a direct sum' : ring === 'three' ? 'point, intersection complex, point, with no splitting' : 'no point summand'],
        ['Cokernel of the middle map', middle ? '0' : 'cyclic of order 3'],
        ['Relative Lefschetz map, multiplication by 3', middle ? 'isomorphism' : ring === 'three' ? 'zero' : 'injective, not surjective'],
      ]);
    }
    return { draw, save: () => ({ ring, map, steps }), restore: v => { ({ ring, map, steps } = v); draw(); } };
  }

  const scenes = { edges, blocks };
  const captions = {
    edges: 'One block of the map L for the cubic threefold. The basis vector e₅ stands alone, and the vertices x₁ to x₄ are the other four symplectic pairs. Each edge carries the sum of the weights at its ends. The vector with all six edges 1 is θ²/2 ∧ e₅. No fractions other than halves can give integer edges, because twice a weight is a sum and difference of three edges. The figure shows the linear algebra only. That this vector is the pushforward of a class on the blow-up is proved in Section 4.',
    blocks: 'The three maps from costalk to stalk at the singular point, each multiplication by minus the hyperplane class h. The class ℓ is that of a line and [pt] that of a point. A solid arrow is invertible and a dashed arrow is not. Modulo 2 stands for every field whose characteristic is not 3. The figure tests the arrows. How the middle factor modulo 3 is built up needs the argument of Section 7.',
  };
  return {
    show(scene) {
      current = null;
      if (!scenes[scene]) return;
      const box = element('div', '', 'figure-body but');
      $('model').replaceChildren(box);
      $('caption').textContent = captions[scene];
      current = scenes[scene](box);
      current.scene = scene;
      current.draw();
    },
    save: () => current ? { scene: current.scene, state: current.save() } : null,
    restore(scene, saved) { if (current && saved?.scene === scene) current.restore(saved.state); },
  };
}
