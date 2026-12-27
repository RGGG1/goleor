{
const SITE = 'Goleor', MARK = 'logo/', TAGLINE = 'Abundance Boards', WORD = 'plan';
const $ = (id) => document.getElementById(id);
const app = $('app'), sky = $('sky'), topBar = $('top'), stage = $('stage'), shelf = $('shelf'), foot = $('foot'), over = $('over'), floats = $('floats'), rain = $('rain'), toastEl = $('toast'), megaEl = $('mega');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const calm = matchMedia('(prefers-reduced-motion:reduce)');
const { prefs, plans } = Store;

// ---------- scenes ----------
// key: [name, ground colour, colour of the middle square, 'd' for a dark picture, 'b' for a busy one that needs more mist behind the words]
const SCENES = {
  hills: ['Irish hills', '#a6bb92', '#2f6b46'], izakaya: ['Izakaya', '#4a4058', '#c0392b', 'd'], santorini: ['Santorini', '#b1cbdb', '#1f63a6'], savanna: ['Savanna', '#b87c54', '#8f3426'], aurora: ['Far north', '#2f5f73', '#12705f', 'd'],
  cafe: ['Paris', '#c6bbad', '#9c2b33'], andes: ['Andes', '#9bb99d', '#b32d43'], sahara: ['Sahara', '#c28c75', '#8a3a45'], jaipur: ['Jaipur', '#e4b190', '#b0264f'], terraces: ['Bali', '#a2c195', '#2f6b34'],
  havana: ['Havana', '#abaeaa', '#c23a55', 'b'], reef: ['Reef', '#2f7f9f', '#c24a2e', 'd'], fuji: ['Fuji', '#a8bb9d', '#be3a28'], newyork: ['New York', '#6b4d70', '#a63a5c', 'd'], cappadocia: ['Cappadocia', '#cba796', '#a83a2a'],
  pub: ['Irish pub', '#5a6468', '#1f5a45', 'd'], atlantic: ['Atlantic', '#7e988e', '#1f5f70', 'b'], miya: ['Torii', '#a1adb2', '#be3a28'], rain: ['Lake', '#91a7a5', '#2a5f66'], momiji: ['Autumn', '#aca69b', '#a83a22', 'b'],
  wave: ['Wave', '#9ba2a2', '#c23a28', 'b'], shapes: ['Shapes', '#ac8f7b', '#17212b', 'b'], ink: ['Ink', '#d7d2c7', '#23282d'], gold: ['Gold', '#1f4f58', '#8a5f1e', 'd'], silk: ['Silk', '#ad9fa1', '#6b4585'], washi: ['Paper', '#d3dac8', '#be3a28'], aran: ['Wool', '#e6ddca', '#7a5638'],
  riot: ['Riot', '#bc797d', '#111111', 'b'], spray: ['Spray', '#6f5a58', '#c0186a', 'db'], neon: ['Neon', '#4f2f5b', '#b3166f', 'db'], scribble: ['Scribble', '#d2bfb3', '#2347c9', 'b'],
  // earlier pictures: kept for plans that already use them, not offered for new ones
  heather: ['Heather', '#a48c9c', '#6b4070', 'b'], night: ['Night', '#465860', '#8a5a22', 'd'], bamboo: ['Bamboo', '#a3bb9d', '#2f6b46', 'b'], kyoto: ['Kyoto', '#605a6e', '#be3a28', 'd'],
};
const PLACES = ['hills', 'izakaya', 'santorini', 'savanna', 'aurora', 'cafe', 'andes', 'sahara', 'jaipur', 'terraces', 'havana', 'reef', 'fuji', 'newyork', 'cappadocia', 'pub', 'atlantic', 'miya', 'rain', 'momiji'];
const GROUPS = [['Places', PLACES], ['Abstract', ['wave', 'shapes', 'ink', 'gold', 'silk', 'washi', 'aran']], ['Wild', ['riot', 'spray', 'neon', 'scribble']]];
const MINCHO = ['izakaya', 'fuji', 'miya', 'momiji', 'wave', 'ink', 'washi', 'bamboo', 'kyoto'], FALLING = ['rain', 'bamboo', 'pub'];
const has = (look, f) => !isPhoto(look) && (SCENES[look][3] || '').includes(f);
const centre = (look) => (isPhoto(look) ? '#2f5b46' : SCENES[look][2]);
const floor = (look) => (isPhoto(look) || has(look, 'b') ? 0.5 : 0.3); // how much mist stays on a finished square, so its words can still be read
const wide = () => innerWidth > innerHeight;
const isPhoto = (look) => look.startsWith('ph:');
const isDark = (look) => has(look, 'd') || (isPhoto(look) && look.endsWith(':d'));
const tone = (look) => (isDark(look) ? ' dk' : '') + (MINCHO.includes(look) ? ' ja' : '');
const art = (look) => isPhoto(look) ? Store.photoUrl(look, () => { drawSky(); if (page === 'list') drawList(); if (page === 'mega') Mega.refresh(); }) || art('hills') : 'art/' + look + (wide() && look !== 'aran' && look !== 'washi' ? 'w' : '') + '.jpg';
const thumb = (look) => isPhoto(look) ? art(look) : 'art/t-' + look + '.jpg';
const warm = new Set();
const flat = (look) => isPhoto(look) ? art(look) : 'art/' + look + (wide() && look !== 'aran' && look !== 'washi' ? 'w' : '') + '.jpg';
function preload(look) { const u = art(look); if (!warm.has(u)) { warm.add(u); const i = new Image(); i.src = u; } }

// ---------- the plan tree ----------
const none = () => Array(8).fill(null);
const mk = (t, d, look, kids) => ({ t, d: d ? true : null, look: look || null, font: null, kids: kids || null });
const list = (s) => s.split('|').map((x) => x ? mk(x.replace('*', ''), x.endsWith('*')) : null);
function samples() {
  const N = [['Mind', 'ink', 'Meditate most days*|Read 12 books*|Phone out of the bedroom*|Keep a journal*|Learn to say no|One slow Sunday a month*|Swim in the rain*|'],
    ['Travel', 'santorini', 'Walk the Kerry Way*|See Japan|Swim in a new sea*|Learn 200 words*|Take a night train*|Pack one bag|Take Mum away*|Print the photos'],
    ['Play', 'havana', 'Paint on Sundays*|Learn five songs|Surf lesson*|Host a games night|Finish the quilt||Ten new recipes|Fly a kite*'],
    ['Home', 'aurora', 'Clear one drawer a week*|Fix the gate*|Grow potatoes*|Own less*|Paint the hall|Fresh flowers*|A proper bedside lamp*|'],
    ['Money', 'gold', 'Save 5,000|Cancel old subscriptions*|No-spend weekends|Clear the card*|Start a pension|Sell eight things|Write a will|'],
    ['Health', 'savanna', 'Gym three times a week|Run 10k|Cook at home*|Asleep by 11*|Drink more water|See the dentist*|Stretch daily*|Walk 500 miles*'],
    ['Work', 'newyork', 'Launch the side project*|Finish by five*|Find a mentor*|Give two talks*|Tidy inbox*|Learn to delegate*|Take every holiday day*|Say thank you*'],
    ['People', 'cafe', 'Call Mum on Sundays*|Dinner with friends*|Date night|Write five letters|Meet the neighbours|Forgive Sam|Family photo|Volunteer']];
  const K = N.map(([t, look, d]) => mk(t, false, look, list(d)));
  const every = [...PLACES, ...GROUPS[1][1], ...GROUPS[2][1]]; K.forEach((x, i) => x.kids.forEach((y, j) => { if (y) y.look = every[(i * 13 + j * 5 + 3) % every.length]; }));
  K[5].kids[1].look = 'andes';
  K[1].kids[1].kids = list('Learn 100 kanji*|Book the flights*|Stay in a ryokan|Hike the Nakasendo|Bow politely*|Eat standing up|Rail pass*|Bring back tea'); K[6].kids[0].kids = list('Pick a name*|Buy the domain*|First ten users|Ship on a Friday*|Write the story|Set a price*|Tell five friends*|Celebrate');
  K[2].kids[2].kids = list('Wetsuit*|Check the tide*|Stand up once|Bring snacks*|||Lahinch*|'); K[7].kids[1].kids = list('Pick a night*|Big pot of stew|Phones in a bowl|Good candles*|||A long playlist*|');
  K[5].kids[1].kids = list('Proper shoes*|One slow mile*|Three runs a week*|Run 3k*|Run 5k|Find a running friend|Sleep well before|Enter the June race');
  K[5].kids[1].kids[4].kids = list('Pick a flat route*|Do it with Aoife|A good playlist*|||||Tea and toast after');
  const small = (t, look, s) => mk(t, false, look, list(s));
  return [mk('A calmer, stronger year', false, 'hills', K),
    small('Open a small bakery', 'cappadocia', 'Recipes*|Name it*|Find a unit|Permits*|Ovens|First ten customers*|Opening day|Sourdough*'),
    small('The house by the lake', 'rain', 'Roof|Windows*|Stove*|Garden|Books*|A long table|Dog|Neighbours*')];
}
const root = (id) => { const p = plans.get(id); return p && !p.del ? p.root : null; };
function at(id, path) { let n = root(id); for (const i of path) n = n && n.kids ? n.kids[i] : null; return n || null; }
function put(id, path, node) { const p = at(id, path.slice(0, -1)); if (!p.kids) p.kids = none(); p.kids[path[path.length - 1]] = node; }
function styleAt(id, path) { let n = root(id), look = (n && n.look) || 'hills', font = (n && n.font) || 'serif'; for (const i of path) { n = n && n.kids ? n.kids[i] : null; if (!n) break; look = n.look || look; font = n.font || font; } if (!isPhoto(look) && !SCENES[look]) look = 'hills'; return { look, font }; }
const named = (n) => ((n && n.kids) || []).filter(Boolean);
const frac = (n) => { if (!n) return 0; if (n.d === true) return 1; const k = named(n); return k.length ? k.reduce((t, x) => t + frac(x), 0) / k.length : 0; };
const full = (n) => !!n && (n.d === true || (n.d !== false && frac(n) === 1));
const count = (n) => named(n).reduce((t, k) => t + 1 + count(k), 0);
const title = (n) => (n && n.t) || 'Untitled';

// ---------- what a new plan asks ----------
const YEAR = String(new Date().getFullYear() + (new Date().getMonth() > 7 ? 1 : 0)), ASK = 'What do you want from ' + YEAR + '?';
const AREAS = ['Health', 'People', 'Home', 'Money', 'Work', 'Travel', 'Mind', 'Play'];
const idea = (path, ks, k) => (path.length || ks.some((n) => n && n.t.trim().toLowerCase() === AREAS[k].toLowerCase()) ? '' : AREAS[k]);

// ---------- where we are ----------
let cur = { id: null, path: [] }, page = 'board', lay = null, ed = null, sheet = null, held = 0, swiped = false, ticks = 0;
const same = (a, b) => a.id === b.id && a.path.join() === b.path.join();
function remember() { prefs.cur = { id: cur.id, path: cur.path }; Store.persist(); }

// ---------- lettering that always fits its square ----------
const mc = document.createElement('canvas').getContext('2d'), fits = new Map();
const FACE = { serif: 'Alegreya', sans: 'Alegreya Sans', hand: 'Caveat' };
const face = (font, look) => font === 'serif' && MINCHO.includes(look) ? 'Shippori Mincho' : FACE[font];
function wrap(words, w) { const out = []; let l = ''; for (const x of words) { const t = l ? l + ' ' + x : x; if (l && mc.measureText(t).width > w) { out.push(l); l = x; } else l = t; } if (l) out.push(l); return out; }
function fit(text, w, h, base, fam, bold) {
  const k = [text, w | 0, h | 0, base | 0, fam, bold].join('~'); if (fits.has(k)) return fits.get(k);
  const words = text.split(/\s+/), lh = fam === 'Caveat' ? 1 : fam === 'Shippori Mincho' ? 1.3 : 1.14; let s = base;
  for (; s > 11; s -= 0.5) { mc.font = (bold ? 700 : fam === 'Caveat' ? 600 : 500) + ' ' + s + 'px "' + fam + '"'; if (Math.max(...words.map((x) => mc.measureText(x).width)) <= w && wrap(words, w).length * s * lh <= h) break; }
  if (fits.size > 3000) fits.clear(); fits.set(k, s); return s;
}
function baseSize(w, h, fam, bold) { const b = Math.max(16, Math.min(w * 0.168, h * 0.17, 34)); return b * (fam === 'Caveat' ? 1.28 : fam === 'Shippori Mincho' ? 0.9 : 1) * (bold ? 1.1 : 1); }

// ---------- squares ----------
const CELL = '<span class="v"></span><span class="h"></span><button class="hit"></button><span class="tx"><span></span></span><button class="tk"><i></i></button>';
const kid = (i) => (i < 4 ? i : i - 1), spot = (k) => { const x = k < 4 ? k : k + 1; return [x % 3, Math.floor(x / 3)]; };
function makeLayer(where) {
  const el = document.createElement('div'); el.where = where;
  for (let i = 0; i < 9; i++) { const c = document.createElement('div'); c.dataset.i = i; c.innerHTML = CELL; el.append(c); }
  fill(el); return el;
}
function fill(el) {
  const { id, path } = el.where, me = at(id, path), st = styleAt(id, path), ks = (me && me.kids) || none(), fam = face(st.font, st.look);
  const W = stage.clientWidth / 3 - 20, H = stage.clientHeight / 3;
  el.className = 'lay f-' + st.font + tone(st.look) + (el.classList.contains('going') ? ' going' : '');
  el.style.setProperty('--k', centre(st.look)); el.style.setProperty('--lo', floor(st.look));
  [...el.children].forEach((c, i) => {
    const mid = i === 4, n = mid ? me : ks[kid(i)], t = n ? n.t : '', done = !mid && full(n), on = ed && ed.cell === c;
    c.className = 'cell ' + (mid ? 'mid' + (t ? '' : ' ask') : 'o' + (n ? '' : ' empty plus')) + (done ? ' full' : '') + (on ? ' on' : '');
    c.style.setProperty('--m', (1 - frac(n)).toFixed(3));
    const tx = c.children[3], hint = !mid && !n ? idea(path, ks, kid(i)) : '', show = t || (mid ? (path.length ? 'What is it for?' : ASK) : n ? 'Untitled' : hint || '+');
    if (hint) c.className += ' idea';
    if (tx.firstChild.textContent !== show) tx.firstChild.textContent = show;
    tx.style.fontSize = fit(show, W, H - (mid ? 24 : 76), baseSize(W + 20, H, fam, mid), fam, mid) + 'px';
    c.children[2].setAttribute('aria-label', mid ? (t ? 'Edit ' + t : 'Name this ' + WORD) : n ? 'Open ' + title(n) : (hint ? 'Add ' + hint + ' or your own in square ' : 'Write in square ') + (kid(i) + 1));
    const tk = c.children[4]; tk.tabIndex = n && !mid ? 0 : -1; tk.setAttribute('aria-label', (done ? 'Untick ' : 'Tick ') + title(n)); tk.setAttribute('aria-pressed', done);
  });
}

// ---------- background: one picture for the whole screen ----------
let scene = null;
function paint(el, look) { el.style.backgroundColor = isPhoto(look) ? '#8a948c' : SCENES[look][1]; el.style.backgroundImage = 'url("' + art(look) + '")'; el.look = look; }
function newScene(look) { const d = document.createElement('div'); d.className = 'scene'; paint(d, look); return d; }
const EASE = 'cubic-bezier(.3,.75,.2,1)', DUR = 520;
let running = [];
function play(el, frames, done, ms = DUR) { const a = el.animate(frames, { duration: calm.matches ? 1 : ms, easing: EASE, fill: 'both' }); a.onfinish = () => { running = running.filter((x) => x !== a); done && done(); a.cancel(); }; running.push(a); return a; }
function settle() { running.slice().forEach((a) => a.finish()); running.slice().forEach((a) => a.onfinish && a.onfinish()); running = []; }
function tileClip(k) { const [c, r] = spot(k), w = stage.clientWidth / 3, h = stage.clientHeight / 3, H = app.clientHeight, W = app.clientWidth; return 'inset(' + (48 + r * h) + 'px ' + (W - (c + 1) * w) + 'px ' + (H - 48 - (r + 1) * h) + 'px ' + c * w + 'px round 4px)'; }
function drawSky(kind, k) {
  const look = styleAt(cur.id, cur.path).look;
  if (scene && scene.look === look && !kind) { paint(scene, look); return; }
  if (scene && scene.look === look) return;
  const old = scene, neu = newScene(look); scene = neu;
  const drop = () => old && old.remove();
  if (!old || kind === 'cut') { sky.append(neu); drop(); }
  else if (kind === 'in') { sky.append(neu); play(neu, [{ clipPath: tileClip(k) }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], drop); }
  else if (kind === 'out') { sky.insertBefore(neu, old); play(old, [{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: tileClip(k) }], drop); }
  else { sky.append(neu); play(neu, [{ opacity: 0 }, { opacity: 1 }], drop); }
}
function chrome() {
  const st = styleAt(cur.id, cur.path), deep = page === 'board' && (cur.path.length > 0 || !!via), up = deep && (via && via.path === key(cur.path) ? 'All cards' : title(at(cur.id, cur.path.slice(0, -1)))), wet = page === 'board' && FALLING.includes(st.look);
  app.className = (tone(st.look) + ' f-' + st.font + (wide() ? ' wide' : '')).trim();
  topBar.innerHTML = '<button class="ib" data-act="menu" aria-label="Menu"><svg viewBox="0 0 22 22"><path d="M3.5 7h15M3.5 15h15"/></svg></button>'
    + (page === 'list' ? '<span class="name">My plans</span>' : '<span class="name' + (deep ? ' sm' : '') + '"><img src="' + MARK + 'mark-small' + (isDark(st.look) ? '-white' : '') + '.svg" alt="">' + SITE + '<small>' + TAGLINE + '</small></span>')
    + (deep ? '<button class="bk" data-act="back" aria-label="Back to ' + esc(up) + '"><svg viewBox="0 0 22 22"><path d="M13.5 4 6.5 11l7 7"/></svg><span>' + esc(up) + '</span></button>' : '')
    + (page === 'board' ? '<button class="ib dots r" data-act="more" aria-label="Options for this ' + WORD + '"><svg viewBox="0 0 22 22"><circle cx="4.5" cy="11" r="1.7"/><circle cx="11" cy="11" r="1.7"/><circle cx="17.5" cy="11" r="1.7"/></svg></button>' : '');
  const [h, z, zi, l, s] = foot.children, home = !sheet && (page === 'mega' ? Mega.whole && Mega.depth === Math.min(prefs.home || 0, Mega.deepest) : page === 'board' && !cur.path.length && !(prefs.home || 0));
  h.className = home ? 'cur' : ''; l.className = sheet === 'look' || sheet === 'homes' ? 'cur' : ''; s.className = sheet === 'share' ? 'cur' : ''; z.hidden = zi.hidden = l.hidden = s.hidden = page === 'list';
  z.disabled = page === 'mega' && Mega.last; zi.disabled = page !== 'mega';
  Site.depth(steps() + (sheet ? 1 : 0), () => { if (sheet) closeSheet(); else if (page === 'mega' && (Mega.whole || Mega.moving)) { if (prefs.home) goHome(); else go(cur.id, []); } else back(); });
  if (wet && !rain.children.length) rain.innerHTML = Array.from({ length: 34 }, (_, i) => '<i style="left:' + (i * 37.7) % 104 + '%;animation-duration:' + (0.9 + ((i * 7) % 9) / 10) + 's;animation-delay:-' + ((i * 13) % 17) / 10 + 's;opacity:' + (0.25 + ((i * 5) % 7) / 16) + '"></i>').join('');
  rain.hidden = !wet;
}
function warmKids() { const me = at(cur.id, cur.path); named(me).forEach((n) => n.look && preload(n.look)); if (cur.path.length) preload(styleAt(cur.id, cur.path.slice(0, -1)).look); }

// ---------- the mega grid ----------
const key = (p) => p.join('.');
let via = null; // the card that was opened from the mega grid, so Back goes there again
Mega.init({ canvas: megaEl, root, bleed: () => ({ top: stage.offsetTop, height: app.clientHeight }), calm: () => calm.matches, changed: () => { if (page === 'mega') chrome(); },
  card: (id, path) => {
    const n = at(id, path), st = styleAt(id, path), kids = (n && n.kids) || none();
    return { look: st.look, own: !path.length || st.look !== styleAt(id, path.slice(0, -1)).look, chose: !path.length || !!(n && n.look), big: flat(st.look), small: thumb(st.look), ground: isPhoto(st.look) ? '#8a948c' : SCENES[st.look][1], mid: centre(st.look), dark: isDark(st.look), lo: Math.max(0.45, floor(st.look)), fam: face(st.font, st.look), name: n.t || (path.length ? '' : ASK),
      cells: kids.map((k) => k && { t: k.t, f: frac(k), k: full(k) ? 1 : 0 }), only: !kids.some(Boolean), done: path.length > 0 && full(n) };
  },
  enter: (id, path, empty) => { const d = Mega.depth; page = 'board'; go(id, path, 'cut'); via = { path: key(path), d }; chrome(); if (empty != null) setTimeout(() => { if (page === 'board' && !ed) edit(empty < 4 ? empty : empty + 1); }, 60); },
});
// hold: a pinch is still going on, so the old card stays in place (unseen) until the fingers lift
function openMega(d, from, hold, to) {
  trail = [];  commit(); settle(); closeSheet(); hideHint(); via = null; const id = cur.id, was = lay; lay = null; shelf.hidden = true; stage.hidden = false; page = 'mega'; cur = { id, path: [] };
  if (was) { if (hold) { was.style.opacity = 0; was.classList.add('gone'); } else was.remove(); }
  Mega.open(id, d, from, hold, to); if (!from && !calm.matches) megaEl.animate([{ opacity: 0 }, { opacity: 1 }], 300); drawSky('fade'); chrome(); remember();
}
// Zooming out of a card shows it among the ones around it, then those among theirs, until the whole plan is on screen.
// From there the main card stays as it is and the squares around it divide, one level at a time. Zooming in goes back the same way.
let trail = [];
function zoomOut(hold) { const p = cur.path, from = { card: p }; openMega(p.length ? 6 : 1, p, hold, named(at(cur.id, p)).length ? p : p.slice(0, -1)); if (!hold) trail = [from]; }
function zoomStep() { if (page !== 'mega') { zoomOut(); return; } const was = Mega.state(); if (Mega.out()) trail.push(was); }
function zoomIn() {
  if (page !== 'mega') return; const t = trail.pop(), e = t && t.card && Mega.hit_(t.card);
  if (e) Mega.enter(e); else if (t && t.to) Mega.level(t.d, 760, t.to); else Mega.into();
}
function goHome(card) { trail = []; if (prefs.home && !card) { if (page === 'mega') Mega.level(prefs.home); else openMega(prefs.home, page === 'board' ? cur.path : null); } else if (page === 'mega') Mega.enter(Mega.hit_([])); else if (page === 'list') go(cur.id, []); else if (cur.path.length) go(cur.id, [], 'out'); else closeSheet(); }
const HOMES = [[0, '1 card'], [1, '9 cards'], [2, '81 cards'], [6, 'All']];
const homes = () => '<p class="lab" id="hl">Home shows</p><div class="seg" role="group" aria-labelledby="hl">' + HOMES.map(([d, t]) => '<button data-act="sethome" data-v="' + d + '" class="' + ((prefs.home || 0) === d ? 'cur' : '') + '" aria-pressed="' + ((prefs.home || 0) === d) + '">' + t + '</button>').join('') + '</div>';
function setHome(v) { prefs.home = +v; Store.persist(); closeSheet(); if (page === 'list') { page = 'board'; go(cur.id, []); } goHome(); }

// ---------- moving around ----------
function go(id, path, kind) {
  commit(); settle(); closeSheet(); if (kind) hideHint(); via = null; if (Mega.on) Mega.close(); stage.querySelectorAll('.gone').forEach((x) => x.remove());
  const old = lay, from = cur, wasList = page === 'list'; cur = { id, path }; page = 'board'; shelf.hidden = true; stage.hidden = false;
  const neu = makeLayer(cur); lay = neu; const w = stage.clientWidth, h = stage.clientHeight, T = (x, y, k) => 'translate(' + x + 'px,' + y + 'px) scale(' + k + ')', still = T(0, 0, 1);
  const k = kind === 'in' ? path[path.length - 1] : kind === 'out' ? from.path[path.length] : 0, [c, r] = spot(k), tile = T(c * w / 3, r * h / 3, 1 / 3), near = T(-c * w, -r * h, 3);
  if (old) old.classList.add('going'); const bye = () => old && old.remove();
  if (kind === 'out') stage.prepend(neu); else stage.append(neu);
  if (kind === 'in') { play(old, [{ transform: still, opacity: 1 }, { opacity: 0, offset: 0.6 }, { transform: near, opacity: 0 }], bye); play(neu, [{ transform: tile, opacity: 0 }, { opacity: 1, offset: 0.55 }, { transform: still, opacity: 1 }]); }
  else if (kind === 'out') { play(old, [{ transform: still, opacity: 1 }, { opacity: 0, offset: 0.75 }, { transform: tile, opacity: 0 }], bye); play(neu, [{ transform: near, opacity: 0 }, { opacity: 0, offset: 0.25 }, { transform: still, opacity: 1 }]); }
  else if (kind === 'next' || kind === 'prev') { const d = kind === 'next' ? 1 : -1; play(old, [{ transform: still }, { transform: T(-d * w, 0, 1) }], bye); play(neu, [{ transform: T(d * w, 0, 1) }, { transform: still }]); }
  else { bye(); if (old || wasList) play(neu, [{ opacity: 0 }, { opacity: 1 }], null, 300); }
  drawSky(kind || 'fade', k); chrome(); remember(); warmKids();
}
// how many times the phone's back gesture has somewhere to go before it leaves the site
const away = (d) => (prefs.home && Math.min(d, Mega.deepest || d) === Math.min(prefs.home, Mega.deepest || d) ? 0 : 1);
const steps = () => (page === 'list' ? 1 : page === 'mega' ? away(Mega.depth) + (Mega.whole || Mega.moving ? 0 : 1) : via && via.path === key(cur.path) ? 1 + away(via.d) : cur.path.length);
const back = () => { if (page === 'mega') { if (!Mega.whole) Mega.level(Mega.depth); return; } if (page === 'board' && via && via.path === key(cur.path)) { openMega(via.d, cur.path); return; } if (page === 'list') { page = 'board'; go(cur.id, cur.path); } else if (cur.path.length) go(cur.id, cur.path.slice(0, -1), 'out'); };
const home = () => goHome();
function hop(d) {
  if (!cur.path.length) return; const up = cur.path.slice(0, -1), k = cur.path[cur.path.length - 1], par = at(cur.id, up);
  for (let q = 1; q < 8; q++) { const j = (k + d * q + 16) % 8; if (par.kids[j]) { go(cur.id, [...up, j], d > 0 ? 'next' : 'prev'); return; } }
}
function hideHint() { const h = stage.querySelector('.hint'); if (h) h.remove(); if (!prefs.seen) { prefs.seen = true; } }

// ---------- keeping what you type above the phone's keyboard ----------
const touch = matchMedia('(pointer:coarse)'); let lifted = null, tall = 0, low = 0, dropTimer = 0;
const seen = () => Math.min(innerHeight, window.visualViewport ? visualViewport.height + visualViewport.offsetTop : innerHeight);
// el is what has to stay in sight; box is what moves to make that happen
function lift(el, box) {
  clearTimeout(dropTimer); if (!lifted) { tall = innerHeight; low = 0; app.style.height = tall + 'px'; app.style.bottom = 'auto'; } if (lifted && lifted.box !== box) lifted.box.style.transform = '';
  lifted = { el, box }; place();
}
function place() {
  if (!lifted) return; const now = seen(), up = tall - now > 90; if (up) low = tall - now;
  // Some frames never say how big the keyboard is. On a touch screen, assume it takes a little over half.
  const line = up ? now : touch.matches && !low ? tall * 0.46 : tall, { style } = lifted.box, was = style.transform;
  style.transition = 'none'; style.transform = ''; const r = lifted.el.getBoundingClientRect(); style.transform = was; lifted.box.getBoundingClientRect(); style.transition = ''; // where it sits when nothing is moved
  const by = Math.max(0, Math.min(r.bottom + 10 - line, r.top - 52)); lifted.box.style.transform = by ? 'translateY(' + -by + 'px)' : '';
}
function drop(now) {
  clearTimeout(dropTimer); const f = () => { if (!lifted) return; lifted.box.style.transform = ''; lifted = null; app.style.height = app.style.bottom = ''; if (scrollY || scrollX) scrollTo(0, 0); };
  if (now) f(); else dropTimer = setTimeout(f, 60); // moving straight on to the next square must not bounce
}
function keyboard() {
  if (!lifted) return; const gone = low && tall - seen() < 60;
  if (gone) { low = 0; const a = document.activeElement; if (a && a.matches('input,textarea')) a.blur(); drop(true); if (lay) fill(lay); } else place();
}
if (window.visualViewport) { visualViewport.addEventListener('resize', keyboard); visualViewport.addEventListener('scroll', keyboard); }
addEventListener('resize', keyboard);
over.addEventListener('focusin', (e) => { const f = e.target.closest('.fld'); if (f) lift(f, f.closest('.sheet')); });
over.addEventListener('focusout', (e) => { if (e.target.closest('.fld')) drop(); });

// ---------- writing ----------
function wrapped(text, w, fam, size) { mc.font = '700 ' + size + ' "' + fam + '"'; return wrap(text.split(' '), w).length; }
const pathOf = (i) => (i === 4 ? cur.path : [...cur.path, kid(i)]);
function edit(i, auto) {
  commit(); hideHint(); const c = lay.children[i], n = at(cur.id, pathOf(i)), a = document.createElement('textarea'), me = at(cur.id, cur.path), tip = n || i === 4 ? '' : idea(cur.path, (me && me.kids) || none(), kid(i));
  a.value = n ? n.t : tip; if (i === 4) a.placeholder = cur.path.length ? 'What is it for?' : ASK; a.maxLength = 80; a.rows = 1; a.setAttribute('aria-label', i === 4 ? 'Name' : 'Square ' + (kid(i) + 1)); a.setAttribute('enterkeyhint', 'next'); a.autocomplete = 'off';
  // a suggestion reached with Enter only stays if Enter is pressed again
  ed = { i, cell: c, a, where: cur, skip: auto ? tip : '' }; c.classList.add('on'); c.append(a);
  const st = styleAt(cur.id, cur.path), fam = face(st.font, st.look), w = c.clientWidth - 16, h = c.clientHeight;
  const size = () => { a.value = a.value.replace(/\n/g, ' '); a.style.fontSize = Math.max(16, fit(a.value || a.placeholder || 'Aa', w, h - 20, baseSize(w + 16, h, fam, i === 4), fam, i === 4)) + 'px'; a.style.height = 'auto'; a.style.height = a.scrollHeight + 'px'; if (!a.value && a.placeholder) a.style.height = Math.min(h - 8, parseFloat(a.style.fontSize) * 1.2 * wrapped(a.placeholder, w, fam, a.style.fontSize) + 4) + 'px'; };
  a.oninput = size; size(); lift(c, stage); a.focus({ preventScroll: true }); a.setSelectionRange(tip ? 0 : a.value.length, a.value.length);
  a.onblur = () => commit();
  a.onkeydown = (e) => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); const t = a.value.trim(); ed.skip = ''; commit(); if (t) nextEmpty(i); } else if (e.key === 'Escape') { e.stopPropagation(); a.value = n ? n.t : ''; commit(); } };
}
function commit() {
  if (!ed) return; const { i, cell, a, where, skip } = ed; ed = null;
  const t = skip && a.value.trim() === skip ? '' : a.value.trim(), p = i === 4 ? where.path : [...where.path, kid(i)], n = at(where.id, p); a.onblur = null; a.remove(); cell.classList.remove('on'); drop();
  if (root(where.id)) {
    if (t && !n) { put(where.id, p, mk(t)); Store.touch(where.id); }
    else if (n && t && t !== n.t) { n.t = t; Store.touch(where.id); }
    else if (n && !t && p.length && !count(n) && i !== 4) { put(where.id, p, null); Store.touch(where.id); }
    else if (n && !t && !p.length && n.t) { n.t = ''; Store.touch(where.id); }
  }
  if (lay && lay.contains(cell)) fill(lay);
}
function nextEmpty(i) { const me = at(cur.id, cur.path), ks = (me && me.kids) || none(), from = i === 4 ? 0 : kid(i) + 1; for (let q = 0; q < 8; q++) { const j = (from + q) % 8; if (!ks[j]) { edit(j < 4 ? j : j + 1, true); return; } } }

