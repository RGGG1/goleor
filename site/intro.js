// The first-visit film, thirty seconds: a year opens into Health and that into a morning routine, the ticks start fresh day after day,
// reminders drop in, a card changes its clothes, then everything pulls back into one picture that gets sent to a friend.
// Drawn on a canvas, so there is no video file to load.
const Intro = (() => {
  const LENGTH = 30;
  const clamp = (x) => Math.max(0, Math.min(1, x)), part = (t, a, b) => clamp((t - a) / (b - a)), ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2));
  const SPOTS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]], PITCH = 1.05, NEAR = 0.92;

  // name, picture, words, when the words arrive, when each is ticked (0: never), cards inside: {square: card}.
  // tick(t, i) works out a tick for any moment, now(t) the whole card, and dress is a list of pictures to change into.
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], DAWN = [5.9, 7.5, 8.35, 8.9, 9.3, 9.6, 9.85], FULL = 10.1; // when each day begins, and when the last is finished
  const dayAt = (t) => Math.max(0, DAWN.filter((d) => t >= d).length - 1);
  const morning = {
    name: 'Morning routine', scene: 'arizona', words: 'Make the bed|Glass of water|Ten slow breaths|Stretch|Proper breakfast|Three good things|One big thing|Phone away', in: 4.8,
    tick(t, i) { const d = dayAt(t), a = DAWN[d], len = (DAWN[d + 1] || FULL + 0.12) - a, on = a + 0.1 * len + i * len * 0.07; return pop(part(t, on, on + Math.min(0.3, len * 0.3))) * (d === 6 ? 1 : 1 - part(t, a + len * 0.88, a + len)); },
  };
  const health = { name: 'Health', scene: 'savanna', words: 'Run 10k|Morning routine|Cook at home|Asleep by 11|Swim in the sea|Gym|See the dentist|Walk more', in: 2.8, ticks: [4, 0, 4.15, 0, 0, 0, 4.3, 0], inside: { 1: morning } };
  const TURNS = [[11.6, 'Every week', 'Hoover|Laundry|Water the plants|Bins|Fresh sheets|Mop|Call Mum|Fridge raid'], [12.4, 'Every month', 'Rent|Windows|Clean the oven|Budget|Haircut|Date night|Backups|Dust up high'], [13.2, 'Every year', 'Boiler|Dentist|Passport|Car service|Big party|Insurance|Wardrobe|New goals']];
  const house = { name: '', scene: 'lighthouse', words: '', now(t) { const k = TURNS.filter((x) => t >= x[0]).pop() || TURNS[0], end = (TURNS[TURNS.indexOf(k) + 1] || [14.2])[0]; return { name: k[1], words: k[2], in: k === TURNS[0] ? 10.9 : k[0], quick: 0.02, tick: (x, i) => pop(part(x, k[0] + 0.28 + i * 0.05, k[0] + 0.5 + i * 0.05)) * (k === TURNS[2] ? 1 : 1 - part(x, end - 0.1, end)) }; } };
  const DRESS = [[0, 'cappadocia'], [17.75, 'koi'], [18.12, 'orbit'], [18.5, 'jungle'], [18.88, 'neon'], [19.26, 'valley'], [19.64, 'holland']], FROM = [[0, 0], [0, 0], [1, 1], [1, 0], [0, 1], [0.5, 0.5], [0, 0]];
  const CARDS = [
    { at: [0, 0], scene: 'hills', words: 'Health|Travel|Home|Money|People|Mind|Work|Play', in: 0.9, gap: 0.16, inside: { 0: health } },
    { ...house, at: [1, 0] },
    { at: [1, 1], name: 'My week', scene: 'cafe', words: 'Gym|Pay the rent|Write a page|Market|Finish at four|Call Mum|Nothing at all|One brave thing', in: 14, ticks: [16.3, 0, 16.45, 16.6, 0, 0, 0, 0] },
    { at: [0, 1], name: 'The big trip', scene: 'cappadocia', dress: DRESS, words: 'Passports|One bag|Balloon ride|Night train|Bazaar|Learn hello|Eat everything|Postcards', in: 17, ticks: [17.8, 18.1, 0, 18.5, 0, 18.9, 0, 19.3] },
    { at: [-1, 1], name: 'Looking for', scene: 'blossom', words: '6’1”|Blue eyes|Blond hair|Aged 25+|Lives to travel|Doesn’t smoke|Good laugh|Loves dogs', in: 20.75, gap: 0.14 },
    { at: [-1, 0], name: 'Move house', scene: 'newyork', words: 'Boxes|Keys|Paint|Wifi|Neighbours|Big plant|Sofa up stairs|Pizza on floor', in: 20 },
    { at: [-1, -1], name: 'Party', scene: 'izakaya', words: 'Lanterns|Playlist|Noodles|Invite all|Karaoke|Cake|Fairy lights|Sleep in', in: 20 },
    { at: [0, -1], name: 'Start a band', scene: 'riot', words: 'Name|Drummer|Three chords|First gig|Van|Stickers|Album|World tour', in: 1 },
    { at: [1, -1], name: 'Garden', scene: 'terraces', words: 'Seeds|Compost|Potatoes|Bees|Wellies|Shed|Hammock|Sunflowers', in: 1 },
  ];
  // start, end, where to, how far the camera hops back on the way there, tilt on arrival
  const inner = (c, i) => { const p = i < 4 ? i : i + 1; return { x: c.x + (p % 3 - 1) / 3 / c.z, y: c.y + (Math.floor(p / 3) - 1) / 3 / c.z, z: c.z * 3 }; };
  const whole = (x, y) => ({ x: x * PITCH, y: y * PITCH, z: 1 }), year = whole(0, 0), body = inner(year, 0), early = inner(body, 1);
  const SHOTS = [[0, 0, year, 0, 0], [2.45, 3.65, body, 0, 2], [4.6, 5.8, early, 0, -1.5], [10.5, 11.6, whole(1, 0), 0, 1.5], [13.9, 14.65, whole(1, 1), 0.9, -2], [16.85, 17.6, whole(0, 1), 0.9, 2], [20.1, 20.85, whole(-1, 1), 0.9, -2], [23.7, 25.3, { x: 0, y: 0, z: 1 / 16 }, 0, 0]];
  const TAPS = [[1.9, year, 0], [4.05, body, 1]]; // a fingertip on the square that is about to open
  const NOTES = [[14.7, 'Leg day', 'Today at 7:00'], [15.25, 'Pay the rent', 'Every month, on the 1st'], [15.8, 'Call Mum', 'Every Sunday']];
  const DATE = 22.1, SHARE = 25.3, END = 27.75;
  const CAPTIONS = [[0, 'Plan your {year}'], [2.4, 'Tap a square and it opens'], [4.5, 'As deep as you like'], [6.1, 'Ticks start fresh every day'], [8.1, 'Build a streak'], [10.8, 'Or every week, month or year'], [14.2, 'Reminders in your own calendar'], [17.1, 'Dress it up, or use your own photos'], [20.3, 'Even what you’re looking for'], [23.8, 'Your whole life, one square at a time'], [25.5, 'Share it, and gift a friend a background'], [27.9, '']];
  const STILLS = [1.8, 4.4, 7.2, 10.4, 13.8, 16.7, 20, 23.4, 25.2, 27.6, LENGTH + 2];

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
    let g = o.canvas.getContext('2d'), W = 0, H = 0, raf = 0, t0 = 0, now = 0, said = null, ended = false, stopped = false;
    CARDS[0].name = o.year;
    const all = []; (function walk(l) { l.forEach((c) => { all.push(c); if (c.inside) walk(Object.values(c.inside)); }); })(CARDS);
    const scenes = all.flatMap((c) => (c.dress ? c.dress.map((x) => x[1]) : [c.scene])); // in the order they come up
    const first = ['hills', 'savanna', 'arizona', 'lighthouse', 'cafe', ...DRESS.map((x) => x[1]), 'blossom'], queue = [...first, ...scenes.filter((k) => !first.includes(k))]; queue.concat(o.order).forEach((k) => Cards.pic(o.small(k))); Cards.pic(o.big('hills')); let fetched = 0, still = null; // the big pictures follow, one by one, before they are needed
    const scatter = (x, y) => { const h = Math.imul(x * 374761393 + y * 668265263 ^ 0x5bd1e995, 1274126177); return o.order[((h ^ h >>> 15) >>> 0) % o.order.length]; };
    const lookOf = (k) => { const s = o.scenes[k]; return { ground: s.c, mid: s.k, dark: s.d, big: o.big(k), small: o.small(k), lo: 0.62, fam: 'Alegreya' }; };
    function size() { const r = Math.min(2.5, devicePixelRatio || 1); W = o.canvas.clientWidth; H = o.canvas.clientHeight; o.canvas.width = Math.round(W * r); o.canvas.height = Math.round(H * r); g.setTransform(r, 0, 0, r, 0, 0); return r; }
    let R = size(), mark = null;
    ['600 40px "Caveat"', '700 40px "Comfortaa"', '500 40px "Alegreya"', '700 40px "Alegreya"', '500 40px "Alegreya Sans"', '700 40px "Alegreya Sans"'].forEach((f) => document.fonts.load(f));
    // The logo draws itself: lines are traced, solid parts follow. To change the logo, change the file.
    fetch(o.mark).then((r) => r.text()).then((x) => { const d = new DOMParser().parseFromString(x, 'image/svg+xml').documentElement, [vx, vy, vw, vh] = d.getAttribute('viewBox').split(/[ ,]+/).map(Number); mark = { vx, vy, vw, vh, parts: [...d.querySelectorAll('path')].map((p) => ({ p: new Path2D(p.getAttribute('d')), line: +p.getAttribute('stroke-width') || 0, long: p.getTotalLength() })) }; }).catch(() => {});
    function card(c, x, y, w, h, a, t) {
      const m = Math.hypot(W, H) / 2; if (x > W / 2 + m || y > H / 2 + m || x + w < W / 2 - m || y + h < H / 2 - m) return;
      const n = c.now ? { ...c, ...c.now(t) } : c, words = n.words.split('|'), gap = n.quick || n.gap || 0.09;
      const typed = c === CARDS[0] && t < 1.4 ? c.name.slice(0, Math.ceil(part(t, 0.3, 1) * c.name.length)) + (Math.floor(t * 4) % 2 ? '' : '|') : n.name;
      const one = (scene) => Cards.draw(g, { ...lookOf(scene), x, y, w, h, a, name: typed, soft: w > 180, thin: clamp(1 - w / 170) * 0.8, cells: words.map((s, i) => {
        const k = Math.max(n.tick ? n.tick(t, i) : n.ticks && n.ticks[i] ? pop(part(t, n.ticks[i], n.ticks[i] + 0.3)) : 0, i % 3 !== 1 ? pop(part(t, 24.2 + i * 0.06, 24.6 + i * 0.06)) : 0); return { t: s, v: pop(part(t, n.in + i * gap, n.in + 0.35 + i * gap)), f: Math.min(1, k), k }; }) });
      if (c.dress) { // the new picture opens out like a pupil over the old one
        const i = c.dress.filter((d) => t >= d[0]).length - 1, q = i ? ease(part(t, c.dress[i][0], c.dress[i][0] + 0.32)) : 1; if (q < 1) one(c.dress[i - 1][1]);
        g.save(); if (q < 1) { g.beginPath(); g.arc(x + w * FROM[i][0], y + h * FROM[i][1], Math.hypot(w, h) * q * 1.02, 0, 7); g.clip(); } one(c.dress[i][1]); g.restore();
      } else one(c.scene);
      if (c.inside) for (const [i, k] of Object.entries(c.inside)) { const cw = w / 3, q = +i < 4 ? +i : +i + 1, see = part(cw, W * 0.42, W * 0.72); if (see > 0 && t >= c.in + 0.6) card(k, x + (q % 3) * cw + w * 0.008, y + Math.floor(q / 3) * h / 3 + h * 0.008, cw - w * 0.016, h / 3 - h * 0.016, a * see, t); }
    }
    // ---------- what lies on top of the cards ----------
    const pill = (x, y, w, h, fill) => { g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fillStyle = fill; g.fill(); };
    const text = (s, x, y, font, fill, align = 'left') => { g.font = font; g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    const lifted = (f) => { g.save(); g.shadowColor = 'rgba(14,28,24,.35)'; g.shadowBlur = 22 * R; g.shadowOffsetY = 6 * R; f(); g.restore(); };
    const U = () => Math.min(W / 300, H / 380, 1.7);
    function again_(x, y, r, turn, c) { g.save(); g.translate(x, y); g.rotate(turn); g.strokeStyle = c; g.lineWidth = r * 0.26; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(0, 0, r, -2.5, 2.9); g.stroke(); g.beginPath(); g.moveTo(-r * 1.05, -r * 1.15); g.lineTo(-r * 0.86, -r * 0.5); g.lineTo(-r * 0.2, -r * 0.62); g.stroke(); g.restore(); }
    function tap(t) {
      for (const [a, c, i] of TAPS) { const q = part(t, a, a + 0.75); if (q <= 0 || q >= 1) continue; const p = i < 4 ? i : i + 1, x = W / 2 + (p % 3 - 1) * W * NEAR / 3, y = H / 2 + (Math.floor(p / 3) - 1) * H * NEAR / 3 + 26 * U(), r = 17 * U();
        g.globalAlpha = Math.sin(q * Math.PI); g.fillStyle = 'rgba(29,47,39,.42)'; g.strokeStyle = '#fff'; g.lineWidth = 2.5 * U(); g.beginPath(); g.arc(x, y, r * (q < 0.5 ? 1.5 - q : 1), 0, 7); g.fill(); g.stroke(); g.globalAlpha = (1 - q) * (q > 0.45 ? 1 : 0); g.beginPath(); g.arc(x, y, r * (1 + Math.max(0, q - 0.45) * 3.4), 0, 7); g.stroke(); g.globalAlpha = 1; }
    }
    function days(t) {
      const a = Math.min(part(t, 5.8, 6.1), 1 - part(t, 10.45, 10.7)); if (a <= 0) return; const u = U(), d = dayAt(t), n = d + (part(t, DAWN[d], DAWN[d] + ((DAWN[d + 1] || FULL) - DAWN[d]) * 0.7) >= 1 ? 1 : 0);
      if (d) { const q = part(t, DAWN[d] - 0.06, DAWN[d] + 0.34); if (q < 1) { const x = -W * 0.7 + q * W * 2.2, l = g.createLinearGradient(x - W * 0.5, 0, x + W * 0.3, H * 0.2); l.addColorStop(0, 'rgba(255,214,130,0)'); l.addColorStop(0.55, 'rgba(255,226,160,.75)'); l.addColorStop(1, 'rgba(255,240,205,0)'); g.fillStyle = l; g.fillRect(0, 0, W, H); } }
      const h = 44 * u, w = 262 * u, x = (W - w) / 2, y = H - h - 12 * u + (1 - ease(a)) * 40 * u, beat = 1 + 0.05 * Math.sin(part(t, DAWN[d], DAWN[d] + 0.25) * Math.PI), f = (b, z) => b + ' ' + z * u + 'px "Alegreya Sans", sans-serif';
      g.save(); g.globalAlpha = a; g.translate(W / 2, y + h / 2); g.scale(beat, beat); g.translate(-W / 2, -y - h / 2); lifted(() => pill(x, y, w, h, '#1d2f27')); const turn = d + ease(part(t, DAWN[d], DAWN[d] + 0.4)) - 1;
      again_(x + 26 * u, y + h / 2, 7.5 * u, turn * Math.PI * 2, '#7ddba2'); text(DAYS[d], x + 44 * u, y + h / 2 + u, f(700, 19), '#fff8ea'); if (n) text(n === 1 ? '1 day' : n + ' in a row', x + w - 20 * u, y + h / 2 + u, f(700, 18), '#ffd98a', 'right'); g.restore();
      hearts(t, FULL, 7);
    }
    function hearts(t, from, count) { for (let i = 0; i < count; i++) { const q = part(t, from + i * 0.07, from + 1.1 + i * 0.09); if (q > 0 && q < 1) { g.globalAlpha = Math.sin(q * Math.PI); text(i === 3 ? '🌈' : '💚', W * (0.5 + (i - (count - 1) / 2) * 0.115) + Math.sin(q * 5 + i) * 10, H * (0.78 - 0.5 * q - (i % 3) * 0.06), (i === 3 ? 34 : 19 + (i * 7) % 9) * U() + 'px sans-serif', '#000', 'center'); } } g.globalAlpha = 1; }
    function rhythm(t) {
      const a = Math.min(part(t, 11.1, 11.45), 1 - part(t, 13.85, 14.1)); if (a <= 0) return; const u = U(), w = 276 * u, h = 44 * u, x = (W - w) / 2, y = H - h - 12 * u + (1 - ease(a)) * 40 * u, names = ['Daily', 'Weekly', 'Monthly', 'Yearly'], cw = (w - 8 * u) / 4;
      let at = 0; TURNS.forEach((k) => { at += ease(part(t, k[0] - 0.22, k[0] + 0.12)); }); g.save(); g.globalAlpha = a; lifted(() => pill(x, y, w, h, '#fbf8ef')); pill(x + 4 * u + at * cw, y + 4 * u, cw, h - 8 * u, '#2f6b46');
      names.forEach((s, i) => text(s, x + 4 * u + (i + 0.5) * cw, y + h / 2 + u, (Math.abs(at - i) < 0.5 ? 700 : 500) + ' ' + 16.5 * u + 'px "Alegreya Sans", sans-serif', Math.abs(at - i) < 0.5 ? '#fff' : '#44564c', 'center')); g.restore();
    }
    function notes(t) {
      const out = ease(part(t, 16.75, 17.1)); if (t < NOTES[0][0] || out >= 1) return; const u = U(), w = Math.min(278 * u, W * 0.94), h = 60 * u;
      NOTES.forEach(([a, title, when], i) => {
        const q = pop(part(t, a, a + 0.42)); if (part(t, a, a + 0.42) <= 0) return; const buzz = Math.sin(part(t, a + 0.3, a + 0.75) * Math.PI * 6) * (1 - part(t, a + 0.3, a + 0.75)) * 2.4 * u, x = (W - w) / 2 + buzz, y = 12 * u + i * (h + 9 * u) - (1 - q) * (h + 60 * u) - out * H * 0.8;
        lifted(() => { g.beginPath(); g.roundRect(x, y, w, h, 16 * u); g.fillStyle = 'rgba(253,251,244,.97)'; g.fill(); }); const s = 36 * u, cx = x + 12 * u, cy = y + 12 * u;
        g.beginPath(); g.roundRect(cx, cy, s, s, 8 * u); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#d9dccb'; g.lineWidth = u; g.stroke(); g.save(); g.clip(); g.fillStyle = '#d0452f'; g.fillRect(cx, cy, s, s * 0.32); g.restore(); text(['4', '1', '3'][i], cx + s / 2, cy + s * 0.68, '700 ' + 19 * u + 'px "Alegreya Sans", sans-serif', '#1d2f27', 'center');
        text(title, x + 60 * u, y + h * 0.33, '700 ' + 19 * u + 'px "Alegreya Sans", sans-serif', '#1d2f27'); text(when, x + 60 * u, y + h * 0.7, '500 ' + 16 * u + 'px "Alegreya Sans", sans-serif', '#44564c');
      });
    }
    // A hint of what is coming: hearts, and a small sign.
    function dating(t) {
      const a = Math.min(part(t, DATE, DATE + 0.3), 1 - part(t, 23.6, 23.85)); if (a <= 0) return; const u = U(), q = pop(part(t, DATE, DATE + 0.4)), w = 232 * u, h = 46 * u;
      g.save(); g.globalAlpha = a; g.translate(W / 2, H - h / 2 - 12 * u); g.scale(q, q); g.rotate(Math.sin(t * 9) * 0.02 * (1 - part(t, DATE, DATE + 0.9))); lifted(() => pill(-w / 2, -h / 2, w, h, '#c22f63')); const beat = 1 + 0.16 * Math.max(0, Math.sin(t * 8)); text('💘', -w / 2 + 28 * u, u, 21 * beat * u + 'px sans-serif', '#000', 'center'); text('Dating, coming soon', -w / 2 + 48 * u, u, '700 ' + 18.5 * u + 'px "Alegreya Sans", sans-serif', '#fff'); g.restore();
      for (let i = 0; i < 8; i++) { const p = part(t, DATE + 0.1 + i * 0.09, DATE + 1.25 + i * 0.09); if (p > 0 && p < 1) { g.globalAlpha = Math.sin(p * Math.PI) * a; text(i % 3 ? '💗' : '💚', W * (0.12 + 0.108 * i) + Math.sin(p * 5 + i) * 10, H * (0.86 - 0.62 * p - (i % 3) * 0.05), (16 + (i * 7) % 11) * U() + 'px sans-serif', '#000', 'center'); } } g.globalAlpha = 1;
    }
    // The wall of cards becomes the picture in a message, and a friend answers.
    function share(t) {
      if (t < SHARE) return; if (!still || still.width !== o.canvas.width || still.height !== o.canvas.height) { still = document.createElement('canvas'); still.width = o.canvas.width; still.height = o.canvas.height; const was = g; g = still.getContext('2d'); g.setTransform(R, 0, 0, R, 0, 0); wall(SHARE); g = was; }
      const u = U(), q = ease(part(t, SHARE, SHARE + 0.75)), k = W > H ? 0.52 : 0.56, pad = 8 * u, foot = 34 * u, bw = W * k, bh = H * k, tx = W - bw - pad * 2 - 12 * u, ty = 14 * u, a = part(q, 0.35, 1), x = (tx + pad) * q, y = (ty + pad) * q, w = W + (bw - W) * q, h = H + (bh - H) * q;
      g.globalAlpha = 1; g.fillStyle = '#dfe7d6'; g.fillRect(0, 0, W, H); g.globalAlpha = a; lifted(() => { g.beginPath(); g.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2 + foot, 18 * u); g.fillStyle = '#2f6b46'; g.fill(); }); text('My ' + o.year + ' 🌱', x + 6 * u, y + h + pad + foot * 0.42, '700 ' + 17 * u + 'px "Alegreya Sans", sans-serif', '#fff8ea');
      g.globalAlpha = 1; g.save(); g.beginPath(); g.roundRect(x, y, w, h, 12 * u * q); g.clip(); g.drawImage(still, x, y, w, h); g.restore();
      const bub = (from, s, left, by, fill, ink) => { const p = pop(part(t, from, from + 0.35)); if (part(t, from, from + 0.35) <= 0) return; g.font = '500 ' + 18 * u + 'px "Alegreya Sans", sans-serif'; const bw_ = g.measureText(s).width + 30 * u, bh_ = 40 * u, bx = left ? 12 * u : W - 12 * u - bw_; g.save(); g.globalAlpha = Math.min(1, p); g.translate(left ? bx : bx + bw_, by + bh_); g.scale(p, p); g.translate(-(left ? bx : bx + bw_), -by - bh_); lifted(() => { g.beginPath(); g.roundRect(bx, by, bw_, bh_, 18 * u); g.fillStyle = fill; g.fill(); }); text(s, bx + 15 * u, by + bh_ / 2 + u, '500 ' + 18 * u + 'px "Alegreya Sans", sans-serif', ink); g.restore(); };
      const low = ty + bh + pad * 2 + foot + 12 * u; bub(SHARE + 0.85, '🎁 A free background for you', false, low, '#2f6b46', '#fff8ea'); bub(SHARE + 1.45, 'Wow. Making mine now 💚', true, low + 50 * u, '#fbf8ef', '#1d2f27');
    }
    function wall(t) {
      g.setTransform(R, 0, 0, R, 0, 0); g.globalAlpha = 1; g.fillStyle = '#e4eadb'; g.fillRect(0, 0, W, H);
      const c = camera(t), w = W * NEAR * c.z, h = H * NEAR * c.z; g.save(); g.translate(W / 2, H / 2); g.rotate(c.r * Math.PI / 180); g.translate(-W / 2, -H / 2);
      const X = (x) => W / 2 + (x - c.x) * W * NEAR * c.z, Y = (y) => H / 2 + (y - c.y) * H * NEAR * c.z, reach = Math.min(16, Math.ceil(0.62 * Math.hypot(1, Math.max(W, H) / Math.min(W, H) * 0.35) / (c.z * NEAR * PITCH) + 0.6)), cx = Math.round(c.x / PITCH), cy = Math.round(c.y / PITCH);
      const outer = part(t, 0, 0.8); // the neighbours, soft at first
      for (let gy = cy - reach; gy <= cy + reach; gy++) for (let gx = cx - reach; gx <= cx + reach; gx++) {
        const k = CARDS.find((q) => q.at[0] === gx && q.at[1] === gy), x = X(gx * PITCH) - w / 2, y = Y(gy * PITCH) - h / 2; if (k && (k !== CARDS[0])) { card(k, x, y, w, h, outer, t); continue; } if (k) continue;
        const key = scatter(gx, gy), d = Math.hypot(gx, gy), lit = part(t, 24 + d * 0.1, 24.4 + d * 0.1);
        Cards.draw(g, { ...lookOf(key), x, y, w, h, a: outer, name: '', thin: 0.8, cells: Array.from({ length: 8 }, (_, i) => ({ t: '', f: (i * 5 + gx * 3 + gy + 400) % 8 < 5 ? lit : 0, k: (i * 5 + gx * 3 + gy + 400) % 8 < 5 ? lit : 0 })) });
      }
      card(CARDS[0], X(0) - w / 2, Y(0) - h / 2, w, h, 1, t); g.restore();
    }
    function draw(t) {
      if (t < SHARE) { wall(t); tap(t); days(t); rhythm(t); notes(t); dating(t); } else { g.setTransform(R, 0, 0, R, 0, 0); share(t); }
      if (t > END) ending(t);
      const s = CAPTIONS.filter((q) => t >= q[0]).pop()[1].replace('{year}', o.year); if (s !== said) { said = s; o.onCaption(s); }
      if (t >= LENGTH && !ended) { ended = true; o.onEnd(); }
    }
    function ending(t) {
      g.globalAlpha = 0.93 * ease(part(t, END, END + 0.5)); g.fillStyle = '#10261d'; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
      const s = Math.min(W * 0.215, H * 0.24), y = H * 0.6, size_ = Math.min(W * 0.46, H * 0.4);
      if (mark) { const q = ease(part(t, END + 0.15, END + 1.25)), z = size_ / mark.vh; g.save(); g.translate(W / 2 - mark.vw * z / 2, y - s * 0.62 - size_); g.scale(z, z); g.translate(-mark.vx, -mark.vy); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = g.fillStyle = '#7ddba2'; mark.parts.forEach((p) => { if (p.line) { if (q <= 0) return; g.lineWidth = p.line; g.setLineDash([p.long * q, p.long * 2]); g.stroke(p.p); g.setLineDash([]); } else { g.globalAlpha = part(t, END + 1, END + 1.3); g.fill(p.p); g.globalAlpha = 1; } }); g.restore(); } g.textBaseline = 'middle'; g.textAlign = 'left'; const font = '700 ' + s + 'px "Comfortaa", sans-serif'; g.font = font; let x = (W - g.measureText(o.site).width) / 2;
      [...o.site].forEach((l, i) => { const q = pop(part(t, END + 0.75 + i * 0.08, END + 1.15 + i * 0.08)), lw = g.measureText(l).width; if (q > 0) { g.save(); g.globalAlpha = Math.min(1, q); g.translate(x + lw / 2, y - (1 - q) * s * 0.7); g.rotate((1 - q) * (i % 2 ? 0.5 : -0.5)); g.textAlign = 'center'; g.fillStyle = '#fff8ea'; g.fillText(l, 0, 0); g.restore(); } x += lw; });
      const n = Math.min(W * 0.13, s * 0.68), a = ease(part(t, END + 1.45, END + 2)); g.globalAlpha = a; g.textAlign = 'center'; g.font = '600 ' + n + 'px "Caveat", cursive'; g.fillStyle = '#ffd98a'; g.fillText(o.name, W / 2, y + s * 0.95 + (1 - a) * 14);
      for (let i = 0; i < 9; i++) { const q = part(t, END + 1.2 + i * 0.13, END + 3.2 + i * 0.13); if (q > 0 && q < 1) { g.globalAlpha = Math.sin(q * Math.PI) * 0.9; g.font = (16 + (i * 7) % 12) + 'px sans-serif'; g.fillText(i === 4 ? '🌈' : '💚', W * (0.12 + 0.095 * i) + Math.sin(q * 5 + i) * 12, H * (0.86 - 0.62 * q)); } } g.globalAlpha = 1;
    }
    function frame(ts) {
      if (stopped) return; if (!t0) t0 = ts; now = (ts - t0) / 1000; if (W !== o.canvas.clientWidth || H !== o.canvas.clientHeight) R = size();
      if (fetched < queue.length && now > fetched * 0.3) Cards.pic(o.big(queue[fetched++]));
      draw(o.still ? STILLS[Math.min(STILLS.length - 1, Math.floor(now / 3))] : now); if (now < LENGTH + 3) raf = requestAnimationFrame(frame);
    }
    function again() { if (stopped) return; R = size(); draw(o.still ? STILLS[Math.min(STILLS.length - 1, Math.floor(now / 3))] : now); }
    raf = requestAnimationFrame(frame); addEventListener('resize', again);
    return { stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener('resize', again); }, seek(t) { cancelAnimationFrame(raf); stopped = false; now = t; draw(t); } };
  }
  return { start };
})();
