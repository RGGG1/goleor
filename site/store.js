// Keeps plans and photos on this device. Nothing here talks to a network; sync.js does that, and only if asked.
const Store = (() => {
  const KEY = 'goleor-1', DAY = 864e5, plans = new Map();
  let pristine = true, synced = {}, failed = false, onChange = () => {}, onTouch = () => {}, onFail = () => {}, onBegin = () => {}, onEdit = () => {}, fetchPhoto = async () => null;
  const prefs = { who: '', cur: null, seen: false, intro: false };

  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const bornAt = (id) => parseInt(id.slice(1, -5), 36) || 0;
  const live = () => [...plans.values()].filter((p) => !p.del).sort((a, b) => a.made - b.made);

  // ---------- checking anything that comes from a file, another tab or Google ----------
  const okId = (id) => typeof id === 'string' && /^[\w-]{1,40}$/.test(id), num = (n) => (Number.isFinite(n) ? n : 0);
  const PHOTO = /^ph:l:([\w-]{1,40}):[bd]$/;
  const REP = ['day', 'week', 'month', 'year'], DATE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
  function cleanNode(n, depth = 0) {
    if (!n || typeof n !== 'object' || depth > 200) return null;
    const look = typeof n.look === 'string' && (PHOTO.test(n.look) || /^[\w-]{1,30}$/.test(n.look)) ? n.look : null;
    const out = {
      t: typeof n.t === 'string' ? n.t.slice(0, 80) : '', d: typeof n.d === 'boolean' ? n.d : null, look, font: typeof n.font === 'string' && /^[a-z]{1,12}$/.test(n.font) ? n.font : null,
      kids: Array.isArray(n.kids) ? Array.from({ length: 8 }, (_, i) => cleanNode(n.kids[i], depth + 1)) : null,
    };
    // only there when used, and always in this order
    if (typeof n.note === 'string' && n.note) out.note = n.note.slice(0, 1000);
    if (Array.isArray(n.ask) && n.ask.length === 8) out.ask = n.ask.map((x) => (typeof x === 'string' ? x.slice(0, 40) : ''));
    if (DATE.test(n.due)) out.due = n.due;
    if (n.rem && DATE.test(n.rem.d) && /^([01]\d|2[0-3]):[0-5]\d$/.test(n.rem.t)) out.rem = { d: n.rem.d, t: n.rem.t, e: REP.includes(n.rem.e) ? n.rem.e : '' };
    if (REP.includes(n.rep)) { out.rep = n.rep; if (DATE.test(n.on)) out.on = n.on; }
    if (n.log && typeof n.log === 'object') { const log = {}; REP.forEach((e) => { const l = n.log[e]; if (Array.isArray(l)) { const x = [...new Set(l.filter((k) => DATE.test(k)))].sort().slice(-800); if (x.length) log[e] = x; } }); if (Object.keys(log).length) out.log = log; }
    return out;
  }
  function cleanPlan(p) {
    if (!p || !okId(p.id)) return null;
    const root = cleanNode(p.root), del = !!p.del; if (!root && !del) return null;
    return { id: p.id, made: num(p.made), at: num(p.at), del, root };
  }

  // ---------- this device ----------
  function read() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!s || !Array.isArray(s.plans)) return null;
      return { ...s, plans: s.plans.map(cleanPlan).filter(Boolean), synced: s.synced || {}, prefs: s.prefs || {} };
    } catch (e) { return null; }
  }
  // Backgrounds bought, given or earned in another tab must never be lost by this one saving over them.
  function absorbGifts(o) {
    const arr = (x) => (Array.isArray(x) ? x : []);
    ['own', 'gifts'].forEach((k) => { if (arr(o[k]).length) prefs[k] = [...new Set([...arr(prefs[k]), ...o[k]])]; });
    if (arr(o.got).length) { const mine = arr(prefs.got); prefs.got = [...mine, ...o.got.filter((x) => x && !mine.some((y) => y.n === x.n))]; }
    if (arr(o.codes).length) prefs.codes = [...new Set([...arr(prefs.codes), ...o.codes])]; if (o.early) prefs.early = 1; if (o.year) prefs.year = Math.max(prefs.year || 0, o.year); if (o.trial) prefs.trial = Math.min(prefs.trial || Infinity, o.trial);
    if (o.nag && (!prefs.nag || o.nag.n > prefs.nag.n)) prefs.nag = o.nag; if (o.inv) prefs.inv = o.inv; if (o.from) { if (prefs.from) { ['ask', 'sent'].forEach((k) => { if (o.from[k]) prefs.from[k] = 1; }); } else prefs.from = o.from; }
  }
  // Another tab may have saved since we last looked: take whatever is newer there before writing.
  function absorb() {
    const s = read(); if (s) absorbGifts(s.prefs); if (!s || s.pristine) return false;
    let changed = false;
    if (pristine) { plans.clear(); pristine = false; changed = true; }
    s.plans.forEach((p) => { const mine = plans.get(p.id); if (!mine || p.at > mine.at) { plans.set(p.id, p); changed = true; } if (s.synced[p.id] > (synced[p.id] || 0)) synced[p.id] = s.synced[p.id]; });
    return changed;
  }
  function write() {
    try { localStorage.setItem(KEY, JSON.stringify({ plans: [...plans.values()], synced, prefs, pristine })); failed = false; return true; } catch (e) { if (!failed) { failed = true; onFail(); } return false; }
  }
  function persist() { const changed = absorb(), ok = write(); if (changed) onChange(true); return ok; }
  function load() {
    const s = read(); if (!s || !s.plans.length) return false;
    const old = Date.now() - DAY;
    s.plans.forEach((p) => { if (p.del && p.at < old) { if (s.synced[p.id] == null) return; p.root = null; } plans.set(p.id, p); });
    Object.assign(prefs, s.prefs); synced = s.synced; pristine = !!s.pristine; tidyPhotos();
    return live().length > 0;
  }
  function seed(list) { list.forEach((p) => plans.set(p.id, p)); pristine = true; }

  function touch(id) {
    const p = plans.get(id); if (!p) return;
    if (pristine) { pristine = false; plans.forEach((x) => { if (x.id !== id) x.at = 1; }); keep(); }
    p.at = Math.max(Date.now(), p.at + 1); persist(); onTouch(); onEdit(p);
  }
  function keep() { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persist().catch(() => {}); }
  // The samples are only there to look at: starting a plan of your own clears them, unless you have changed one.
  function add(root) { if (pristine) { plans.clear(); pristine = false; keep(); } const id = newId(); plans.set(id, { id, made: Date.now(), at: 0, root }); onBegin(id); touch(id); return id; }
  function remove(id) { const p = plans.get(id); if (p) { p.del = true; touch(id); } }
  function restore(id) { const p = plans.get(id); if (p && p.root) { p.del = false; touch(id); } }

  addEventListener('storage', (e) => { if (e.key === KEY && absorb()) onChange(true); });
  addEventListener('pageshow', (e) => { if (e.persisted && absorb()) onChange(true); });

  // ---------- joining up two copies ----------
  const alike = (a, b) => JSON.stringify(cleanNode(a)) === JSON.stringify(cleanNode(b));
  function copyOf(p) { const root = cleanNode(p.root), id = newId(); root.t = ((root.t || 'Untitled').slice(0, 66) + ' (other copy)'); plans.set(id, { id, made: p.made + 1, at: Date.now(), del: false, root }); }
  // Newest wins. If both copies changed since they last met, the older one is kept beside it, so no words are lost.
  function merge(list) {
    const theirs = list.map(cleanPlan).filter(Boolean); let changed = false;
    if (pristine && theirs.some((r) => !r.del)) { plans.clear(); pristine = false; changed = true; }
    theirs.forEach((r) => {
      const mine = plans.get(r.id), last = synced[r.id], take = () => { plans.set(r.id, r); changed = true; };
      if (!mine) take();
      else if (mine.at === r.at) { /* same */ }
      else if (mine.at === last) take();
      else if (r.at === last) { /* ours is newer and gets sent */ }
      else if (mine.del) take();
      else if (r.del) mine.at = Math.max(mine.at, r.at + 1);
      else if (alike(mine.root, r.root)) take();
      else if (r.at > mine.at) { copyOf(mine); take(); }
      else { copyOf(r); changed = true; }
      synced[r.id] = r.at;
    });
    write(); if (changed) onChange(true);
  }
  function mark(id, at) { synced[id] = at; write(); }
  function forget() { synced = {}; write(); }

  // ---------- photos: shrunk, then kept in this browser ----------
  const urls = new Map();
  let opened = null;
  const box = () => opened || (opened = new Promise((ok, no) => { const r = indexedDB.open('goleor-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => { r.result.onclose = () => { opened = null; }; ok(r.result); }; r.onerror = () => { opened = null; no(r.error); }; }));
  const io = async (mode, fn) => { const d = await box(); return new Promise((ok, no) => { const t = d.transaction('p', mode), r = fn(t.objectStore('p')); t.oncomplete = () => ok(r.result); t.onerror = t.onabort = () => no(t.error); }); };
  const getPhoto = (id) => io('readonly', (s) => s.get(id)), putPhoto = (id, blob) => io('readwrite', (s) => s.put(blob, id)), photoIds = () => io('readonly', (s) => s.getAllKeys());
  function usedPhotos() { const out = new Set(), walk = (n) => { if (!n) return; const m = PHOTO.exec(n.look || ''); if (m) out.add(m[1]); (n.kids || []).forEach(walk); }; live().forEach((p) => walk(p.root)); return out; }
  function photoLooks() { const out = new Set(), walk = (n) => { if (!n) return; if (PHOTO.test(n.look || '')) out.add(n.look); (n.kids || []).forEach(walk); }; live().forEach((p) => walk(p.root)); return [...out]; }
  // The same photo picked again is the same picture, so cards that share it can join up.
  async function sameAs(blob) {
    const a = new Uint8Array(await blob.arrayBuffer());
    for (const look of photoLooks()) { const b = await getPhoto(PHOTO.exec(look)[1]).catch(() => null); if (!b || b.size !== blob.size) continue; const c = new Uint8Array(await b.arrayBuffer()); if (a.every((x, i) => x === c[i])) return look; }
    return null;
  }
  async function tidyPhotos() { try { const used = usedPhotos(), old = Date.now() - DAY; for (const id of await photoIds()) if (!used.has(id) && bornAt(id) < old) await io('readwrite', (s) => s.delete(id)); } catch (e) { /* no photo storage here */ } }
  async function shrink(file) {
    const url = URL.createObjectURL(file), img = new Image(); img.src = url;
    try { await img.decode(); } finally { URL.revokeObjectURL(url); }
    const k = Math.min(1, 1900 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    const t = document.createElement('canvas'); t.width = t.height = 12; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 12, 12);
    const d = x.getImageData(0, 0, 12, 12).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)); if (!blob) throw new Error('no picture');
    return { blob, dark: sum / 144 < 88 };
  }
  async function photo(file) {
    const { blob, dark } = await shrink(file), id = newId(), twin = await sameAs(blob); if (twin) return { look: twin, uploaded: Promise.resolve(null), kept: true };
    urls.set(id, URL.createObjectURL(blob));
    let kept = true; try { await putPhoto(id, blob); } catch (e) { kept = false; }
    return { look: 'ph:l:' + id + ':' + (dark ? 'd' : 'b'), uploaded: Promise.resolve(null), kept };
  }
  function photoUrl(look, ready) {
    const m = PHOTO.exec(look); if (!m) return '';
    const id = m[1]; if (urls.has(id)) return urls.get(id);
    urls.set(id, '');
    getPhoto(id).catch(() => null).then((b) => b || fetchPhoto(id)).then((b) => { if (b) { urls.set(id, URL.createObjectURL(b)); ready(); } else urls.delete(id); }).catch(() => urls.delete(id));
    return '';
  }

  // ---------- a backup file ----------
  const toText = (b) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); });
  function fromText(s) { const bin = atob(s.split(',')[1]), a = new Uint8Array(bin.length); for (let i = 0; i < a.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: 'image/jpeg' }); }
  async function backup() {
    const photos = {}; for (const id of usedPhotos()) { const b = await getPhoto(id).catch(() => null); if (b) photos[id] = await toText(b); }
    return new Blob([JSON.stringify({ goleor: 1, plans: live(), photos })], { type: 'application/json' });
  }
  async function openBackup(file) {
    const s = JSON.parse(await file.text()); if (!s || !s.goleor || !Array.isArray(s.plans)) throw new Error('not a backup');
    const list = s.plans.map(cleanPlan).filter((p) => p && !p.del); if (!list.length) throw new Error('empty');
    for (const [id, text] of Object.entries(s.photos || {})) if (okId(id) && /^data:image\/jpeg;base64,/.test(text)) await putPhoto(id, fromText(text)).catch(() => {});
    if (pristine) { plans.clear(); pristine = false; }
    let n = 0;
    list.forEach((p) => {
      const mine = plans.get(p.id);
      if (mine && !mine.del && alike(mine.root, p.root)) return;
      n++; if (mine && !mine.del) copyOf(p); else plans.set(p.id, { ...p, at: Date.now() });
    });
    write(); onChange(true); onTouch(); return n;
  }

  return {
    plans, prefs, live, load, seed, touch, add, remove, restore, persist, photo, photoUrl, merge, mark, forget, backup, openBackup, getPhoto, putPhoto, photoLooks, photoIds, usedPhotos, bornAt, okId,
    on: (f) => { onChange = f; }, onTouch: (f) => { onTouch = f; }, onFail: (f) => { onFail = f; }, onUse: (begin, edit) => { onBegin = begin; onEdit = edit; }, onPhoto: (f) => { fetchPhoto = f; },
    get pristine() { return pristine; }, get synced() { return synced; },
  };
})();
