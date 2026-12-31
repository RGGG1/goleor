// Anonymous counts for the owner's page (admin.html). Off until `stats` is set in config.js.
// A count is a name from the list below and nothing else: never words, plans, codes or an id. GoatCounter works out the country and
// throws the internet address away. What this device has already counted stays here, so nobody has to be recognised to be counted once.
//   /  a visit (a new one after half an hour away)      new-person  first visit on this device     back  another day, once a day
//   back-after-week  once    board  a board got its first words    first-board, first-tick  once    share, invite    by-invite  new, from a friend's link
//   home-screen  once, opened from the home screen
const Count = (() => {
  const KEY = 'goleor-count', DAY = 864e5, set = (window.GOLEOR || {}).stats || '', url = 'https://' + set + '.goatcounter.com';
  const local = /^(localhost|127\.)/.test(location.hostname), store = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const on = () => !!set && !local && !store('goleor-mine'); // goleor-mine: this browser has opened the owner's page
  let me = {}; try { me = JSON.parse(store(KEY)) || {}; } catch (e) { /* start again */ }
  const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(me)); } catch (e) { /* no room */ } };
  const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); };
  function send(name, ref) {
    const q = new URLSearchParams({ p: name, ns: 'true', rnd: Math.random().toString(36).slice(2, 8) }); if (name !== '/') q.set('e', 'true'); else q.set('t', 'Visits'); if (ref) q.set('r', ref); q.set('s', screen.width); if (navigator.webdriver) q.set('b', 153);
    try { if (!navigator.sendBeacon(url + '/count?' + q)) throw 0; } catch (e) { fetch(url + '/count?' + q, { mode: 'no-cors', keepalive: true }).catch(() => {}); }
  }
  const event = (name) => { if (on()) send(name); };
  const once = (name) => { if (!on() || (me.once || []).includes(name)) return; me.once = [...(me.once || []), name]; keep(); send(name); };

  // Where a visit came from: a friend's link, a ?ref=tiktok on a link of ours, or the site it was on (its name only).
  function source() {
    const q = new URLSearchParams(location.search), r = q.get('ref') || ''; if (q.get('gift') || q.get('thanks')) return 'friend-link'; if (/^[\w-]{1,30}$/.test(r)) return r.toLowerCase();
    try { const u = new URL(document.referrer); return u.host === location.host ? '' : u.origin; } catch (e) { return ''; }
  }
  const from = source(), invited = new URLSearchParams(location.search).has('gift');
  function visit() {
    if (!on()) return; const now = Date.now(), fresh = !me.since, day = today();
    if (fresh) { me.since = day; send('new-person'); if (invited) send('by-invite'); Store.pristine || Store.live().filter((p) => written(p) && !p.id.startsWith('sample')).slice(0, 20).forEach(made); }
    else if (me.day !== day) { send('back'); if (day - me.since > 6.5 * DAY) once('back-after-week'); }
    if (fresh || now - (me.at || 0) > 18e5) send('/', from); me.day = day; me.at = now; keep(); if (matchMedia('(display-mode:standalone)').matches || navigator.standalone === true) once('home-screen');
  }

  // A board counts when it gets its first words, on the device where it was started. Trying things on a sample, and copies from Google or a backup, do not count.
  const written = (p) => { const any = (n) => !!n && (!!(n.t || '').trim() || (n.kids || []).some(any)); return !p.del && any(p.root); };
  function made() { send('board'); once('first-board'); }
  const begun = (id) => { if (on() && !(me.begun || []).includes(id)) { me.begun = [...(me.begun || []), id].slice(-20); keep(); } };
  function edited(p) { if (!(me.begun || []).includes(p.id) || !written(p)) return; me.begun = me.begun.filter((x) => x !== p.id); keep(); if (on()) made(); }

  function start() {
    Store.onUse(begun, edited); visit();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) visit(); else if (on()) { me.at = Date.now(); keep(); } });
  }
  return { start, event, once };
})();
