// The mega grid: a whole plan seen from further out. Pinch, scroll or tap to move through it.
const Mega = (() => {
  let o, cv, g, W = 0, H = 0, on = false, id = null, D = 1, lay = null, old = null, mix = 1, cam = { x: 0, y: 0, s: 1 }, move = null, raf = 0, way = 0;
  const GAP = 0.012, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), key = (p) => p.join('.');
  const spot = (k) => { const x = k < 4 ? k : k + 1; return [x % 3, Math.floor(x / 3)]; };
  const third = (r, c, q) => { const gx = r.w * GAP, gy = r.h * GAP, w = (r.w - 2 * gx) / 3, h = (r.h - 2 * gy) / 3; return { x: r.x + c * (w + gx), y: r.y + q * (h + gy), w, h }; };
  const has = (n) => !!(n && n.kids && n.kids.some(Boolean));
  const depth = (n) => (has(n) ? 1 + Math.max(...n.kids.map((k) => (k ? depth(k) : 0))) : 0);

  // Where every card goes when the plan is opened out d levels: a card stays in the middle and what is inside it goes around it.
  function layout(d) {
    const m = new Map(); m.groups = new Map();
    // A picture belongs to the card that chose it and runs once behind that card and everything inside it, until a card with a picture of its own.
    (function place(n, path, r, left, from) {
      const c = o.card(id, path); if (c.own) { from = key(path); m.groups.set(from, { r, c, root: !path.length }); }
      if (left > 0 && has(n)) { m.set(key(path), { path, r: third(r, 1, 1), c, from }); n.kids.forEach((k, i) => { const t = third(r, ...spot(i)); if (k) place(k, [...path, i], t, left - 1, from); else m.set(key([...path, i]), { path, empty: i, r: t }); }); }
      else m.set(key(path), { path, r, c, from });
    })(o.root(id), [], { x: 0, y: 0, w: W, h: H }, d, '');
    return m;
  }
  // Where a card would sit in another layout that does not show it: inside its square on the nearest card above it.
  function within(m, path) { for (let q = path.length - 1; q >= 0; q--) { const e = m.get(key(path.slice(0, q))); if (e && e.c) { let r = e.r; for (let j = q; j < path.length; j++) r = third(r, ...spot(path[j])); return r; } } return { x: W / 3, y: H / 3, w: W / 3, h: H / 3 }; }
  const full = () => ({ x: 0, y: 0, s: 1 }), onto = (r) => { const s = W / r.w; return { x: r.x, y: r.y - (H / s - r.h) / 2, s }; };

  // The same place the picture has when a card is open, where it also runs behind the header and footer. This keeps it still as a card opens or closes.
  const screen = (r) => { const q = r.w / W, b = o.bleed(); return { x: r.x, w: r.w, y: r.y + r.h / 2 - (H / 2 + b.top) * q, h: b.height * q }; };

  function paint(ctx, w, h, view, extra) {
    const s = view.s, X = (x) => (x - view.x) * s, Y = (y) => (y - view.y) * s, far = clamp(1 - (W / Math.pow(3, D)) * s / 260, 0, 1) * 0.6;
    const at = (r) => ({ x: X(r.x), y: Y(r.y), w: r.w * s, h: r.h * s });
    const behind = (e, a) => {
      const b = at(e.r); if (a <= 0.01 || b.x > w || b.y > h || b.x + b.w < 0 || b.y + b.h < 0) return;
      ctx.save(); ctx.globalAlpha = a; ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, e.root ? 0 : b.w * 0.012); ctx.clip(); ctx.fillStyle = e.c.ground; ctx.fillRect(b.x, b.y, b.w, b.h); Cards.spread(ctx, e.c, at(e.root ? screen(e.r) : e.r)); ctx.restore();
    };
    if (old) old.groups.forEach((e, k) => { if (!lay.groups.has(k)) behind(e, 1 - mix); });
    lay.groups.forEach((e, k) => behind(e, old && !old.groups.has(k) ? mix : 1));
    const one = (e, r, a, m) => {
      const x = X(r.x), y = Y(r.y), cw = r.w * s, ch = r.h * s; if (x > w || y > h || x + cw < 0 || y + ch < 0) return;
      if (!e.c) { ctx.globalAlpha = a * 0.34; ctx.beginPath(); ctx.roundRect(x, y, cw, ch, cw * 0.022); ctx.fillStyle = '#fbf8ef'; ctx.fill(); ctx.globalAlpha = 1; return; }
      // Up close, a card's share of the picture grows into the whole of it, which is what it shows once open.
      const near = ease(clamp((r.w * view.s / view.w - 0.6) / 0.36, 0, 1)), home = m.groups.get(e.from);
      Cards.draw(ctx, { ...e.c, ...extra, x, y, w: cw, h: ch, a, thin: far, bare: !near, over: near ? at(blend(home.root ? screen(home.r) : home.r, screen(r), near)) : null });
    };
    if (old) old.forEach((e, k) => { if (!lay.has(k)) { const to = within(lay, k ? k.split('.').map(Number) : []); one(e, blend(e.r, to, mix), 1 - mix, old); } });
    [...lay].reverse().forEach(([k, e]) => { let r = e.r, a = 1; if (old) { const was = old.get(k); r = blend(was ? was.r : within(old, k.split('.').map(Number)), r, mix); a = was ? 1 : Math.min(1, mix * 2.4); } one(e, r, a, lay); });
  }
  const blend = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, w: a.w + (b.w - a.w) * t, h: a.h + (b.h - a.h) * t });
  function draw() {
    if (!on) return; const r = Math.min(2.5, devicePixelRatio || 1); if (cv.width !== Math.round(W * r) || cv.height !== Math.round(H * r)) { cv.width = Math.round(W * r); cv.height = Math.round(H * r); }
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

  // from: the card we are leaving (its picture shrinks into place), or null to fade straight in
  function open(plan, d, from, hold) {
    id = plan; on = true; cv.hidden = false; size(); move = null; old = null; mix = 1; D = clamp(d, 1, deepest()); lay = layout(D); const e = from && lay.get(key(from));
    if (e) { cam = onto(e.r); if (!hold) fly(full(), 620); } else cam = full(); draw(); o.changed();
  }
  function close() { on = false; cv.hidden = true; move = null; cancelAnimationFrame(raf); raf = 0; }
  function level(d, ms = 760) { d = clamp(d, 1, deepest()); if (d === D && Math.abs(cam.s - 1) < 0.01) return; if (d !== D) { old = lay; mix = 0; D = d; lay = layout(D); } fly(full(), ms); o.changed(); }
  function refresh() { if (!on) return; if (!o.root(id)) return; size(); D = clamp(D, 1, deepest()); lay = layout(D); if (!move) cam = tidy(cam); later(); }

  const tidy = (c) => { const s = clamp(c.s, 1, Math.pow(3, D) * 1.05); return { s, x: clamp(c.x, 0, W - W / s), y: clamp(c.y, 0, H - H / s) }; };
  function hit(x, y) { const wx = cam.x + x / cam.s, wy = cam.y + y / cam.s; for (const e of lay.values()) if (wx >= e.r.x && wx <= e.r.x + e.r.w && wy >= e.r.y && wy <= e.r.y + e.r.h) return e; return null; }
  function enter(e) { fly(onto(e.r), Math.abs(Math.log(W / e.r.w / cam.s)) < 0.12 ? 160 : 520, () => o.enter(id, e.path, e.empty)); }

  // Zoom about a point on the screen. Further out than the whole grid opens the next level.
  function zoom(x, y, k) {
    if (move && (move.done || old)) return; if (move) { move = null; old = null; mix = 1; }
    if (Math.abs(k - 1) > 0.002) way = k - 1;
    const s = clamp(cam.s * k, 0.55, Math.pow(3, D) * 1.6), wx = cam.x + x / cam.s, wy = cam.y + y / cam.s; cam = { s, x: wx - x / s, y: wy - y / s };
    if (s <= 1.001) { cam.x = (W - W / s) / 2; cam.y = (H - H / s) / 2; }
    if (s < 0.74 && k < 1 && D < deepest()) { level(D + 1); return true; }
    later(); return false;
  }
  function pan(dx, dy) { if (move) return; const c = { s: cam.s, x: cam.x - dx / cam.s, y: cam.y - dy / cam.s }, s = c.s; if (s > 1) { c.x = clamp(c.x, 0, W - W / s); c.y = clamp(c.y, 0, H - H / s); cam = c; later(); } }
  // After the fingers lift: open the card that nearly fills the screen, or tidy the edges.
  function rest() {
    if (move) return; const e = hit(W / 2, H / 2), fills = e && e.c ? e.r.w * cam.s / W : 0;
    if (fills > (way < 0 ? 0.94 : 0.6)) { enter(e); return; }
    if (way < 0 && (fills > 0.5 || cam.s < 1.3)) { fly(full(), 420); return; }
    const t = tidy(cam); if (Math.abs(t.s - cam.s) > 0.002 || Math.abs(t.x - cam.x) > 0.5 || Math.abs(t.y - cam.y) > 0.5) fly(t, 260);
  }
  return {
    init(x) { o = x; cv = x.canvas; g = cv.getContext('2d'); Cards.onPicture(later); }, card: (i, p) => o.card(i, p), hit_: (p) => lay.get(key(p)), open, close, level, refresh, zoom, pan, rest, hit, enter, redraw: later,
    get on() { return on; }, get depth() { return D; }, get deepest() { return deepest(); }, get moving() { return !!move; }, get whole() { return cam.s < 1.02; },
    // the same view, drawn to fill a picture of another shape
    picture(ctx, w, h, extra) { const k = Math.min(w / W, h / H), v = { s: cam.s * k, w: W * k, x: cam.x - (w / k - W) / 2 / cam.s, y: cam.y - (h / k - H) / 2 / cam.s }; paint(ctx, w, h, v, extra); },
    pictures(extra) { const k = extra; return [...lay.groups.values()].map((e) => (e.r.w * cam.s * k > 230 ? e.c.big : e.c.small)); },
  };
})();