// ---------- ticking ----------
function tick(i) {
  const p = pathOf(i), n = at(cur.id, p), was = full(n); if (!n) return; hideHint();
  n.d = was ? (named(n).length ? false : null) : true; Store.touch(cur.id); fill(lay);
  if (was) return;
  const all = named(at(cur.id, cur.path)); if (all.length > 3 && all.every(full)) puffs(4, true); else if (ticks++ % 5 === 0) puffs(i, false);
}
function puffs(i, big) {
  const w = stage.clientWidth / 3, h = stage.clientHeight / 3, x = big ? w * 1.5 : (i % 3) * w + w - 20, y = 48 + (big ? h * 1.5 : Math.floor(i / 3) * h + 22);
  (big ? ['🌈', '💚', '💚', '🌱', '💚', '💚'] : ['💚', '💚', '💚']).forEach((e, q) => {
    const f = document.createElement('i'), first = big && !q; f.textContent = e;
    f.style.cssText = 'left:' + (x + (big && q ? (q - 3.2) * Math.min(w, 170) * 0.42 : 0)) + 'px;top:' + y + 'px;font-size:' + (first ? 60 : 17 + (q * 5) % 9) + 'px;--dx:' + (first ? 0 : (q % 2 ? -1 : 1) * (14 + q * 13)) + 'px;--dy:-' + (130 + (q * 37) % 80) + 'px;animation-duration:' + (2.4 + q * 0.25) + 's;animation-delay:' + q * 0.14 + 's';
    f.onanimationend = () => f.remove(); floats.append(f);
  });
}

