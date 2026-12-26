// The short film shown on a first visit: one word, eight around it, and each of those opening into its own card, again and again.
const Intro = (() => {
  const LENGTH = 17.5;
  const CAPTIONS = [[0, 'Start with one thing you want.'], [2.5, 'Put eight things around it.'], [6.4, 'Each one opens into its own card.'], [10.8, 'And again, as deep as you like.'], [14, 'Tick things off and watch your life fill up.']];
  // word, scene, the eight words inside it
  const AREAS = [
    ['Health', 'savanna', 'Run 5k|Sleep by 11|Cook more|Dentist|Stretch|Swim|Less sugar|Walk'],
    ['Travel', 'santorini', 'See Japan|Night train|Pack light|New sea|Kerry Way|Learn Greek|Take Mum|Print photos'],
    ['Home', 'aurora', 'Fix gate|Potatoes|Own less|Paint hall|Flowers|Lamp|Shelves|Stove'],
    ['Money', 'gold', 'Save 5,000|Clear card|Pension|Sell bike|Budget|Will|No-spend May|Raise'],
    ['People', 'cafe', 'Call Mum|Date night|Letters|Neighbours|Family photo|Host dinner|Forgive|Volunteer'],
    ['Mind', 'ink', 'Read 12|Journal|Say no|Meditate|Phone away|Slow Sunday|Therapy|Rest'],
    ['Work', 'newyork', 'Side project|Mentor|Two talks|Holidays|Finish by 5|Delegate|New role|Thank you'],
    ['Play', 'havana', 'Surf|Five songs|Quilt|Games night|Fly a kite|Dance|Paint|Ten recipes'],
  ];
  const clamp = (x) => Math.max(0, Math.min(1, x)), part = (t, a, b) => clamp((t - a) / (b - a));
  const soft = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3);
  const pop = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2));
  const SPOTS = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]];

  // o: canvas, year, scenes {key: {k: centre colour, d: dark, c: ground colour}}, order [scene keys], big (picture for the first card), small(key) => address, still, onCaption, onEnd
  function start(o) {
    const g = o.canvas.getContext('2d'), pics = new Map(); let W = 0, H = 0, raf = 0, t0 = 0, now = 0, said = '', ended = false, stopped = false;
    const load = (k, u) => { if (!pics.has(k)) { const i = new Image(); i.src = u; pics.set(k, i); } };
    load('*', o.big); AREAS.forEach((a) => load(a[1], o.small(a[1]))); o.order.forEach((k) => load(k, o.small(k)));
    const sceneAt = (x, y) => { if (!x && !y) return 'hills'; if (Math.abs(x) < 2 && Math.abs(y) < 2) return AREAS[SPOTS.findIndex((s) => s[0] === x && s[1] === y)][1]; return o.order[(((x * 7 + y * 11) % o.order.length) + o.order.length) % o.order.length]; };
    function size() { const r = Math.min(3, devicePixelRatio || 1); W = o.canvas.clientWidth; H = o.canvas.clientHeight; o.canvas.width = W * r; o.canvas.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); }
    const box = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.min(r, w / 3, h / 3)); };
    function picture(key, x, y, w, h) {
      const p = pics.get(key), i = p && p.complete && p.naturalWidth ? p : pics.get(key === '*' ? 'hills' : key); if (!i || !i.complete || !i.naturalWidth) return;
      const k = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / k, sh = h / k; g.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) * 0.6, sw, sh, x, y, w, h);
    }
    function word(text, x, y, w, size, ink, bold) {
      if (size < 4) return; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
      const f = () => { g.font = (bold ? 700 : 500) + ' ' + size + 'px "Alegreya", Georgia, serif'; }; f();
      const ls = g.measureText(text).width > w && text.includes(' ') ? [text.slice(0, text.lastIndexOf(' ')), text.slice(text.lastIndexOf(' ') + 1)] : [text], m = Math.max(...ls.map((l) => g.measureText(l).width)); if (m > w) { size *= w / m; f(); }
      ls.forEach((l, i) => g.fillText(l, x, y + (i - (ls.length - 1) / 2) * size * 1.08));
    }
    // One card. show(i) is how far each outer square has arrived; tick(i) how far it is ticked.
    function card(key, name, words, x, y, w, h, a, show, tick) {
      if (a <= 0 || x > W || y > H || x + w < 0 || y + h < 0) return;
      const s = o.scenes[key], dark = s.d, veil = dark ? '9,21,37' : '251,248,239', ink = dark ? '#fdf4de' : '#1d2f27', gap = w * 0.01, cw = (w - 4 * gap) / 3, ch = (h - 4 * gap) / 3;
      g.save(); g.globalAlpha = a; box(x, y, w, h, w * 0.035); g.clip(); g.fillStyle = s.c; g.fillRect(x, y, w, h); picture(name === o.year ? '*' : key, x, y, w, h);
      for (let i = 0; i < 9; i++) {
        const j = i < 4 ? i : i - 1, mid = i === 4, v = mid ? 1 : show(j); if (v <= 0) continue;
        const cx = x + gap + (i % 3) * (cw + gap) + cw / 2, cy = y + gap + Math.floor(i / 3) * (ch + gap) + ch / 2, z = mid ? 1 : 0.6 + 0.4 * v, k = mid ? 0 : tick(j);
        g.globalAlpha = a * Math.min(1, v); box(cx - cw * z / 2, cy - ch * z / 2, cw * z, ch * z, w * 0.014); g.fillStyle = mid ? s.k : 'rgba(' + veil + ',' + (0.76 - 0.34 * k) * (1 - 0.72 * far) + ')'; g.fill();
        if (cw > 11) word(mid ? name : words[j] || '', cx, cy, cw * 0.86, Math.min(cw * (mid ? 0.23 : 0.18), ch * 0.26) * z, mid ? '#fff8ea' : ink, mid);
        if (k > 0) { const r = Math.max(1.6, Math.min(cw, ch) * 0.13) * pop(k), px = cx + cw / 2 - Math.max(3, cw * 0.17), py = cy - ch / 2 + Math.max(3, cw * 0.17); g.beginPath(); g.arc(px, py, r, 0, 7); g.fillStyle = '#2f8a4e'; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = '#fff'; g.stroke(); if (r > 3) { g.beginPath(); g.moveTo(px - r * 0.45, py); g.lineTo(px - r * 0.1, py + r * 0.38); g.lineTo(px + r * 0.48, py - r * 0.35); g.stroke(); } }
      }
      g.restore();
    }
    let far = 0; // how far the picture has pulled back: the mist thins so the scenes show
    const all = () => 1;
    function draw(t) {
      g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      const one = soft(part(t, 6.6, 9.6)), two = soft(part(t, 10.8, 13.8)), z = Math.pow(1 / 3.12, one) * Math.pow(1 / 3, two), w = W * z, h = H * z, X = W / 2, Y = H / 2, pad = 1.035; far = two;
      const place = (gx, gy, k) => [X + gx * w * pad - w * k / 2, Y + gy * h * pad - h * k / 2, w * k, h * k];
      const near = (gx, gy) => Math.max(Math.abs(gx), Math.abs(gy)), wave = (gx, gy) => 14 + Math.hypot(gx, gy) * 0.3;
      if (two > 0) for (let gy = -4; gy <= 4; gy++) for (let gx = -4; gx <= 4; gx++) {
        const d = near(gx, gy); if (d < 2) continue; const q = out(part(two, 0.04 * d, 0.7 + 0.075 * d)), fx = gx / 3 + (gx - gx / 3) * q, fy = gy / 3 + (gy - gy / 3) * q;
        card(sceneAt(gx, gy), '', [], ...place(fx, fy, 0.34 + 0.66 * q), Math.min(1, q * 2.2), all, (i) => part(t, wave(gx, gy) + i * 0.05, wave(gx, gy) + 0.4 + i * 0.05) * ((i * 5 + gx * 3 + gy + 40) % 8 < 5));
      }
      if (one > 0) SPOTS.forEach(([gx, gy], n) => {
        const q = out(part(one, 0.03 * n, 0.72 + 0.035 * n)), A = AREAS[n];
        card(A[1], A[0], A[2].split('|'), ...place(gx / 3 + gx * (2 / 3) * q, gy / 3 + gy * (2 / 3) * q, 0.33 + 0.67 * q), Math.min(1, q * 3), (i) => part(q, 0.45 + i * 0.05, 0.7 + i * 0.05), (i) => part(t, wave(gx, gy) + i * 0.07, wave(gx, gy) + 0.4 + i * 0.07) * ((i * 3 + n) % 8 < 5));
      });
      const typed = o.year.slice(0, Math.ceil(part(t, 0.7, 1.7) * o.year.length));
      card('hills', o.year, AREAS.map((a) => a[0]), ...place(0, 0, 1), 1, (i) => pop(part(t, 2.6 + i * 0.4, 3.1 + i * 0.4)), (i) => part(t, 14 + i * 0.07, 14.4 + i * 0.07) * (i % 3 !== 1));
      if (t < 1.7) { const cw = W / 3, ch = H / 3; g.fillStyle = o.scenes.hills.k; g.fillRect(cw * 1.05, ch * 1.05, cw * 0.9, ch * 0.9); word(typed + (Math.floor(t * 2.4) % 2 ? '' : '|'), X, Y, cw * 0.86, Math.min(cw * 0.23, ch * 0.26), '#fff8ea', true); }
      const c = CAPTIONS.filter((x) => t >= x[0]).pop()[1]; if (c !== said) { said = c; o.onCaption(c); }
      if (t >= LENGTH && !ended) { ended = true; o.onEnd(); }
    }
    const STILLS = [2.4, 6.2, 10.4, 13.9, LENGTH]; // for people who ask for less motion: five pictures, no movement
    function frame(ts) { if (stopped) return; if (!t0) t0 = ts; now = (ts - t0) / 1000; if (W !== o.canvas.clientWidth || H !== o.canvas.clientHeight) size(); draw(o.still ? STILLS[Math.min(4, Math.floor(now / 2.6))] : Math.min(now, LENGTH)); if (!ended) raf = requestAnimationFrame(frame); }
    function again() { if (stopped) return; size(); draw(o.still ? LENGTH : Math.min(now, LENGTH)); }
    size(); raf = requestAnimationFrame(frame); addEventListener('resize', again);
    return { stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener('resize', again); }, seek(t) { cancelAnimationFrame(raf); now = t; draw(t); } };
  }
  return { start };
})();
