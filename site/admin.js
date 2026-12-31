// The owner's page: reads the anonymous counts back from GoatCounter. The key that opens them is typed in by the owner and kept in that
// browser only. Nothing here is secret and nothing links here. admin.html?sample shows made-up numbers, and says so.
(() => {
  const main = document.getElementById('main'), acct = (window.GOLEOR || {}).stats || '', site = 'https://' + acct + '.goatcounter.com', sample = new URLSearchParams(location.search).has('sample');
  const KEY = 'goleor-key', MINE = 'goleor-mine', BEGAN = new Date(2026, 11, 31), DAY = 864e5, esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';'), num = (n) => n.toLocaleString();
  const SPAN = { today: ['Today', 1, 'By this time yesterday'], week: ['7 days', 7, '7 days before'], month: ['30 days', 30, '30 days before'], all: ['All', 0, ''] };
  let span = 'week', run = 0, key = localStorage.getItem(KEY) || '';
  const midnight = (back = 0) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - back); };
  const iso = (d) => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((x) => String(x).padStart(2, '0')).join('-'), short = (s) => new Date(s + 'T12:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  const top = () => '<header><img src="logo/mark-small.svg" alt=""><h1>Goleor numbers</h1>', wait = (ms) => new Promise((r) => setTimeout(r, ms));

  // ---------- reading: one question at a time, because GoatCounter allows four a second ----------
  let queue = Promise.resolve(), last = 0;
  function get(path, args) {
    const job = queue.then(async () => {
      for (let go = 0; ; go++) {
        await wait(Math.max(0, last + 270 - Date.now())); last = Date.now();
        const r = await fetch(site + '/api/v0/stats/' + path + '?' + new URLSearchParams(args), { headers: { Authorization: 'Bearer ' + key } });
        if (r.status === 429 && go < 4) { await wait(1100); continue; } if (r.status === 404 && !go) continue; // the first question a new key asks is answered “not found”
        if (!r.ok) { const e = new Error('answer ' + r.status); e.status = r.status; throw e; } return r.json();
      }
    });
    queue = job.catch(() => {}); return job;
  }
  const hits = async (start, end) => Object.fromEntries((await get('hits', { start: start.toISOString(), end: end.toISOString(), limit: 100 })).hits.map((h) => [h.path, h]));
  const list = async (page, id, r, limit) => (id == null ? [] : (await get(page, { start: r[0].toISOString(), end: r[1].toISOString(), include_paths: id, limit })).stats || []);
  async function load(k) {
    const now = new Date(), days = SPAN[k][1], r = [days ? midnight(days - 1) : BEGAN, now], ago = days && [new Date(r[0] - days * DAY), new Date(now - days * DAY)];
    const h = await hits(...r), was = ago ? await hits(...ago) : null, id = (n) => (h[n] || {}).path_id;
    return { r, h, was, places: await list('locations', id('/'), r, 100), boards: await list('locations', id('first-board'), r, 100), refs: await list('toprefs', id('/'), r, 12), systems: await list('systems', id('/'), r, 8) };
  }

  // ---------- drawing ----------
  function series(d, name) {
    const got = Object.fromEntries(((d.h[name] || {}).stats || []).map((s) => [s.day, s]));
    if (span === 'today') { const s = got[iso(d.r[0])], n = new Date().getHours(); return Array.from({ length: n + 1 }, (_, i) => [new Date(2000, 0, 1, i).toLocaleTimeString(undefined, { hour: 'numeric' }), s && s.hourly ? s.hourly[i] || 0 : 0]); }
    const days = []; for (let t = new Date(d.r[0]); t <= d.r[1]; t.setDate(t.getDate() + 1)) { const k = iso(t); days.push([k, (got[k] || {}).daily || 0]); }
    const size = days.length > 400 ? 30 : days.length > 45 ? 7 : 1; if (size === 1) return days.map(([k, n]) => [short(k), n]);
    const out = []; for (let i = 0; i < days.length; i += size) { const x = days.slice(i, i + size); out.push([short(x[0][0]) + ' to ' + short(x[x.length - 1][0]), x.reduce((a, y) => a + y[1], 0)]); } return out;
  }
  const ceil = (n) => { if (n <= 4) return 4; const p = 10 ** Math.floor(Math.log10(n)); return [1, 2, 4, 5, 8, 10].map((x) => x * p).find((x) => x >= n && x % 2 === 0) || 10 * p; };
  function columns(title, s) {
    const most = ceil(Math.max(...s.map((x) => x[1])));
    return '<section class="card"><h2>' + title + '</h2><div class="plot"><div class="grid" style="top:0"><i>' + num(most) + '</i></div><div class="grid" style="top:50%"><i>' + num(most / 2) + '</i></div><div class="cols">' + s.map(([t, n]) => '<button data-tip="' + esc(t + ': ' + num(n)) + '" aria-label="' + esc(t + ': ' + num(n)) + '"><i style="height:' + n / most * 100 + '%"></i></button>').join('') + '</div></div><div class="ends"><span>' + esc(s[0][0].split(' to ')[0]) + '</span><span>' + (s.length > 1 ? esc(span === 'today' ? 'Now' : 'Today') : '') + '</span></div></section>';
  }
  function table(title, heads, rows, none) {
    const most = Math.max(1, ...rows.map((r) => r[1]));
    return '<section class="card"><h2>' + title + '</h2>' + (rows.length ? '<table><thead><tr>' + heads.map((h) => '<th scope="col">' + h + '</th>').join('') + '</tr></thead><tbody>' + rows.map((r) => '<tr><td>' + esc(r[0]) + (r[1] ? '<span class="bar" style="width:' + r[1] / most * 100 + '%"></span>' : '') + '</td>' + r.slice(1).map((n) => '<td>' + (typeof n === 'number' ? num(n) : esc(n)) + '</td>').join('') + '</tr>').join('') + '</tbody></table>' : '<p class="sub">' + none + '</p>') + '</section>';
  }
  const country = (() => { let f; try { f = new Intl.DisplayNames(undefined, { type: 'region' }); } catch (e) { /* older browser */ } return (x) => { try { return (f && /^[A-Z]{2}$/.test(x.id) && f.of(x.id)) || (/unknown/.test(x.name) ? 'Not known' : x.name) || 'Not known'; } catch (e) { return x.name || 'Unknown'; } }; })();
  function draw(d) {
    const n = (k) => (d.h[k] || {}).count || 0, before = (k) => (d.was[k] || {}).count || 0, share = (a, b) => (b ? Math.min(100, Math.round(a / b * 100)) + '%' : '–');
    const tile = (t, k) => '<div class="card tile"><span>' + t + '</span><b>' + num(n(k)) + '</b><span class="sub">' + (d.was ? SPAN[span][2] + ': ' + num(before(k)) : 'Since ' + short(iso(BEGAN))) + '</span></div>';
    const made = Object.fromEntries(d.boards.map((x) => [x.id, x.count])), places = d.places.map((x) => [country(x), x.count, made[x.id] || 0]), lands = d.places.filter((x) => /^[A-Z]{2}$/.test(x.id)).length;
    const v = series(d, '/'), b = series(d, 'board'), people = n('new-person'), step = (t, k) => [t, n(k), share(n(k), people)];
    document.getElementById('body').innerHTML = '<div class="tiles">' + tile('Visits', '/') + tile('New people', 'new-person') + tile('People who made a board', 'first-board') + tile('Boards made', 'board') + tile('Return visits, another day', 'back') + tile('Pictures shared', 'share') + '</div>'
      + '<div class="two">' + columns('Visits', v) + columns('Boards made', b) + '</div>'
      + '<div class="two">' + table('Countries' + (lands ? ' (' + lands + ')' : ''), ['Country', 'Visits', 'Made a board'], places, 'No visits yet.')
      + table('Where visits came from', ['From', 'Visits'], d.refs.map((x) => [x.name || 'Typed in, or not known', x.count]), 'No visits yet.') + '</div>'
      + '<div class="two">' + table('What people did', ['', 'People', 'Of new people'], [['Opened Goleor for the first time', people, people ? '100%' : '–'], step('Made a board', 'first-board'), step('Ticked something', 'first-tick'), ['Came back after a week', n('back-after-week'), '–'], step('Opened it from their home screen', 'home-screen'), step('Came from a friend’s link', 'by-invite')], '')
      + table('Phones and computers', ['System', 'Visits'], d.systems.map((x) => [x.name || 'Unknown', x.count]), 'No visits yet.') + '</div>'
      + '<details class="card"><summary>Every number behind the charts</summary><table><thead><tr><th scope="col">When</th><th scope="col">Visits</th><th scope="col">Boards</th></tr></thead><tbody>' + v.map((x, i) => '<tr><td>' + esc(x[0]) + '</td><td>' + num(x[1]) + '</td><td>' + num(b[i][1]) + '</td></tr>').reverse().join('') + '</tbody></table></details>';
  }
  function frame() {
    main.innerHTML = top() + '<div class="seg" role="group" aria-label="Period">' + Object.entries(SPAN).map(([k, v]) => '<button data-span="' + k + '" aria-pressed="' + (k === span) + '">' + v[0] + '</button>').join('') + '</div></header>' + (sample ? '<p class="note"><b>Made-up numbers.</b> This only shows what the page looks like.</p>' : '')
      + '<div id="body"><p>Counting up…</p></div><footer><p>People are counted once per browser, so one person with a phone and a laptop counts twice. Some ad blockers stop the counting, so real numbers are a little higher. ' + (sample ? '' : 'Your own visits from this browser are not counted.') + '</p>' + (sample ? '' : '<button class="lnk" data-do="again">Refresh</button><button class="lnk" data-do="out">Forget my key</button>') + '</footer>';
  }
  async function show() {
    const me = ++run; let d; document.querySelectorAll('[data-span]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.span === span)); const body = document.getElementById('body'); body.classList.add('busy');
    try { d = sample ? pretend() : await load(span); } catch (e) { if (me !== run) return; if (e.status === 401 || e.status === 403) { gate(e.status === 403 ? 'That key can’t read the numbers. Make one with “Read statistics” ticked.' : 'That key didn’t work. Copy it again from GoatCounter.'); return; } body.classList.remove('busy'); body.innerHTML = '<p class="note">The numbers could not be reached (' + esc(e.status ? e.message : navigator.onLine ? 'no answer from GoatCounter, or an ad blocker is stopping it' : 'you are offline') + '). Tap Refresh to try again.</p>'; return; }
    if (me !== run) return; if (!sample) { localStorage.setItem(KEY, key); localStorage.setItem(MINE, '1'); } body.classList.remove('busy'); draw(d);
  }
  function gate(problem) {
    main.innerHTML = top() + '</header><section class="card gate">' + (acct ? '<h2>Paste your key</h2><p>You only do this once in each browser. The key is under <a href="' + site + '/user/api" target="_blank" rel="noopener">API in your GoatCounter account</a>.</p>' + (problem ? '<p class="note" role="alert">' + problem + '</p>' : '') + '<form><input id="key" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Your key"><button class="go">Show my numbers</button></form>' : '<h2>Counting is not switched on yet</h2><p>It needs a free GoatCounter account.</p>') + '<p><a href="?sample">See it with made-up numbers</a></p></section>';
    const f = main.querySelector('form'); if (f) f.onsubmit = (e) => { e.preventDefault(); const v = document.getElementById('key').value.trim(); if (!v) return; key = v; frame(); show(); };
  }

  // ---------- made-up numbers ----------
  function pretend() {
    const days = SPAN[span][1] || 60, r = [midnight(days - 1), new Date()], wave = (i, m) => Math.round(m * (1.2 + Math.sin(i * 1.7) * 0.4 + Math.cos(i * 0.6) * 0.3)), RATE = { '/': 40, 'new-person': 24, 'first-board': 9, board: 12, back: 11, share: 4, 'first-tick': 6, 'back-after-week': 3, 'home-screen': 2, 'by-invite': 2 };
    const h = {}, was = {}; Object.entries(RATE).forEach(([k, m]) => { const stats = Array.from({ length: days }, (_, i) => { const hourly = Array.from({ length: 24 }, (_, x) => (x <= new Date().getHours() || i < days - 1 ? 1 : 0)), daily = Math.round(wave(i, m) * hourly.reduce((a, b) => a + b, 0) / 24); hourly.forEach((on, x) => { hourly[x] = on ? Math.round(wave(x + i, m / 24)) : 0; }); return { day: iso(midnight(days - 1 - i)), hourly, daily }; }); h[k] = { stats, count: stats.reduce((a, s) => a + s.daily, 0) }; was[k] = { count: Math.round(h[k].count * 0.8) }; });
    const cut = (n, parts) => parts.map(([id, name, p]) => ({ id, name, count: Math.round(n * p) })), L = [['IE', 'Ireland', 0.34], ['US', 'United States', 0.27], ['GB', 'United Kingdom', 0.16], ['JP', 'Japan', 0.12], ['DE', 'Germany', 0.07], ['SI', 'Slovenia', 0.04]];
    return { r, h, was: SPAN[span][1] ? was : null, places: cut(h['/'].count, L), boards: cut(h['first-board'].count, L), refs: cut(h['/'].count, [['', '', 0.41], ['t', 'tiktok', 0.29], ['f', 'friend-link', 0.18], ['x', 'x.com', 0.12]]), systems: cut(h['/'].count, [['i', 'iOS', 0.52], ['a', 'Android', 0.27], ['w', 'Windows', 0.13], ['m', 'macOS', 0.08]]) };
  }

  // ---------- taps ----------
  let tip = null; const untip = () => { if (tip) { tip.remove(); tip = null; } };
  const point = (e) => { const b = e.target.closest && e.target.closest('[data-tip]'); untip(); if (!b) return; const plot = b.closest('.plot'), w = plot.clientWidth; tip = document.createElement('div'); tip.className = 'tip'; tip.textContent = b.dataset.tip; plot.append(tip); const half = tip.offsetWidth / 2, a = b.getBoundingClientRect(); tip.style.left = Math.max(half, Math.min(w - half, a.left + a.width / 2 - plot.getBoundingClientRect().left)) + 'px'; };
  main.addEventListener('pointerover', point); main.addEventListener('focusin', point); main.addEventListener('pointerleave', untip);
  main.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.span) { span = b.dataset.span; show(); } if (b.dataset.do === 'again') show(); if (b.dataset.do === 'out') { localStorage.removeItem(KEY); localStorage.removeItem(MINE); key = ''; gate(); } });
  if (sample || (acct && key)) { frame(); show(); } else gate();
})();