// ---------- pinch, scroll and drag ----------
const pts = new Map(); let pinch = null, drag = null, lastPinch = 0;
const mid = () => { const [a, b] = [...pts.values()], r = stage.getBoundingClientRect(); return { x: (a.x + b.x) / 2 - r.left, y: (a.y + b.y) / 2 - r.top, d: Math.max(24, Math.hypot(a.x - b.x, a.y - b.y)) }; };
stage.addEventListener('pointerdown', (e) => {
  if (e.button || e.target.closest('textarea')) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pts.size === 2) { clearTimeout(hold); sx = null; drag = null; if (ed) commit(); trail = []; pinch = { ...mid(), d0: mid().d, held: page === 'mega' }; lastPinch = Date.now(); }
  else if (pts.size === 1 && page === 'mega') drag = { x: e.clientX, y: e.clientY, far: false };
});
addEventListener('pointermove', (e) => {
  const p = pts.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
  if (pinch && pts.size >= 2) {
    const m = mid(); lastPinch = Date.now();
    if (!pinch.held) { // still on a card: closing the fingers steps back into the mega grid, opening them goes into a square
      const r = m.d / pinch.d0; if (sheet) return;
      if (r < 0.93) { zoomOut(true); pinch.held = true; }
      else if (r > 1.25 && !pinch.done) { pinch.done = true; const i = Math.floor(pinch.y / (stage.clientHeight / 3)) * 3 + Math.floor(pinch.x / (stage.clientWidth / 3)); if (i >= 0 && i < 9 && i !== 4 && at(cur.id, pathOf(i))) go(cur.id, pathOf(i), 'in'); }
    } else { Mega.pan(m.x - pinch.x, m.y - pinch.y); Mega.zoom(m.x, m.y, m.d / pinch.d); }
    Object.assign(pinch, m);
  } else if (drag && page === 'mega') { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 8) drag.far = true; if (drag.far) { trail = []; Mega.pan(dx, dy); } }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => {
  if (!pts.delete(e.pointerId)) return;
  if (pinch && pts.size < 2) { const m = page === 'mega'; pinch = null; lastPinch = Date.now(); drag = null; if (m) Mega.rest(); }
  if (!pts.size) { if (drag && drag.far) { lastPinch = Date.now(); if (page === 'mega') Mega.rest(); } drag = null; stage.querySelectorAll('.gone').forEach((x) => x.remove()); }
});
let wheelRest = 0, wheelSum = 0, wheelAt = 0;
stage.addEventListener('wheel', (e) => {
  if (sheet || ed) return; e.preventDefault(); const r = stage.getBoundingClientRect(), now = Date.now(); if (now - wheelAt > 300) wheelSum = 0; wheelAt = now;
  const d = clampWheel(e.deltaY * (e.deltaMode === 1 ? 18 : 1) * (e.ctrlKey ? 4 : 1));
  if (page === 'mega') { if (now < wheelRest) return; trail = []; const inside = Mega.zoom(e.clientX - r.left, e.clientY - r.top, Math.exp(-d / 420)); if (inside) wheelRest = now + 900; clearTimeout(restTimer); restTimer = setTimeout(() => { if (page === 'mega') Mega.rest(); }, 220); return; }
  if (now < wheelRest) return; wheelSum += d; if (wheelSum > 110) { wheelRest = now + 700; wheelSum = 0; zoomOut(); }
}, { passive: false });
let restTimer = 0; const clampWheel = (x) => Math.max(-160, Math.min(160, x));
for (const t of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(t, (e) => { // Safari's own trackpad pinch
  e.preventDefault(); if (touch.matches || sheet) return; if (t === 'gesturestart') { gs = 1; return; } if (t === 'gestureend') { if (page === 'mega') Mega.rest(); return; }
  if (page === 'mega') { const r = stage.getBoundingClientRect(); Mega.zoom(e.clientX - r.left, e.clientY - r.top, e.scale / gs); gs = e.scale; } else if (e.scale < 0.9) { gs = e.scale; zoomOut(true); }
}, { passive: false });
let gs = 1;
megaEl.addEventListener('click', (e) => { if (Date.now() - lastPinch < 350 || Mega.moving) return; if (sheet) { closeSheet(); return; } const r = stage.getBoundingClientRect(), x = Mega.hit(e.clientX - r.left, e.clientY - r.top); if (x) Mega.enter(x); });

// ---------- touch, hold, swipe ----------
let sx = null, sy = 0, hold = 0;
const cellOf = (e) => { const c = e.target.closest('.cell'); return c && lay && lay.contains(c) ? +c.dataset.i : -1; };
stage.addEventListener('pointerdown', (e) => {
  if (e.button || pts.size > 1 || page !== 'board') return; sx = e.clientX; sy = e.clientY; swiped = false; clearTimeout(hold); const i = cellOf(e);
  if (i >= 0 && e.target.closest('.hit') && at(cur.id, pathOf(i))) hold = setTimeout(() => { held = Date.now(); if (navigator.vibrate) navigator.vibrate(12); options(cur.id, pathOf(i), i); }, 480);
});
stage.addEventListener('pointermove', (e) => {
  if (sx == null || pts.size > 1) return; const x = e.clientX - sx, y = Math.abs(e.clientY - sy); if (Math.hypot(x, y) > 10) clearTimeout(hold);
  if (Math.abs(x) > 56 && y < 70 && !ed && cur.path.length) { sx = null; swiped = true; hop(x < 0 ? 1 : -1); }
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => { clearTimeout(hold); sx = null; if (swiped) setTimeout(() => { swiped = false; }, 90); });
stage.addEventListener('contextmenu', (e) => { const i = cellOf(e); if (e.target.closest('textarea')) return; e.preventDefault(); if (i >= 0 && at(cur.id, pathOf(i)) && sheet !== 'opts') options(cur.id, pathOf(i), i); });
stage.addEventListener('mousedown', (e) => { if (ed && !e.target.closest('textarea')) e.preventDefault(); });
stage.addEventListener('click', (e) => {
  if (swiped || page !== 'board' || Date.now() - held < 700 || Date.now() - lastPinch < 350) return; const i = cellOf(e); if (i < 0 || e.target.closest('textarea')) return;
  if (e.target.closest('.tk')) { commit(); tick(i); return; }
  if (sheet) { closeSheet(); return; }
  const n = at(cur.id, pathOf(i)); if (ed && ed.i !== i && !n) { edit(i); return; } if (i === 4 || !n) edit(i); else go(cur.id, pathOf(i), 'in');
});
addEventListener('keydown', (e) => {
  if (e.target.closest('input,textarea')) { if (e.key === 'Escape' && !ed) closeSheet(); return; }
  if (e.key === 'Escape') { if (sheet) closeSheet(); else back(); }
  else if (!sheet && page !== 'list' && e.key === '-') { if (page === 'board' || !Mega.last) zoomStep(); } else if (!sheet && page === 'mega' && (e.key === '+' || e.key === '=')) zoomIn();
  else if (!sheet && page === 'board' && e.key === 'ArrowRight') hop(1); else if (!sheet && page === 'board' && e.key === 'ArrowLeft') hop(-1);
});

// ---------- sheets ----------
let tg = null, hide = false;
function closeSheet() { if (!sheet) return; if (sheet === 'intro') { film.stop(); film = null; prefs.intro = 2; Store.persist(); } sheet = null; tg = null; over.innerHTML = ''; stage.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel')); chrome(); }
function show(name, html, veil = true) { commit(); sheet = name; over.innerHTML = (veil ? '<button class="veil" data-act="close" aria-label="Close"></button>' : '') + html; chrome(); }
function menu() {
  toastEl.hidden = true;
  show('menu', '<nav class="drawer"><p class="dn"><img src="' + MARK + 'mark-small.svg" alt="">' + SITE + '<small>' + TAGLINE + '</small></p><button class="mi" data-act="new">New ' + WORD + '</button><button class="mi" data-act="list">My plans<em>' + Store.live().length + '</em></button><button class="mi" data-act="intro">How it works</button>' + homes()
    + Site.foot() + '</nav>');
}
let film = null;
function intro() {
  closeSheet(); hideHint();
  show('intro', '<section class="film" role="dialog" aria-label="How ' + SITE + ' works"><canvas id="film" role="img" aria-label="Cards for a year, a week, the groceries and the gym, opening into each other and then all seen at once"></canvas><p id="cap" aria-live="polite"></p><button class="bt quiet" id="begin" data-act="begin">Start your plans</button><button class="ib shut" data-act="close" aria-label="Close"><svg viewBox="0 0 22 22"><path d="m5.500 5.500 11 11m0-11-11 11"/></svg></button></section>');
  film = Intro.start({ canvas: $('film'), year: YEAR, site: SITE, name: TAGLINE, mark: MARK + 'mark.svg', scenes: Object.fromEntries(Object.entries(SCENES).map(([k, v]) => [k, { c: v[1], k: v[2], d: has(k, 'd') }])), order: [...PLACES, ...GROUPS[1][1], ...GROUPS[2][1]], big: flat, small: thumb, still: calm.matches,
    onCaption: (t) => { $('cap').textContent = t; }, onEnd: () => { $('begin').className = 'bt go'; } });
}
function options(id, path, i) {
  tg = { id, path }; const n = at(id, path); hideHint();
  show('opts', '<section class="sheet"><input class="fld" id="rename" maxlength="80" aria-label="Name" value="' + esc(n.t) + '"><div class="row"><button class="bt" data-act="optlook">Change its look</button><button class="bt red" data-act="ask">Delete</button></div></section>');
  if (i != null && i !== 4) lay.children[i].classList.add('sel');
  const f = $('rename'); f.oninput = () => { if (f.value.trim() || !path.length) { n.t = f.value.trim(); Store.touch(id); if (lay) fill(lay); if (i != null && i !== 4) lay.children[i].classList.add('sel'); if (page === 'list') drawList(); } };
  f.onkeydown = (e) => { if (e.key === 'Enter') closeSheet(); };
}
function ask() {
  const n = at(tg.id, tg.path), c = count(n);
  const keep = tg; show('del', '<section class="sheet"><h2>Delete ' + esc(title(n)) + '?</h2><p>' + (c ? (c === 1 ? 'The square inside it goes too.' : 'The ' + c + ' squares inside it go too.') : 'It has nothing inside it.') + '</p><div class="row"><button class="bt" data-act="close">Keep it</button><button class="bt fill" data-act="yes">Delete</button></div></section>'); tg = keep;
}
function removeIt() {
  const { id, path } = tg, n = at(id, path), name = title(n), here = page === 'board' && cur.id === id && path.length <= cur.path.length && path.every((x, i) => x === cur.path[i]);
  closeSheet();
  if (!path.length) {
    Store.remove(id); if (!Store.live().length) Store.add(mk('', false, 'hills', none()));
    if (cur.id === id) cur = { id: Store.live()[0].id, path: [] }; openList(); remember();
    say(name + ' deleted', () => { Store.restore(id); openList(); });
  } else {
    if (here) go(id, path.slice(0, -1), 'out');
    put(id, path, null); Store.touch(id); setTimeout(() => { if (lay && !ed) fill(lay); }, here ? DUR : 0);
    say(name + ' deleted', () => { const up = at(id, path.slice(0, -1)); if (!up) return; if (up.kids && up.kids[path[path.length - 1]]) { const j = up.kids.indexOf(null); if (j < 0) { say('That square is taken now'); return; } up.kids[j] = n; } else put(id, path, n); Store.touch(id); if (lay && !ed) fill(lay); });
  }
}
function lookSheet() {
  if (page === 'mega') { show('homes', '<section class="sheet"><div class="hd0"><button class="lnk" data-act="close">Done</button></div>' + homes() + '</section>', false); return; }
  tg = { id: cur.id, path: cur.path }; const n = at(cur.id, cur.path), st = styleAt(cur.id, cur.path), ph = isPhoto(st.look), keep = over.querySelector('.lks'), x = keep ? keep.scrollLeft : null;
  const own = cur.path.length && n && (n.look || n.font), mine = tg;
  const tile = (k) => '<button class="lk' + (st.look === k ? ' cur' : '') + '" data-act="scene" data-v="' + k + '" aria-pressed="' + (st.look === k) + '"><span class="th" style="background-image:url(' + thumb(k) + ')"></span>' + (isPhoto(k) ? 'Photo' : SCENES[k][0]) + '</button>';
  const html = '<section class="sheet lookp"' + (sheet === 'look' ? ' style="animation:none"' : '') + '><div class="hd"><h2>' + esc(title(n)) + '</h2><button class="lnk" data-act="close">Done</button></div><div class="grp">' + GROUPS.map((x) => '<button data-act="group" data-v="' + x[1][0] + '">' + x[0] + '</button>').join('') + '</div><div class="lks"><label class="lk up"><span class="th"><svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></span>Add photo<input type="file" id="photo" accept="image/*"></label>'
    + Store.photoLooks().map(tile).join('') + (!ph && !GROUPS.some((x) => x[1].includes(st.look)) ? tile(st.look) : '') + GROUPS.map((x) => x[1].map(tile).join('')).join('')
    + '</div><div class="fts">' + [['serif', 'Book'], ['sans', 'Plain'], ['hand', 'Hand']].map(([k, t]) => '<button class="ft f-' + k + (st.font === k ? ' cur' : '') + '" data-act="font" data-v="' + k + '" aria-pressed="' + (st.font === k) + '">' + t + '</button>').join('') + (own ? '<button class="lnk" data-act="match">Match the one above</button>' : '') + '</div></section>';
  show('look', html, false); tg = mine; const s = over.querySelector('.lks'), c = s.querySelector('.cur'); s.scrollLeft = x != null ? x : c ? Math.max(0, c.offsetLeft - 100) : 0;
  const mark = () => { const w = [...s.querySelectorAll('.lk[data-v]')], e = w.find((x) => x.offsetLeft + 35 > s.scrollLeft + 10) || w[0], end = s.scrollLeft + s.clientWidth > s.scrollWidth - 12, n = end ? 2 : Math.max(0, GROUPS.findIndex((x) => x[1].includes(e.dataset.v))); over.querySelectorAll('.grp button').forEach((b, i) => { b.className = i === n ? 'cur' : ''; }); };
  s.onscroll = mark; mark();
  $('photo').onchange = (e) => usePhoto(e.target.files[0]);
}
function setLook(o) { const n = at(cur.id, cur.path); Object.assign(n, o); Store.touch(cur.id); settle(); fill(lay); drawSky('fade'); lookSheet(); }
async function usePhoto(file) {
  if (!file) return; const where = cur, n = at(where.id, where.path); say('Adding your photo');
  let p; try { p = await Store.photo(file); } catch (e) { say('That file could not be opened as a photo'); return; }
  n.look = p.look; Store.touch(where.id); if (same(where, cur) && page === 'board') { settle(); fill(lay); drawSky('fade'); chrome(); if (sheet === 'look') lookSheet(); }
  const up = await p.uploaded, m = at(where.id, where.path);
  if (up && m && m.look === p.look) { m.look = up; if (scene && scene.look === p.look) scene.look = up; Store.touch(where.id); }
  say(up ? 'Photo saved' : p.kept ? 'Photo saved on this device' : 'This browser cannot keep the photo after you close it');
}

// ---------- share ----------
const line = () => SITE + ' - ' + (prefs.who.trim() || TAGLINE) + '. Create your own ' + WORD + '.';
function shareSheet() {
  show('share', '<section class="sheet shr"><canvas id="card" width="' + (wide() ? 1620 : 1080) + '" height="' + (wide() ? 1060 : 1620) + '" role="img" aria-label="Picture of what is on screen"></canvas><div class="sinfo"><p class="line" id="line"></p><label class="wl">Your name<input class="fld" id="who" maxlength="24" autocomplete="off" value="' + esc(prefs.who) + '"></label><button class="sw' + (hide ? ' yes' : '') + '" data-act="hide" role="switch" aria-checked="' + hide + '"><i></i>Hide my words</button></div><div class="row">' + (Site.canShare ? '<button class="bt" data-act="save">Save picture</button><button class="bt go" data-act="send">Share</button>' : '<button class="bt" data-act="copy">Copy the text</button><button class="bt go" data-act="save">Save picture</button>') + '</div></section>');
  $('line').textContent = line(); $('who').oninput = (e) => { prefs.who = e.target.value; Store.persist(); $('line').textContent = line(); drawCard(); }; drawCard();
}
let cardRun = 0, cardBlob = null;
async function drawCard() {
  const cv = $('card'), run = ++cardRun; cardBlob = null; if (!cv) return; const m = 40, foot_ = 110, W = cv.width, H = Math.round((W - 2 * m) * Math.max(0.45, Math.min(1.9, stage.clientHeight / stage.clientWidth))) + m + foot_, g = cv.getContext('2d'), bw = W - 2 * m, bh = H - m - foot_, many = page === 'mega', st = styleAt(cur.id, cur.path), one = many ? null : Mega.card(cur.id, cur.path);
  await Promise.all([...(many ? Mega.pictures(bw / stage.clientWidth) : [one.big]).map(Cards.ready), ...['500 40px "Alegreya"', '700 40px "Alegreya"', '500 40px "' + face(st.font, st.look) + '"', '700 40px "' + face(st.font, st.look) + '"'].map((f) => document.fonts.load(f))]).catch(() => {});
  if (run !== cardRun || !$('card')) return; if (cv.height !== H) cv.height = H; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
  g.fillStyle = '#fbf8ef'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.roundRect(m, m, bw, bh, 20); g.clip(); g.fillStyle = '#dfe5d6'; g.fillRect(m, m, bw, bh); g.translate(m, m);
  if (many) Mega.picture(g, bw, bh, { hide }); else Cards.draw(g, { ...one, only: false, done: false, lo: floor(st.look), soft: true, hide, x: 0, y: 0, w: bw, h: bh });
  g.restore(); g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#1d2f27'; let s = 48; do { g.font = '500 ' + s + 'px "Alegreya"'; s -= 1; } while (g.measureText(line()).width > W - 90 && s > 20); g.fillText(line(), W / 2, H - foot_ / 2);
  cv.toBlob((b) => { if (run === cardRun) cardBlob = b; }, 'image/jpeg', 0.92); // ready before the tap: phones refuse to share after a wait
}
function savePicture() { if (!cardBlob) { say('One moment, the picture is still being made'); return; } Site.download(cardBlob, 'my-plan.jpg'); closeSheet(); say('Picture saved'); }
async function sendPicture() { if (!cardBlob) { say('One moment, the picture is still being made'); return; } try { await Site.share(cardBlob, line()); closeSheet(); } catch (e) { if (e.name !== 'AbortError') say('Your phone would not share it. Save the picture instead'); } }

// ---------- my plans ----------
function mini(id) {
  const st = styleAt(id, []), me = root(id), ks = me.kids || none();
  return '<span class="pic f-' + st.font + tone(st.look) + '" style="--k:' + centre(st.look) + ';--lo:' + floor(st.look) + ';background-image:url(&quot;' + esc(art(st.look)) + '&quot;)">' + Array.from({ length: 9 }, (_, i) => { const n = i === 4 ? me : ks[kid(i)]; return '<span class="cell ' + (i === 4 ? 'mid' : 'o') + (n && n.t ? '' : ' empty') + (i !== 4 && full(n) ? ' full' : '') + '" style="--m:' + (1 - frac(n)) + '"><span class="v"></span><span class="h"></span><span class="tx"' + (n && /\S{9}/.test(n.t) ? ' style="font-size:8px"' : '') + '><span>' + esc(n ? n.t : '') + '</span></span></span>'; }).join('') + '</span>';
}
function drawList() {
  shelf.innerHTML = Store.live().map((p) => { const t = esc(title(p.root)); return '<div><button class="thb" data-act="open" data-v="' + p.id + '" aria-label="Open ' + t + '">' + mini(p.id) + '</button><div class="cap"><span>' + t + '</span><button class="ib dots" data-act="opt" data-v="' + p.id + '" aria-label="Options for ' + t + '"><svg viewBox="0 0 22 22"><circle cx="4.5" cy="11" r="1.7"/><circle cx="11" cy="11" r="1.7"/><circle cx="17.5" cy="11" r="1.7"/></svg></button></div></div>'; }).join('')
    + '<div><button class="thb" data-act="new"><span class="pic new"><b>+</b>New ' + WORD + '</span></button></div>';
}
function openList() { commit(); settle(); closeSheet(); via = null; if (Mega.on) Mega.close(); page = 'list'; cur = { id: cur.id, path: [] }; if (lay) { lay.remove(); lay = null; } stage.hidden = true; shelf.hidden = false; drawSky('fade'); chrome(); drawList(); }
function newPlan() {
  const blank = Store.live().find((p) => !p.root.t && !count(p.root)); if (blank) { go(blank.id, []); edit(4); return; }
  const used = Store.live().map((p) => p.root.look), look = PLACES.find((l) => !used.includes(l)) || PLACES[Store.live().length % PLACES.length];
  const id = Store.add(mk('', false, look, none())); go(id, []); edit(4);
}

// ---------- messages ----------
let tt = 0;
function say(text, undo) { clearTimeout(tt); toastEl.innerHTML = '<span></span>' + (undo ? '<button>Undo</button>' : ''); toastEl.firstChild.textContent = text; if (undo) toastEl.lastChild.onclick = () => { toastEl.hidden = true; undo(); }; toastEl.className = sheet ? 'high' : ''; toastEl.hidden = false; tt = setTimeout(() => { toastEl.hidden = true; }, undo ? 7000 : 2600); }

const ACT = {
  menu, back, home, more: () => options(cur.id, cur.path), look: () => (sheet === 'look' ? closeSheet() : lookSheet()), share: () => (sheet === 'share' ? closeSheet() : shareSheet()),
  close: () => { if (Date.now() - held > 700) closeSheet(); }, new: newPlan, list: openList, intro, zoom: zoomStep, zoomin: zoomIn, sethome: setHome, begin: newPlan, group: (v) => { const s = over.querySelector('.lks'); s.scrollTo({ left: s.querySelector('[data-v="' + v + '"]').offsetLeft - 18, behavior: calm.matches ? 'auto' : 'smooth' }); },
  open: (v) => go(v, []), opt: (v) => options(v, []), ask, yes: removeIt,
  optlook: () => { const { id, path } = tg; held = 0; closeSheet(); if (page === 'list') go(id, []); else if (path.length > cur.path.length) go(id, path, 'in'); lookSheet(); },
  scene: (v) => setLook({ look: v }), font: (v) => setLook({ font: v }), match: () => setLook({ look: null, font: null }),
  hide: () => { hide = !hide; const b = over.querySelector('.sw'); b.classList.toggle('yes', hide); b.setAttribute('aria-checked', hide); drawCard(); },
  copy: async () => { try { await navigator.clipboard.writeText(line()); say('Copied'); } catch (e) { say('This browser would not copy. The text is: ' + line()); } }, save: savePicture, send: sendPicture,
};
Object.assign(ACT, Site.actions({ show, say, close: closeSheet, list: openList, photo: () => { drawSky(); if (page === 'list') drawList(); if (page === 'mega') Mega.refresh(); } }));
app.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b.dataset.v); });

