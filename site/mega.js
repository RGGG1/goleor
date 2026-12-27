// The mega grid: a whole plan seen from further out. Pinch, scroll or tap to move through it.
const Mega = (() => {
  let o, cv, g, W = 0, H = 0, on = false, id = null, D = 1, lay = null, old = null, mix = 1, cam = { x: 0, y: 0, s: 1 }, move = null, raf = 0, way = 0, began = false;
  const GAP = 0.012, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), key = (p) => p.join('.');
  const spot = (k) => { const x = k < 4 ? k : k + 1; return [x % 3, Math.floor(x / 3)]; };
  const third = (r, c, q) => { const gx = r.w * GAP, gy = r.h * GAP, w = (r.w - 2 * gx) / 3, h = (r.h - 2 * gy) / 3; return { x: r.x + c * (w + gx), y: r.y + q * (h + gy), w, h }; };
  const has = (n) => !!(n && n.kids && n.kids.some(Boolean));
  const depth = (n) => (has(n) ? 1 + Math.max(...n.kids.map((k) => (k ? depth(k) : 0))) : 0);

  // Where every card goes when the plan is opened out d levels: a card stays in the middle and what is inside it goes around it.
  function layout(d) {
    const m = new Map(), N = Math.pow(3, d), tiles = [], spans = new Map(); // spans: each card that brings in a picture, with all the room it and its insides take up
    (function place(n, path, r, left, cx, cy, from) {
      const c = o.card(id, path), q = Math.pow(3, left - 1); if (c.own) { from = key(path); spans.set(from, { r, c, root: !path.length, round: r.w * 0.012 }); }
      const tile = (e, x, y, size) => { e.c0 = c; tiles.push({ e, x, y, size, look: c.look, from, kept: e.empty == null && !c.chose }); return e; };
      if (left > 0 && has(n)) {
        m.set(key(path), tile({ path, r: third(r, 1, 1), c }, cx + q, cy + q, q));
        n.kids.forEach((k, i) => { const [u, v] = spot(i), t = third(r, u, v); if (k) place(k, [...path, i], t, left - 1, cx + u * q, cy + v * q, from); else m.set(key([...path, i]), tile({ path, empty: i, r: t }, cx + u * q, cy + v * q, q)); });
      } else m.set(key(path), tile({ path, r, c }, cx, cy, q * 3));
    })(o.root(id), [], { x: 0, y: 0, w: W, h: H }, d, 0, 0, '');
    m.blocks = blocks(tiles, N, spans); return m;
  }
  // Neighbours with the same picture share it as one big picture, in square blocks (2 by 2, 3 by 3 and so on) that can start anywhere.
  // The biggest squares are taken first; a card that fits in none shows the picture by itself.
  // A picture that cards only take from the one above them never repeats: if squares would split it up, it runs once behind them all instead.
  function blocks(tiles, N, spans) {
    const wide = new Set();
    for (;;) {
      const out = squares(tiles, N, spans, wide), at = new Map(), was = wide.size;
      tiles.forEach((t) => { if (!t.kept || wide.has(t.from)) return; if (!at.has(t.from)) at.set(t.from, t.e.from); else if (at.get(t.from) !== t.e.from) wide.add(t.from); });
      if (wide.size === was) return out;
    }
  }
  function squares(tiles, N, spans, wide) {
    const ids = new Map(), look = new Int32Array(N * N), own = new Int32Array(N * N), run = new Int32Array(N * N), out = new Map(); let left = N * N;
    spans.forEach((e, k) => { if (wide.has(k)) out.set('span/' + e.c.look + '/' + k, e); });
    tiles.forEach((t, i) => { const w = wide.has(t.from); if (w) { t.e.from = spans.get(t.from); left -= t.size * t.size; } if (!ids.has(t.look)) ids.set(t.look, ids.size + 1); const v = w ? 0 : ids.get(t.look); for (let y = t.y; y < t.y + t.size; y++) for (let x = t.x; x < t.x + t.size; x++) { look[y * N + x] = v; own[y * N + x] = i; } });
    const whole = (x, y, n) => { // no card may be cut in two
      for (let i = 0; i < n; i++) { const a = tiles[own[(y + i) * N + x]], b = tiles[own[(y + i) * N + x + n - 1]], c = tiles[own[y * N + x + i]], e = tiles[own[(y + n - 1) * N + x + i]]; if (a.x < x || b.x + b.size > x + n || c.y < y || e.y + e.size > y + n) return false; } return true;
    };
    const take = (x, y, n) => {
      const a = tiles[own[y * N + x]].e, one = tiles[own[y * N + x]].size === n, b = tiles[own[(y + n - 1) * N + x + n - 1]].e, r = { x: a.r.x, y: a.r.y, w: b.r.x + b.r.w - a.r.x, h: b.r.y + b.r.h - a.r.y }, k = [look[y * N + x], x / N, y / N, n / N].join('/'), e = { r, c: a.c0, root: n === N, round: a.r.w * 0.022 };
      if (!one || a.empty == null) out.set(tiles[own[y * N + x]].look + k.slice(k.indexOf('/')), e); for (let v = y; v < y + n; v++) for (let u = x; u < x + n; u++) { tiles[own[v * N + u]].e.from = e; look[v * N + u] = 0; } left -= n * n;
    };
    for (let n = N; n > 0 && left; n--) {
      if (N > 81 && n > 9 && n % 9) continue; // very deep plans: skip sizes nobody could tell apart
      let max = 0; // run: the biggest one-picture square whose top left corner is here
      for (let y = N - 1; y >= 0; y--) for (let x = N - 1; x >= 0; x--) { const i = y * N + x, v = look[i]; let k = 0; if (v) { k = 1; if (x < N - 1 && y < N - 1 && look[i + 1] === v && look[i + N] === v && look[i + N + 1] === v) k = 1 + Math.min(run[i + 1], run[i + N], run[i + N + 1]); } run[i] = k; if (k > max) max = k; }
      if (max < n) { n = max + 1; continue; }
      const step = Math.pow(3, Math.floor(Math.log(n) / Math.log(3) + 1e-9)); // blocks that line up with whole cards come first
      for (const s of step > 1 ? [step, 1] : [1]) for (let y = 0; y + n <= N; y += s) for (let x = 0; x + n <= N; x += s) {
        const i = y * N + x, j = i + (n - 1) * N; if (run[i] >= n && look[i] && look[i + n - 1] && look[j] && look[j + n - 1] && whole(x, y, n)) take(x, y, n); // squares of one size can only overlap at a corner
      }
    }
    return out;
  }
  // Where a card would sit in another layout that does not show it: inside its square on the nearest card above it.
  function within(m, path) { for (let q = path.length - 1; q >= 0; q--) { const e = m.get(key(path.slice(0, q))); if (e && e.c) { let r = e.r; for (let j = q; j < path.length; j++) r = third(r, ...spot(path[j])); return r; } } return { x: W / 3, y: H / 3, w: W / 3, h: H / 3 }; }
  const full = () => ({ x: 0, y: 0, s: 1 }), onto = (r) => { const s = W / r.w; return { x: r.x, y: r.y - (H / s - r.h) / 2, s }; };

  // The same place the picture has when a card is open, where it also runs behind the header and footer. This keeps it still as a card opens or closes.
  const screen = (r) => { const q = r.w / W, b = o.bleed(); return { x: r.x, w: r.w, y: r.y + r.h / 2 - (H / 2 + b.top) * q, h: b.height * q }; };

  // Where a shared picture runs: across its cards from far out. Closer in, where only a sliver of it would show, it fills the view instead.
  const region = (e, look) => { const r = e.root ? screen(e.r) : e.r, t = ease(clamp((e.r.w / look.w - 1.5) / 1.4, 0, 1)); return t ? blend(r, screen(look), t) : r; };

  function paint(ctx, w, h, view, extra) {
    const s = view.s, X = (x) => (x - view.x) * s, Y = (y) => (y - view.y) * s, far = clamp(1 - (W / Math.pow(3, D)) * s / 260, 0, 1) * 0.6;
    const look = { x: view.x, y: view.y, w: w / s, h: h / s }, at = (r) => ({ x: X(r.x), y: Y(r.y), w: r.w * s, h: r.h * s });
    const behind = (e, a) => {
      const b = at(e.r); if (a <= 0.01 || b.x > w || b.y > h || b.x + b.w < 0 || b.y + b.h < 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, e.root ? 0 : e.round * s); ctx.clip(); ctx.fillStyle = e.c.ground; ctx.fillRect(b.x, b.y, b.w, b.h); Cards.spread(ctx, e.c, at(region(e, look))); ctx.restore();
    };
    if (old) old.blocks.forEach((e) => behind(e, 1)); // the new ones fade in over these
    lay.blocks.forEach((e, k) => behind(e, old && !old.blocks.has(k) ? mix : 1));
    const one = (e, r, a) => {
      const x = X(r.x), y = Y(r.y), cw = r.w * s, ch = r.h * s; if (x > w || y > h || x + cw < 0 || y + ch < 0) return;
      if (!e.c) { ctx.globalAlpha = a * 0.34; ctx.beginPath(); ctx.roundRect(x, y, cw, ch, cw * 0.022); ctx.fillStyle = '#fbf8ef'; ctx.fill(); ctx.globalAlpha = 1; return; }
      // Up close, a card's share of the picture grows into the whole of it, which is what it shows once open.
      const near = ease(clamp((r.w * view.s / view.w - 0.6) / 0.36, 0, 1)), home = e.from;
      Cards.draw(ctx, { ...e.c, ...extra, x, y, w: cw, h: ch, a, thin: far, label: e.c.only ? clamp((0.95 - r.w * view.s / view.w) / 0.3, 0, 1) * (1 - 0.6 * clamp((cw * W / view.w - 60) / 60, 0, 1)) : clamp((72 - cw * W / view.w) / 24, 0, 1), bare: !near, over: near ? at(blend(region(home, look), screen(r), near)) : null });
    };
    if (old) old.forEach((e, k) => { if (!lay.has(k)) { const to = within(lay, k ? k.split('.').map(Number) : []); one(e, blend(e.r, to, mix), 1 - mix); } });
    [...lay].reverse().forEach(([k, e]) => { let r = e.r, a = 1; if (old) { const was = old.get(k); r = blend(was ? was.r : within(old, k.split('.').map(Number)), r, mix); a = was ? 1 : Math.min(1, mix * 2.4); } one(e, r, a); });
  }
  const blend = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });
  function draw() {
    if (!on) return; const r = Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
    g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, W, H); paint(g, W, H, { ...cam, w: W });
  }
  const later = () => { if (!raf) raf = requestAnimationFrame(step); };
  function step(ts) {
    raf = 0; if (!on) return;
    if (move) {
      if (!move.t0) move.t0 = ts; const q = o.calm() ? 1 : clamp((ts - move.t0) / move.ms, 0, 1), t = ease(q), { a, b } = move;
      if (b) { // zoom by the same factor each moment, keeping the way straight
        const s = a.s * Math.pow(b.s / a.s, t), u = Math.abs(b.s / a.s - 1) < 0.02 ? t : (1 / a.s - 1 / s) / (1 / a.s - 1 / b.s); cam = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, s };
      }
      if (old) mix = t;
      if (q >= 1) { const f = move.done; move = null; old = null; mix = 1; draw(); if (f) f(); else o.changed(); return; }
      later();
    }
    draw();
  }
  function fly(b, ms, done) { move = { a: { ...cam }, b, ms, done }; later(); }
  function size() { W = cv.clientWidth; H = cv.clientHeight; }
  const deepest = () => Math.max(1, Math.min(6, depth(o.root(id))));

  // ---------- one step further out ----------
  // The room a card and everything inside it takes up.
  const room = (path) => path.reduce((r, k) => third(r, ...spot(k)), { x: 0, y: 0, w: W, h: H });
  const node = (path) => path.reduce((n, k) => n && n.kids && n.kids[k], o.root(id));
  // The smallest group around the middle of the screen that is at least this wide.
  function around(wide) {
    const at = (v, size) => clamp(v, size * 0.001, size * 0.999), cx = at(cam.x + W / cam.s / 2, W), cy = at(cam.y + H / cam.s / 2, H); let path = [], r = room([]);
    while (path.length < D - 1 && r.w / 3 >= wide) {
      const c = clamp(Math.floor((cx - r.x) / r.w * 3), 0, 2), q = clamp(Math.floor((cy - r.y) / r.h * 3), 0, 2), i = q * 3 + c, next = [...path, i < 4 ? i : i - 1];
      if (i === 4 || !has(node(next))) break; path = next; r = room(path);
    }
    return path;
  }
  const show = (path, ms) => fly(path.length ? onto(room(path)) : full(), ms);
  const goal = () => (move && move.b ? move.b : cam), whole = () => goal().s < 1.02;
  function out() { if (whole()) { if (D >= deepest()) return false; level(D + 1); return true; } show(around(W / goal().s * 1.15), 620); o.changed(); return true; }
  // Where the view is, or is heading, so that zooming in can come back the same way.
  const state = () => { const c = cam; cam = goal(); const to = whole() ? [] : around(W / cam.s * 0.8); cam = c; return { d: D, to }; };
  // One step closer, when there is no way back to follow: fold the plan up a level, then open the card in the middle.
  function into() { if (whole() && D > 1) { level(D - 1); return; } const c = cam; cam = goal(); const e = hit(W / 2, H / 2) || lay.get(''); cam = c; if (e) enter(e); }

  // from: the card we are leaving (its picture shrinks into place), or null to fade straight in. to: the group to stop at, or null for the whole plan
  function open(plan, d, from, hold, to) {
    id = plan; on = true; cv.hidden = false; size(); move = null; old = null; mix = 1; D = clamp(d, 1, deepest()); lay = layout(D); const e = from && (lay.get(key(from)) || { r: within(lay, from) });
    if (e) { cam = onto(e.r); if (!hold) show((to || []).slice(0, D - 1), 620); } else cam = full(); draw(); o.changed();
  }
  function close() { on = false; cv.hidden = true; move = null; cancelAnimationFrame(raf); raf = 0; }
  function level(d, ms = 760, to = []) { d = clamp(d, 1, deepest()); if (d === D && !to.length && Math.abs(cam.s - 1) < 0.01) return; if (d !== D) { old = lay; mix = 0; D = d; lay = layout(D); } show(to.slice(0, D - 1), ms); o.changed(); }
  function refresh() { if (!on) return; if (!o.root(id)) return; size(); D = clamp(D, 1, deepest()); lay = layout(D); if (!move) cam = tidy(cam); later(); }

  const tidy = (c) => { const s = clamp(c.s, 1, Math.pow(3, D) * 1.05); return { s, x: clamp(c.x, 0, W - W / s), y: clamp(c.y, 0, H - H / s) }; };
  function hit(x, y) { const wx = cam.x + x / cam.s, wy = cam.y + y / cam.s; for (const e of lay.values()) if (wx >= e.r.x && wx <= e.r.x + e.r.w && wy >= e.r.y && wy <= e.r.y + e.r.h) return e; return null; }
  function enter(e) { fly(onto(e.r), Math.abs(Math.log(W / e.r.w / cam.s)) < 0.12 ? 160 : 520, () => o.enter(id, e.path, e.empty)); }

  // Zoom about a point on the screen. Further out than the whole grid opens the next level.
  function zoom(x, y, k) {
    if (!move && cam.s < 1.02) began = true; else if (cam.s > 1.6) began = false; // set out from the whole plan
    if (move && (move.done || old)) return; if (move) { move = null; old = null; mix = 1; }
    if (Math.abs(k - 1) > 0.002) way = k - 1;
    const s = clamp(cam.s * k, 0.55, Math.pow(3, D) * 1.6), wx = cam.x + x / cam.s, wy = cam.y + y / cam.s; cam = { s, x: wx - x / s, y: wy - y / s };
    if (s <= 1.001) { cam.x = (W - W / s) / 2; cam.y = (H - H / s) / 2; }
    if (s < 0.74 && k < 1 && D < deepest()) { level(D + 1); return true; }
    // Opening the fingers on the main card folds the plan back up, one level at a time.
    if (began && k > 1 && s > 1.3 && D > 1) { const e = hit(x, y); if (e && !e.path.length && e.empty == null) { level(D - 1); return true; } }
    later(); return false;
  }
  function pan(dx, dy) { if (move) return; const c = { s: cam.s, x: cam.x - dx / cam.s, y: cam.y - dy / cam.s }, s = c.s; if (s > 1) { c.x = clamp(c.x, 0, W - W / s); c.y = clamp(c.y, 0, H - H / s); cam = c; later(); } }
  // After the fingers lift: open the card that nearly fills the screen, or tidy the edges.
  function rest() {
    if (move) return; const e = hit(W / 2, H / 2), fills = e && e.c ? e.r.w * cam.s / W : 0;
    if (fills > (way < 0 ? 0.94 : 0.6)) { enter(e); return; }
    if (way < 0) { show(around(W / cam.s * 0.8), 420); o.changed(); return; } // zooming out always comes to rest on a whole group
    const t = tidy(cam); if (Math.abs(t.s - cam.s) > 0.002 || Math.abs(t.x - cam.x) > 0.5 || Math.abs(t.y - cam.y) > 0.5) fly(t, 260);
  }
  return {
    init(x) { o = x; cv = x.canvas; g = cv.getContext('2d'); Cards.onPicture(later); }, card: (i, p) => o.card(i, p), hit_: (p) => lay.get(key(p)), open, close, level, refresh, zoom, pan, rest, hit, enter, redraw: later,
    get on() { return on; }, get depth() { return D; }, get deepest() { return deepest(); }, get moving() { return !!move; }, get whole() { return whole(); }, get last() { return whole() && D >= deepest(); }, out, into, state,
    // the same view, drawn to fill a picture of another shape
    picture(ctx, w, h, extra) { const k = Math.min(w / W, h / H), v = { s: cam.s * k, w: W * k, x: cam.x - (w / k - W) / 2 / cam.s, y: cam.y - (h / k - H) / 2 / cam.s }; paint(ctx, w, h, v, extra); },
    pictures(extra) { const k = extra; return [...lay.blocks.values()].map((e) => (e.r.w * cam.s * k > 230 ? e.c.big : e.c.small)); },
  };
})();
