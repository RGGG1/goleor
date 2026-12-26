// The first-visit film, about a minute long: a camera trips through a year, a week, the shopping and the gym, dives into squares that hold
// cards of their own, then pulls back until everything is one picture. Drawn on a canvas, so there is no video file to load.
const Intro = (() => {
  const LENGTH = 57;
  const clamp = (x) => Math.max(0, Math.min(1, x)), part = (t, a, b) => clamp((t - a) / (b - a)), ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2));
  const SPOTS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], PITCH = 1.05, NEAR = 0.92;

  // name, picture, words, when the words arrive, when each is ticked (0: never), cards inside: {square: card}
  const jam = { name: 'Leg day', scene: 'spray', words: 'Squats 5 x 5|Lunges|Leg press|Calf raises|Stretch|Wobble home|Protein|Brag a little', in: 33, ticks: [34, 34.25, 34.5, 34.75, 35, 35.25, 35.5, 35.75] };
  const japan = { name: 'See Japan', scene: 'miya', words: 'Book flights|Learn 100 words|Ryokan|Ramen tour|Rail pass|Bow politely|Mount Fuji|Bring back tea', in: 12.2, ticks: [13.1, 13.4, 0, 13.7, 14, 14.3, 0, 0] };
  const travel = { name: 'Travel', scene: 'santorini', words: 'Walk the Kerry Way|See Japan|Swim in a new sea|Night train|Pack light|Learn Greek|Take Mum|Print photos', in: 8.2, ticks: [9.3, 0, 9.6, 0, 9.9, 0, 0, 0], inside: { 1: japan } };
  const CARDS = [
    { at: [0, 0], scene: 'hills', words: 'Health|Travel|Home|Money|People|Mind|Work|Play', in: 2.6, gap: 0.32, ticks: [0, 0, 0, 0, 0, 0, 0, 0], inside: { 1: travel } },
    { at: [1, 0], name: 'My week', scene: 'cafe', words: 'Monday: gym|Tuesday: write|Wednesday: Mum|Thursday: gym|Friday: finish at 4|Saturday: market|Sunday: nothing|One brave thing', in: 17.4, ticks: [18.8, 19.1, 19.4, 19.7, 20, 20.3, 0, 20.8] },
    { at: [1, 1], name: 'Groceries', scene: 'shapes', words: 'Eggs|Sourdough|Tomatoes|Coffee|Lemons|Good butter|Basil|Something fun', in: 23.2, ticks: [24.3, 24.55, 24.8, 25.05, 25.3, 25.55, 25.8, 26.3] },
    { at: [0, 1], name: 'Gym plan', scene: 'riot', words: 'Push day|Leg day|Pull day|Run 5k|Rest (really)|Swim|Core|New trainers', in: 29.2, ticks: [30.4, 0, 30.7, 31, 0, 0, 31.3, 0], inside: { 1: jam } },
    { at: [-1, 1], name: 'Big trip', scene: 'cappadocia', words: 'Balloon ride|Passports|Sun cream|Bazaar|One bag|Cave hotel|Turkish tea|Postcards', in: 37.4, ticks: [38, 38.2, 0, 38.4, 0, 0, 38.6, 0] },
    { at: [-1, 0], name: 'Move house', scene: 'newyork', words: 'Boxes|Keys|Paint|Wifi|Neighbours|Big plant|Sofa up stairs|Pizza on floor', in: 39.4, ticks: [40, 40.2, 0, 40.4, 0, 40.6, 0, 40.7] },
    { at: [-1, -1], name: 'Party', scene: 'izakaya', words: 'Lanterns|Playlist|Noodles|Invite all|Karaoke|Cake|Fairy lights|Sleep in', in: 41.4, ticks: [42, 42.1, 42.2, 42.3, 42.4, 42.5, 42.6, 0] },
    { at: [0, -1], name: 'Start a band', scene: 'neon', words: 'Name|Drummer|Three chords|First gig|Van|Stickers|Album|World tour', in: 42, ticks: [43, 43, 0, 43, 0, 43, 0, 0] },
    { at: [1, -1], name: 'Garden', scene: 'terraces', words: 'Seeds|Compost|Potatoes|Bees|Wellies|Shed|Hammock|Sunflowers', in: 42, ticks: [0, 43, 43, 43, 0, 0, 0, 43] },
  ];
  // time, card (or cards within cards), how far the camera hops back on the way there, tilt on arrival
  const inner = (c, i) => { const p = i < 4 ? i : i + 1; return { x: c.x + (p % 3 - 1) / 3 / c.z, y: c.y + (Math.floor(p / 3) - 1) / 3 / c.z, z: c.z * 3 }; };
  const whole = (x, y) => ({ x: x * PITCH, y: y * PITCH, z: 1 }), year = whole(0, 0), trip = inner(year, 1), jpn = inner(trip, 1), gym = whole(0, 1);
  const SHOTS = [[0, 0, year, 0, 0], [6.2, 8.2, trip, 0, 2.5], [10.6, 12.3, jpn, 0, -2.5], [15, 17.3, whole(1, 0), 0, 1.5], [21.4, 23.2, whole(1, 1), 1.0, -3], [27.4, 29.2, gym, 1.1, 3], [32, 33.4, inner(gym, 1), 0, -4], [36, 37.5, whole(-1, 1), 0, 2.5], [38.8, 39.9, whole(-1, 0), 0.8, -3], [40.9, 42, whole(-1, -1), 0.8, 3], [43, 50, { x: 0, y: 0, z: 1 / 25 }, 0, 0]];
  const CAPTIONS = [[0, 'Plan your {year}'], [6.4, 'Tap a square and it opens'], [10.8, 'As deep as you like'], [15.4, 'Plan your week'], [21.6, 'Do the shopping'], [27.6, 'Smash your gym plan'], [32.2, 'Even leg day'], [36.2, 'Trips'], [39, 'House moves'], [41, 'Parties'], [43.4, 'Your whole life, one square at a time'], [51, '']];
  const STILLS = [5.8, 10.4, 14.8, 21.2, 27, 31.9, 45.4, LENGTH];

  function camera(t) {
    let at = SHOTS[0][2], tilt = 0, c = { ...at, r: 0 };
    for (const [a, b, to, hop, r] of SHOTS) {
      if (t < a) break; const q = b > a ? ease(part(t, a, b)) : 1, z = at.z * Math.pow(to.z / at.z, q) * Math.pow(0.42, hop * Math.sin(q * Math.PI)), flat = at.z * Math.pow(to.z / at.z, q), big = Math.abs(Math.log(to.z / at.z)) > 0.2, u = big ? (1 / at.z - 1 / flat) / (1 / at.z - 1 / to.z) : q;
      c = { x: at.x + (to.x - at.x) * u, y: at.y + (to.y - at.y) * u, z, r: tilt + (r - tilt) * q + Math.sin(q * Math.PI) * (hop ? 5 : big && to.z < 0.1 ? -9 : 3) * (r < 0 ? -1 : 1) };
      if (q >= 1) { at = to; tilt = r; }
    }
    return { x: c.x, y: c.y, z: c.z * (1 + 0.012 * Math.sin(t * 0.9)), r: c.r + 0.5 * Math.sin(t * 0.7) };
  }

  // o: canvas, year, site, name, mark (address of the logo), scenes {key: {k: centre colour, d: dark, c: ground colour}}, order [scene keys], big(key), small(key), still, onCaption, onEnd
  function start(o) {
    const g = o.canvas.getContext('2d'); let W = 0, H = 0, raf = 0, t0 = 0, now = 0, said = null, ended = false, stopped = false;
    CARDS[0].name = o.year;
    const all = []; (function walk(l) { l.forEach((c) => { all.push(c); c.list = c.words.split('|'); if (c.inside) walk(Object.values(c.inside)); }); })(CARDS);
    all.forEach((c) => Cards.pic(o.small(c.scene))); o.order.forEach((k) => Cards.pic(o.small(k))); Cards.pic(o.big('hills')); let fetched = 0; // the big pictures follow, one by one, before they are needed
    const scatter = (x, y) => { const h = Math.imul(x * 374761393 + y * 668265263 ^ 0x5bd1e995, 1274126177); return o.order[((h ^ h >>> 15) >>> 0) % o.order.length]; };
    const lookOf = (k) => { const s = o.scenes[k]; return { ground: s.c, mid: s.k, dark: s.d, big: o.big(k), small: o.small(k), lo: 0.62, fam: 'Alegreya' }; };
    function size() { const r = Math.min(2.5, devicePixelRatio || 1); W = o.canvas.clientWidth; H = o.canvas.clientHeight; o.canvas.width = Math.round(W * r); o.canvas.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0); return r; }
    let R = size(), mark = null;
    ['600 40px "Caveat"', '700 40px "Comfortaa"', '500 40px "Alegreya"', '700 40px "Alegreya"'].forEach((f) => document.fonts.load(f));
    // The logo draws itself: lines are traced, solid parts follow. To change the logo, change the file.
    fetch(o.mark).then((r) => r.text()).then((x) => { const d = new DOMParser().parseFromString(x, 'image/svg+xml').documentElement, [vx, vy, vw, vh] = d.getAttribute('viewBox').split(/[ ,]+/).map(Number); mark = { vx, vy, vw, vh, parts: [...d.querySelectorAll('path')].map((p) => ({ p: new Path2D(p.getAttribute('d')), line: +p.getAttribute('stroke-width') || 0, long: p.getTotalLength() })) }; }).catch(() => {});
    function card(c, x, y, w, h, a, t) {
      const m = Math.hypot(W, H) / 2; if (x > W / 2 + m || y > H / 2 + m || x + w < W / 2 - m || y + h < H / 2 - m) return;
      const typed = c === CARDS[0] && t < 2.2 ? c.name.slice(0, Math.ceil(part(t, 0.7, 1.7) * c.name.length)) + (Math.floor(t * 2.6) % 2 ? '' : '|') : c.name;
      Cards.draw(g, { ...lookOf(c.scene), x, y, w, h, a, name: typed, soft: w > 180, thin: clamp(1 - w / 170) * 0.8, cells: c.list.map((s, i) => { const k = c.ticks[i] ? pop(part(t, c.ticks[i], c.ticks[i] + 0.35)) : t > 45 && i % 3 !== 1 ? pop(part(t, 45 + i * 0.1, 45.5 + i * 0.1)) : 0; return { t: s, v: pop(part(t, c.in + i * (c.gap || 0.13), c.in + 0.45 + i * (c.gap || 0.13))), f: Math.min(1, k), k }; }) });
      if (c.inside) for (const [i, k] of Object.entries(c.inside)) { const cw = w / 3, q = +i < 4 ? +i : +i + 1, see = part(cw, W * 0.42, W * 0.72); if (see > 0 && t >= c.in + 0.6) card({ ...k, in: Math.min(k.in, t > 14.9 && k === japan ? 0 : k.in) }, x + (q % 3) * cw + w * 0.008, y + Math.floor(q / 3) * h / 3 + h * 0.008, cw - w * 0.016, h / 3 - h * 0.016, a * see, t); }
    }
    function draw(t) {
      g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.fillStyle = '#e4eadb'; g.fillRect(0, 0, W, H);
      const c = camera(t), w = W * NEAR * c.z, h = H * NEAR * c.z; g.save(); g.translate(W / 2, H / 2); g.rotate(c.r * Math.PI / 180); g.translate(-W / 2, -H / 2);
      const X = (x) => W / 2 + (x - c.x) * W * NEAR * c.z, Y = (y) => H / 2 + (y - c.y) * H * NEAR * c.z, reach = Math.min(16, Math.ceil(0.62 * Math.hypot(1, Math.max(W, H) / Math.min(W, H) * 0.35) / (c.z * NEAR * PITCH) + 0.6)), cx = Math.round(c.x / PITCH), cy = Math.round(c.y / PITCH);
      const outer = part(t, 0.2, 1.6); // the neighbours, soft at first
      for (let gy = cy - reach; gy <= cy + reach; gy++) for (let gx = cx - reach; gx <= cx + reach; gx++) {
        const k = CARDS.find((q) => q.at[0] === gx && q.at[1] === gy), x = X(gx * PITCH) - w / 2, y = Y(gy * PITCH) - h / 2; if (k && (k !== CARDS[0])) { card(k, x, y, w, h, outer, t); continue; } if (k) continue;
        const key = scatter(gx, gy), d = Math.hypot(gx, gy), lit = part(t, 44.5 + d * 0.22, 45.3 + d * 0.22);
        Cards.draw(g, { ...lookOf(key), x, y, w, h, a: outer, name: '', thin: 0.8, cells: Array.from({ length: 8 }, (_, i) => ({ t: '', f: (i * 5 + gx * 3 + gy + 400) % 8 < 5 ? lit : 0, k: (i * 5 + gx * 3 + gy + 400) % 8 < 5 ? lit : 0 })) });
      }
      card(CARDS[0], X(0) - w / 2, Y(0) - h / 2, w, h, 1, t); g.restore();
      if (t > 49.6) ending(t);
      const s = CAPTIONS.filter((q) => t >= q[0]).pop()[1].replace('{year}', o.year); if (s !== said) { said = s; o.onCaption(s); }
      if (t >= LENGTH && !ended) { ended = true; o.onEnd(); }
    }
    function ending(t) {
      g.globalAlpha = 0.68 * ease(part(t, 49.6, 51)); g.fillStyle = '#10261d'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const s = Math.min(W * 0.215, H * 0.24), y = H * 0.6, size_ = Math.min(W * 0.46, H * 0.4);
      if (mark) { const q = ease(part(t, 50, 52)), z = size_ / mark.vh; g.save(); g.translate(W / 2 - mark.vw * z / 2, y - s * 0.62 - size_); g.scale(z, z); g.translate(-mark.vx, -mark.vy); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#7ddba2'; mark.parts.forEach((p) => { if (p.line) { if (q <= 0) return; g.lineWidth = p.line; g.setLineDash([p.long * q, p.long * 2]); g.stroke(p.p); g.setLineDash([]); } else { g.globalAlpha = part(t, 51.6, 52.2); g.fill(p.p); g.globalAlpha = 1; } }); g.restore(); } g.textBaseline = 'middle'; g.textAlign = 'left'; const font = '700 ' + s + 'px "Comfortaa", sans-serif'; g.font = font; let x = (W - g.measureText(o.site).width) / 2;
      [...o.site].forEach((l, i) => { const q = pop(part(t, 51.4 + i * 0.14, 52 + i * 0.14)), lw = g.measureText(l).width; if (q > 0) { g.save(); g.globalAlpha = Math.min(1, q); g.translate(x + lw / 2, y - (1 - q) * s * 0.7); g.rotate((1 - q) * (i % 2 ? 0.5 : -0.5)); g.textAlign = 'center'; g.fillStyle = '#fff8ea'; g.fillText(l, 0, 0); g.restore(); } x += lw; });
      const n = Math.min(W * 0.13, s * 0.68), a = ease(part(t, 52.7, 53.8)); g.globalAlpha = a; g.textAlign = 'center'; g.font = '600 ' + n + 'px "Caveat", cursive'; g.fillStyle = '#ffd98a'; g.fillText(o.name, W / 2, y + s * 0.95 + (1 - a) * 14);
      for (let i = 0; i < 9; i++) { const q = part(t, 52.4 + i * 0.3, 55.4 + i * 0.3); if (q > 0 && q < 1) { g.globalAlpha = Math.sin(q * Math.PI) * 0.9; g.font = (16 + (i * 7) % 12) + 'px sans-serif'; g.fillText(i === 4 ? '🌈' : '💚', W * (0.12 + 0.095 * i) + Math.sin(q * 5 + i) * 12, H * (0.86 - 0.62 * q)); } } g.globalAlpha = 1;
    }
    function frame(ts) {
      if (stopped) return; if (!t0) t0 = ts; now = (ts - t0) / 1000; if (W !== o.canvas.clientWidth || H !== o.canvas.clientHeight) R = size();
      if (fetched < all.length && now > fetched * 0.5) Cards.pic(o.big(all[fetched++].scene));
      draw(o.still ? STILLS[Math.min(STILLS.length - 1, Math.floor(now / 3.5))] : Math.min(now, LENGTH)); if (!ended) raf = requestAnimationFrame(frame);
    }
    function again() { if (stopped) return; R = size(); draw(o.still || ended ? LENGTH : Math.min(now, LENGTH)); }
    raf = requestAnimationFrame(frame); addEventListener('resize', again);
    return { stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener('resize', again); }, seek(t) { cancelAnimationFrame(raf); stopped = false; now = t; draw(t); } };
  }
  return { start };
})();
