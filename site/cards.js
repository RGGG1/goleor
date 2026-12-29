// Draws one card on a canvas. The mega grid, the share picture and the first-visit film all use it, so a card looks the same everywhere.
const Cards = (() => {
  const mc = document.createElement('canvas').getContext('2d'), memo = new Map(), pics = new Map(), waiting = new Set();
  const WEIGHT = (fam, bold) => (fam === 'Caveat' ? 600 : bold ? 700 : 500), LEAD = (fam) => (fam === 'Shippori Mincho' ? 1.3 : 1.12);
  const kid = (i) => (i < 4 ? i : i - 1);

  // Lettering is worked out once for a square 100 wide, then scaled, so zooming never re-measures.
  function letter(text, fam, bold, asp) {
    const key = text + '~' + fam + bold + asp.toFixed(2); if (memo.has(key)) return memo.get(key);
    const words = text.split(/\s+/), H = 100 * asp; let s = Math.min(16.8, H * 0.2) * (fam === 'Caveat' ? 1.28 : fam === 'Shippori Mincho' ? 0.9 : 1) * (bold ? 1.12 : 1), lines = [text];
    for (; s > 5; s -= 0.4) {
      mc.font = WEIGHT(fam, bold) + ' ' + s * 10 + 'px "' + fam + '", Georgia, serif'; const w = (t) => mc.measureText(t).width / 10;
      lines = []; let l = ''; for (const x of words) { const t = l ? l + ' ' + x : x; if (l && w(t) > 86) { lines.push(l); l = x; } else l = t; } lines.push(l);
      if (Math.max(...lines.map(w)) <= 88 && lines.length * s * LEAD(fam) <= H * (bold ? 0.86 : 0.66)) break;
    }
    if (memo.size > 4000) memo.clear(); const r = { s, lines }; memo.set(key, r); return r;
  }
  function word(g, text, x, y, cw, ch, fam, bold, ink, grow = 1) {
    if (!text) return; const f = letter(text, fam, bold, ch / cw), s = f.s * cw / 100 * grow; if (s * g.getTransform().a < 4.2) return;
    g.font = WEIGHT(fam, bold) + ' ' + s + 'px "' + fam + '", Georgia, serif'; g.fillStyle = ink; g.textAlign = 'center'; g.textBaseline = 'middle';
    f.lines.forEach((l, i) => g.fillText(l, x, y + (i - (f.lines.length - 1) / 2) * s * LEAD(fam)));
  }
  // The picture if it has arrived, otherwise null; everyone waiting is told when it does.
  function pic(url) {
    if (!url) return null; let i = pics.get(url);
    if (!i) { i = new Image(); i.onload = () => waiting.forEach((f) => f()); i.src = url; pics.set(url, i); }
    return i.complete && i.naturalWidth ? i : null;
  }
  const ready = (url) => new Promise((ok) => { if (!url || pic(url)) { ok(); return; } const i = pics.get(url); if (i.complete) { ok(); return; } i.addEventListener('load', ok); i.addEventListener('error', ok); });
  const box = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, Math.min(r, w / 3, h / 3))); };
  function badge(g, x, y, r, a) {
    if (r <= 0.6) return; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = '#2f8a4e'; g.fill(); g.lineWidth = r * 0.18; g.strokeStyle = '#fff'; g.stroke();
    if (r > 2.6) { g.lineWidth = r * 0.25; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(x - r * 0.44, y + r * 0.04); g.lineTo(x - r * 0.12, y + r * 0.36); g.lineTo(x + r * 0.46, y - r * 0.34); g.stroke(); }
  }
  // One picture filling the rectangle r. Whoever calls this clips it to the part that should show.
  function spread(g, c, r) {
    const near = r.w * g.getTransform().a > 230, p = (near && pic(c.big)) || pic(c.small) || (near ? null : pic(c.big)); if (!p) return;
    const k = Math.max(r.w / p.naturalWidth, r.h / p.naturalHeight), sw = r.w / k, sh = r.h / k; g.drawImage(p, (p.naturalWidth - sw) / 2, (p.naturalHeight - sh) * 0.6, sw, sh, r.x, r.y, r.w, r.h);
    if (c.live && p === pics.get(c.big)) c.live(g, r); // the small pictures already have theirs painted in
  }
  /* c: x y w h, a (opacity), big/small (picture addresses), ground, mid (centre colour), dark, lo (mist left on a finished square), fam, name,
     cells: 8 of null or {t, f: how far done, k: size of the tick 0-1, v: how far the square has arrived}, only (no outer squares), done, hide (no words), soft (mist behind words), thin (0-1, mist thinned), label (0-1: how far the name has grown to be read on a small card),
     over (the rectangle its picture fills, if that is more than the card itself), bare (its picture is already there behind it) */
  function draw(g, c) {
    const { x, y, w, h } = c, a = c.a == null ? 1 : c.a; if (a <= 0.01 || w < 1.5) return;
    const veil = c.dark ? '9,21,37' : '251,248,239', ink = c.dark ? '#fdf4de' : '#1d2f27', gap = w * 0.009, gy = h * 0.009, cw = (w - 4 * gap) / 3, ch = (h - 4 * gy) / 3, thin = 1 - 0.7 * (c.thin || 0), dpr = g.getTransform().a;
    g.save(); g.globalAlpha = a; box(g, x, y, w, h, w * 0.022); g.clip(); if (!c.bare) { g.fillStyle = c.ground; g.fillRect(x, y, w, h); spread(g, c, c.over || c); }
    for (let i = 0; i < 9; i++) {
      const mid = i === 4; if (mid && c.label) continue; const n = mid ? null : c.cells && c.cells[kid(i)], v = mid ? 1 : n && n.v != null ? n.v : 1; if (v <= 0 || (!mid && c.only)) continue;
      const cx = x + gap + (i % 3) * (cw + gap) + cw / 2, cy = y + gy + Math.floor(i / 3) * (ch + gy) + ch / 2, z = 0.6 + 0.4 * v, f = n ? n.f || 0 : 0;
      g.globalAlpha = a * Math.min(1, v); box(g, cx - cw * z / 2, cy - ch * z / 2, cw * z, ch * z, w * 0.01);
      g.fillStyle = mid ? c.mid : 'rgba(' + veil + ',' + (n ? (c.dark ? 0.66 : 0.76) * (c.lo + (1 - c.lo) * (1 - f)) * thin : 0.36 * thin) + ')'; g.fill();
      if (cw * dpr < 13) continue; const t = c.hide ? '' : mid ? c.name : n ? n.t : '';
      if (t && !mid && c.soft) { g.save(); g.translate(cx, cy); g.scale(cw * 0.62, ch * 0.4); const o = g.createRadialGradient(0, 0, 0, 0, 0, 1); o.addColorStop(0, 'rgba(' + veil + ',.9)'); o.addColorStop(0.46, 'rgba(' + veil + ',.76)'); o.addColorStop(1, 'rgba(' + veil + ',0)'); g.fillStyle = o; g.fillRect(-1, -1, 2, 2); g.restore(); }
      word(g, t, cx, cy, cw, ch, c.fam, mid, mid ? '#fff8ea' : ink, z);
      if (n && n.k > 0) { const r = Math.min(cw, ch) * 0.085; badge(g, cx + cw / 2 - r * 1.75, cy - ch / 2 + r * 1.75, r * n.k, a); }
    }
    if (c.label) { // the name goes on last, over its neighbours
      const lw = cw + (w * 0.92 - cw) * c.label, lh = ch + (h * 0.42 - ch) * c.label, cx = x + w / 2, cy = y + h / 2; g.globalAlpha = a; box(g, cx - lw / 2, cy - lh / 2, lw, lh, w * 0.02); g.fillStyle = c.mid; g.fill();
      if (!c.hide) word(g, c.name, cx, cy, lw, lh, c.fam, true, '#fff8ea');
    }
    if (c.done) { const r = Math.min(w, h) * 0.07; badge(g, x + w - r * 1.6, y + r * 1.6, r, a); }
    g.restore();
  }
  return { draw, spread, pic, ready, word, onPicture: (f) => { waiting.add(f); return () => waiting.delete(f); }, forget: () => memo.clear() };
})();