// ---------- start ----------
function start(fresh) {
  if (prefs.home && !(prefs.cur && prefs.cur.path.length)) { cur = { id: prefs.cur && root(prefs.cur.id) ? prefs.cur.id : Store.live()[0].id, path: [] }; openMega(prefs.home); if (prefs.intro !== 2) intro(); return; }
  let c = prefs.cur; if (!c || !root(c.id) || !at(c.id, c.path)) c = { id: Store.live()[0].id, path: [] };
  go(c.id, c.path); if (fresh && !prefs.seen) { const p = document.createElement('p'); p.className = 'hint'; p.textContent = 'Tap a square to open it. Hold it to change it.'; stage.append(p); }
  if (prefs.intro !== 2) intro();
}
Store.on((changed) => {
  if (!changed) return; if (!Store.live().length) Store.add(mk('', false, 'hills', none()));
  const film_ = sheet === 'intro';
  if (page === 'list') { if (!root(cur.id)) cur = { id: Store.live()[0].id, path: [] }; drawList(); return; }
  if (!root(cur.id) || !at(cur.id, cur.path)) { ed = null; go(Store.live()[0].id, []); if (film_) intro(); return; }
  if (page === 'mega') { Mega.refresh(); drawSky(); if (!sheet) chrome(); return; }
  if (!ed) { fill(lay); drawSky(); if (scene.look !== styleAt(cur.id, cur.path).look) drawSky('fade'); if (!sheet) chrome(); }
});
let rs = 0;
addEventListener('resize', () => { clearTimeout(rs); rs = setTimeout(() => { if (ed || lifted) return; settle(); if (page === 'mega') Mega.refresh(); if (lay) fill(lay); if (scene) paint(scene, scene.look); if (!sheet) chrome(); if (page === 'list') drawList(); }, 120); });
addEventListener('pagehide', commit); document.addEventListener('visibilitychange', () => { if (document.hidden) commit(); });

const known = Store.load() && ![...plans.values()].every((p) => p.at === 0); // samples nobody has touched are replaced by the newest ones
if (!known) { Store.seed(samples().map((r, i) => ({ id: 'sample' + (i + 1), made: i + 1, at: 0, root: r }))); }
start(!known);
if (document.fonts) document.fonts.ready.then(() => { fits.clear(); Cards.forget(); Mega.redraw(); if (lay && !ed) fill(lay); });
if (document.fonts) document.fonts.addEventListener('loadingdone', () => { fits.clear(); Cards.forget(); Mega.redraw(); if (lay && !ed) fill(lay); });
}
