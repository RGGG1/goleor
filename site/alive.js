// Backgrounds that move, and three that answer to the person: a tree that fills with ticks, a lake where ticks send up lanterns,
// and a valley that keeps the real time of day. Everything is drawn over the painted picture, so with movement switched off it still looks right.
const Alive = (() => {
  // where the ends of the branches are on the painted tree, in thousandths, x then y, upright and wide
  const TIPS = { p: [199,505,834,514,161,557,667,479,731,549,609,462,105,610,624,450,686,474,820,545,252,533,428,488,737,490,636,458,728,497,252,476,577,480,455,455,310,484,758,494,792,526,116,566,152,530,749,547,782,510,485,467,454,477,904,532,372,489,297,472,795,486,865,534,463,476,332,533,734,502,129,551,102,596,610,462,778,557,354,464,721,476,426,458,376,456,243,583,712,475,447,456,764,520,248,484,770,506,130,540,194,571,145,542,259,513,756,523,238,508,135,593,345,479,654,459,378,457,644,461,298,469,355,524,726,482,183,536,821,495,440,473,789,503,683,468,361,474,122,622,684,504,255,499,406,452,597,443,499,437,705,489,728,486,714,534,858,499,350,500,731,510,725,512,820,555,748,501,398,497,709,530,392,473,465,438,713,516,342,500,281,487,401,442,443,492,811,514,663,461,402,531,709,476,911,554,431,455,538,467,268,560,470,506,673,465,872,547,294,518,622,498,383,457,364,473,530,436,183,593,271,471,823,543,361,479,653,503,768,479,374,464,296,508,784,484,891,521,537,504,556,456,579,443,663,548,126,555,803,502,849,514,691,490,326,512,612,466,383,473,870,511,314,499,292,527,313,487,742,476,792,523,328,465,540,475,403,457,319,524,619,518,588,467,556,439,375,509,224,515,255,497,350,463,282,517,691,470,808,566,598,472,279,480,165,549,446,465,213,551,225,490,397,494,681,487,750,513,615,527,434,517,399,455,276,500,672,475,526,452,816,528,429,480,423,438,393,472,393,478,623,448,215,498,911,544,571,477,783,543,408,469,779,515,212,494,378,525,649,478,611,456,626,474,600,493,326,488,319,467,799,486,660,478,198,506,466,463,755,494,823,488,608,478,586,456,556,461,841,504,595,460,731,491,634,494,145,607,123,557,312,506,464,473,327,472,316,497,667,527,687,461,102,586,443,440,151,566,174,523], w: [365,393,650,407,348,472,575,355,604,460,549,329,323,552,555,311,583,347,643,454,389,437,468,368,606,371,561,323,602,381,389,350,535,356,480,319,415,362,616,377,631,425,328,486,344,431,612,457,626,401,493,336,479,351,681,434,443,369,409,344,632,365,664,437,483,350,425,436,605,389,334,463,322,531,549,329,625,472,434,332,599,350,467,323,444,320,385,511,595,349,476,320,618,417,387,361,621,394,334,446,363,493,341,450,392,406,615,421,382,398,337,527,430,355,569,323,445,322,565,327,409,339,435,422,601,358,358,441,644,378,473,344,630,391,582,337,438,347,331,571,583,392,390,385,458,314,543,300,500,291,592,370,602,365,596,437,661,385,433,387,604,401,601,404,643,469,611,387,454,381,594,432,451,345,484,293,596,411,429,385,402,367,456,299,475,375,639,407,573,327,456,433,594,349,684,467,469,318,517,336,396,477,486,395,577,333,667,458,408,413,554,383,447,321,439,345,513,289,358,527,397,343,645,451,438,354,569,390,620,354,443,332,409,398,627,362,675,418,517,392,525,320,536,300,573,459,333,469,636,390,656,407,586,371,422,405,550,335,448,345,666,403,417,384,407,427,416,366,609,350,631,421,423,333,518,349,456,321,419,422,553,413,539,336,525,294,444,400,376,409,390,382,433,330,402,411,585,341,638,487,544,344,401,356,350,460,476,333,372,463,377,371,454,377,581,366,612,406,552,426,470,413,455,318,399,387,577,348,512,314,641,429,468,356,466,292,452,344,452,353,555,308,372,383,684,453,532,351,627,451,459,339,625,408,371,378,445,424,567,353,550,320,557,347,545,376,422,368,419,336,634,364,572,353,364,394,485,330,614,378,645,368,549,353,538,320,525,326,653,392,543,326,603,372,560,377,341,548,331,473,416,395,484,345,423,344,418,381,575,427,584,327,322,516,475,295,344,486,354,421] };
  const MOVES = ['orbit', 'blossom', 'koi', 'jungle', 'tree', 'lanterns', 'valley'], GROWS = ['tree', 'lanterns'];
  const rnd = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, wrap = (x) => x - Math.floor(x), clamp = (x) => Math.max(0, Math.min(1, x));
  const phase = (d = new Date()) => { const h = d.getHours() + d.getMinutes() / 60; return h < 5.5 || h >= 21 ? '-night' : h < 8 ? '-dawn' : h < 17.5 ? '' : '-dusk'; };
  const file = (look) => (look === 'valley' ? 'valley' + phase() : look);
  // The picture covers the rectangle, held at 50% across and 60% down, as in the page's own style.
  function place(r, wide) { const iw = wide ? 1700 : 1000, ih = wide ? 1090 : 2164, k = Math.max(r.w / iw, r.h / ih); return { x: (v) => r.x + (r.w - iw * k) * 0.5 + v * iw * k, y: (v) => r.y + (r.h - ih * k) * 0.6 + v * ih * k, u: k * (wide ? 1.15 : 1) }; }
  const glow = (g, x, y, r, c, a) => { const l = g.createRadialGradient(x, y, 0, x, y, r); l.addColorStop(0, c + a + ')'); l.addColorStop(0.35, c + a * 0.4 + ')'); l.addColorStop(1, c + '0)'); g.fillStyle = l; g.fillRect(x - r, y - r, r * 2, r * 2); };

  const PETAL = ['#f7c9d0', '#f2adba', '#fbe3e4', '#ee93aa', '#fff4f0'];
  function leaves(g, p, wide, done) {
    const T = wide ? TIPS.w : TIPS.p, n = T.length / 2, on = 4 + done * (n - 4);
    for (let i = 0; i < n && i < on; i++) {
      const s = clamp(on - i), x = p.x(T[i * 2] / 1000), y = p.y(T[i * 2 + 1] / 1000), R = (wide ? 17 : 21) * p.u * s;
      for (let q = 0; q < 9; q++) { const a = q * 2.4 + i, d = R * (0.25 + 1.15 * rnd(i, q)); g.fillStyle = PETAL[Math.floor(rnd(i, q + 20) * 5)]; g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.85, R * (0.34 + 0.3 * rnd(i, q + 9)), 0, 7); g.fill(); }
    }
  }
  function lamp(g, x, y, s, a) {
    glow(g, x, y, 62 * s, 'rgba(255,176,84,', 0.6 * a); g.globalAlpha = a; g.beginPath(); g.moveTo(x - 13 * s, y + 16 * s); g.bezierCurveTo(x - 24 * s, y - 6 * s, x - 18 * s, y - 24 * s, x, y - 24 * s); g.bezierCurveTo(x + 18 * s, y - 24 * s, x + 24 * s, y - 6 * s, x + 13 * s, y + 16 * s); g.closePath();
    const l = g.createLinearGradient(0, y - 24 * s, 0, y + 16 * s); l.addColorStop(0, '#f08a4a'); l.addColorStop(0.6, '#ffc868'); l.addColorStop(1, '#fff0b8'); g.fillStyle = l; g.fill(); g.fillStyle = '#7a3a2a'; g.fillRect(x - 13 * s, y + 15 * s, 26 * s, 3 * s); g.globalAlpha = 1;
  }
  function lamps(g, p, wide, done, t) {
    const n = Math.round(done * 40) + 1;
    for (let i = 0; i < n; i++) {
      const far = rnd(i, 1), x = p.x(0.06 + 0.88 * rnd(i, 2)) + Math.sin(t * 0.25 + i) * 14 * p.u, hi = 0.06 + 0.5 * rnd(i, 3), y = p.y(hi) + Math.sin(t * 0.4 + i * 2) * 10 * p.u, s = (0.45 + 1.05 * far) * p.u * 1.15;
      lamp(g, x, y, s, 1); glow(g, x, p.y(0.68 + (0.56 - hi) * 0.5), 46 * s, 'rgba(255,176,84,', 0.35);
    }
  }

  // What stands still. Used for shared pictures and zoomed-out cards too.
  function still(g, look, r, done, wide) { const p = place(r, wide); if (look === 'tree') leaves(g, p, wide, done); if (look === 'lanterns') lamps(g, p, wide, done, 0); }
  // The same, painted once and kept, for cards that are drawn over and over while zooming.
  const kept = new Map();
  function stamp(g, look, r, done, wide) {
    const k = look + Math.round(done * 24) + wide, W = wide ? 1275 : 750, H = wide ? 818 : 1623; let c = kept.get(k);
    if (!c) { if (kept.size > 7) kept.clear(); c = document.createElement('canvas'); c.width = W; c.height = H; still(c.getContext('2d'), look, { x: 0, y: 0, w: W, h: H }, done, wide); kept.set(k, c); }
    const z = Math.max(r.w / W, r.h / H), sw = r.w / z, sh = r.h / z; g.drawImage(c, (W - sw) / 2, (H - sh) * 0.6, sw, sh, r.x, r.y, r.w, r.h);
  }
  function moving(g, look, r, done, wide, t) {
    const p = place(r, wide), u = p.u;
    if (look === 'orbit' || (look === 'valley' && phase() === '-night')) {
      const low = look === 'orbit' ? 0.76 : 0.3; for (let i = 0; i < 46; i++) { const a = Math.pow(0.5 + 0.5 * Math.sin(t * (0.6 + rnd(i, 3)) + i * 9), 4), x = p.x(rnd(i, 1)), y = p.y(rnd(i, 2) * low), s = (2 + 4 * rnd(i, 4)) * u * a; g.globalAlpha = a; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x, y - s * 3); g.quadraticCurveTo(x, y, x + s * 3, y); g.quadraticCurveTo(x, y, x, y + s * 3); g.quadraticCurveTo(x, y, x - s * 3, y); g.quadraticCurveTo(x, y, x, y - s * 3); g.fill(); }
      const k = Math.floor(t / 6), q = (t / 6 - k) * 6; if (q < 1.1) { const x = p.x(0.25 + 0.7 * rnd(k, 5)) - q * 420 * u, y = p.y(0.04 + 0.2 * rnd(k, 6)) + q * 210 * u, l = g.createLinearGradient(x, y, x + 190 * u, y - 95 * u); l.addColorStop(0, '#fff'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = Math.sin(q / 1.1 * Math.PI); g.strokeStyle = l; g.lineWidth = 4 * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 190 * u, y - 95 * u); g.stroke(); }
    }
    if (look === 'blossom' || look === 'tree') {
      const n = look === 'tree' ? Math.round(3 + done * 26) : 30; for (let i = 0; i < n; i++) {
        const v = wrap(rnd(i, 1) + t * (0.028 + 0.03 * rnd(i, 2))), x = r.x + wrap(rnd(i, 3) + t * 0.012 + 0.03 * Math.sin(t * 0.8 + i)) * r.w, from = look === 'tree' ? p.y(0.42) : r.y, y = from + v * (r.y + r.h - from), s = (6 + 7 * rnd(i, 4)) * u * 1.25;
        g.save(); g.globalAlpha = Math.min(1, v * 8, (1 - v) * 5) * 0.95; g.translate(x, y); g.rotate(t * (0.6 + rnd(i, 5)) + i); g.scale(1, 0.35 + 0.65 * Math.abs(Math.sin(t * 1.4 + i))); g.fillStyle = PETAL[i % 4]; g.beginPath(); g.ellipse(0, 0, s, s * 0.6, 0, 0, 7); g.fill(); g.restore();
      }
    }
    if (look === 'koi') for (let i = 0; i < 6; i++) { // rings on the water
      const every = 5 + 3 * rnd(i, 1), n = Math.floor(t / every + rnd(i, 2)), q = wrap(t / every + rnd(i, 2)) * 1.6; if (q > 1) continue; g.strokeStyle = '#dff6f0'; const x = p.x(0.08 + 0.84 * rnd(n, i + 3)), y = p.y(0.12 + 0.8 * rnd(n, i + 9));
      for (let k = 0; k < 3; k++) { const z = q - k * 0.14; if (z <= 0) continue; g.globalAlpha = (1 - q) * 0.6 * (1 - k * 0.25); g.lineWidth = 3.5 * u; g.beginPath(); g.ellipse(x, y, z * 170 * u, z * 150 * u, 0, 0, 7); g.stroke(); }
    }
    if (look === 'jungle') for (let i = 0; i < 44; i++) { const a = Math.pow(0.5 + 0.5 * Math.sin(t * (0.7 + rnd(i, 3)) + i * 7), 2), x = p.x(rnd(i, 1) + 0.03 * Math.sin(t * 0.3 + i)), y = p.y(0.28 + 0.7 * rnd(i, 2) + 0.012 * Math.sin(t * 0.5 + i * 3)), s = (3 + 4 * rnd(i, 4)) * u; glow(g, x, y, s * 8, 'rgba(240,255,150,', 0.7 * a); g.globalAlpha = a; g.fillStyle = '#fdffd8'; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); g.globalAlpha = 1; }
    if (look === 'lanterns') lamps(g, p, wide, done, t);
    if (look === 'valley' && phase() !== '-night') { g.strokeStyle = '#fff'; g.lineWidth = 4 * u; g.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = r.x + wrap(0.1 * i + t * 0.014) * (r.w * 1.3) - r.w * 0.15, y = p.y(0.2 + 0.035 * (i % 3)) + Math.sin(t * 0.7 + i) * 12 * u, f = Math.sin(t * 5 + i * 2) * 9 * u; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x - 24 * u, y - 6 * u - f); g.quadraticCurveTo(x - 10 * u, y - 12 * u, x, y); g.quadraticCurveTo(x + 10 * u, y - 12 * u, x + 24 * u, y - 6 * u - f); g.stroke(); } }
    g.globalAlpha = 1;
  }

  // One canvas that moves. get() says what to show now: {look, done, wide}, or null to rest. Thirty pictures a second is plenty.
  function run(cv, get, quiet) {
    const g = cv.getContext('2d'); let raf = 0, last = 0, grown = null, base = null, sig = '', clear = true;
    function frame(ts) {
      if (!cv.isConnected) return; raf = requestAnimationFrame(frame); if (ts - last < 32) return; const o = document.hidden ? null : get(); last = ts; if (o) o.done = clamp(o.done);
      const W = cv.clientWidth, H = cv.clientHeight; if (!o || !MOVES.includes(o.look) || !W) { if (!clear) { cv.width = cv.width; clear = true; grown = null; } return; }
      if (grown == null) grown = o.done; const near = Math.abs(o.done - grown) < 0.002; grown = near ? o.done : grown + (o.done - grown) * 0.09; // it grows in front of you
      const d = Math.min(2, devicePixelRatio || 1), cw = Math.round(W * d), ch = Math.round(H * d); if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
      if (quiet() && near && sig === o.look + cw + grown && !clear) return; const r = { x: 0, y: 0, w: W, h: H }; clear = false; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cw, ch);
      if (o.look === 'tree') { const k = [cw, ch, grown].join(); if (!base || base.k !== k) { base = base || document.createElement('canvas'); base.k = k; base.width = cw; base.height = ch; const b = base.getContext('2d'); b.scale(d, d); still(b, 'tree', r, grown, o.wide); } g.drawImage(base, 0, 0); }
      g.setTransform(d, 0, 0, d, 0, 0); if (quiet()) { if (o.look !== 'tree') still(g, o.look, r, grown, o.wide); sig = o.look + cw + grown; } else { sig = ''; moving(g, o.look, r, grown, o.wide, ts / 1000); }
    }
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }
  return { MOVES, GROWS, phase, file, still, stamp, run };
})();
