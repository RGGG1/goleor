// Keeps plans on this device, and in the person's own private space when the page can reach it.
const Store = (() => {
  const KEY = 'goleor-1', plans = new Map();
  let col = null, heard = false, busy = false, pristine = true, timer = 0, onChange = () => {}, status = 'device';
  const dirty = new Set(), prefs = { who: '', style: 'ie', cur: null, seen: false };

  const newId = () => 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const live = () => [...plans.values()].filter((p) => !p.del).sort((a, b) => a.made - b.made);

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ plans: [...plans.values()], dirty: [...dirty], prefs, pristine })); } catch (e) { /* private window: the demo still runs */ }
  }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!s || !s.plans.length) return false;
      s.plans.forEach((p) => plans.set(p.id, p)); s.dirty.forEach((d) => dirty.add(d)); Object.assign(prefs, s.prefs); pristine = s.pristine;
      return live().length > 0;
    } catch (e) { return false; }
  }
  function seed(list) { list.forEach((p) => plans.set(p.id, p)); pristine = true; }

  function touch(id) {
    const p = plans.get(id); if (!p) return;
    if (pristine) { pristine = false; plans.forEach((x) => { if (x.id !== id) { x.at = 1; dirty.add(x.id); } }); }
    p.at = Math.max(Date.now(), p.at + 1); dirty.add(id); persist();
    clearTimeout(timer); timer = setTimeout(flush, 700);
  }
  function add(root) { const id = newId(); plans.set(id, { id, made: Date.now(), at: 0, root }); touch(id); return id; }
  function remove(id) { const p = plans.get(id); if (p) { p.del = true; touch(id); } }
  function restore(id) { const p = plans.get(id); if (p) { p.del = false; touch(id); } }

  async function flush() {
    if (busy || !col || !heard) return;
    busy = true;
    while (dirty.size) {
      const id = dirty.values().next().value, p = plans.get(id); dirty.delete(id);
      if (!p) continue;
      const at = p.at;
      try {
        await col.doc(id).set({ at, made: p.made, del: !!p.del, body: p.del ? '' : JSON.stringify(p.root) });
        if (p.at !== at) dirty.add(id);
      } catch (e) {
        dirty.add(id);
        if (e && (e.code === 'unavailable' || e.code === 'resource_exhausted')) { clearTimeout(timer); timer = setTimeout(flush, 5000); }
        else { status = 'device'; col = null; onChange(false); }
        break;
      }
    }
    busy = false; persist();
  }

  function merge(snap) {
    const first = !heard && !snap.metadata.fromCache;
    const remote = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    let changed = false;
    // Nothing of the person's own is here yet, so what they saved elsewhere replaces the samples.
    if (pristine && remote.length) { plans.clear(); dirty.clear(); pristine = false; changed = true; }
    remote.forEach((r) => {
      const mine = plans.get(r.id);
      if (mine && (mine.at > r.at || (mine.at === r.at))) return;
      let root = null;
      if (!r.del) { try { root = JSON.parse(r.body); } catch (e) { return; } }
      plans.set(r.id, { id: r.id, made: r.made, at: r.at, del: r.del, root: root || (mine && mine.root) }); dirty.delete(r.id); changed = true;
    });
    if (first) {
      heard = true; status = 'account';
      const have = new Map(remote.map((r) => [r.id, r.at]));
      if (!pristine) plans.forEach((p) => { if ((have.get(p.id) || -1) < p.at) dirty.add(p.id); });
      flush();
    }
    persist();
    if (changed || first) onChange(changed);
  }
  async function connect() {
    if (!window.claude || !window.claude.use) return;
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    col = db.collection('data/users/' + id);
    col.onSnapshot(merge, () => { col = null; status = 'device'; onChange(false); });
  }

  // Photos: shrunk, kept in this browser at once, then uploaded so other devices can show them.
  const urls = new Map();
  const box = () => new Promise((ok, no) => { const r = indexedDB.open('goleor-photos', 1); r.onupgradeneeded = () => r.result.createObjectStore('p'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  const io = async (mode, fn) => { const d = await box(); return new Promise((ok, no) => { const r = fn(d.transaction('p', mode).objectStore('p')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); };
  async function shrink(file) {
    const url = URL.createObjectURL(file), img = new Image(); img.src = url; await img.decode();
    const k = Math.min(1, 1900 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas');
    c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const t = document.createElement('canvas'); t.width = t.height = 12; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 12, 12);
    const d = x.getImageData(0, 0, 12, 12).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    return { blob: await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.84)), dark: sum / 144 < 88 };
  }
  async function photo(file) {
    const { blob, dark } = await shrink(file), id = newId(), tone = dark ? 'd' : 'b';
    urls.set('l:' + id, URL.createObjectURL(blob));
    let kept = true; try { await io('readwrite', (s) => s.put(blob, id)); } catch (e) { kept = false; }
    const uploaded = (async () => {
      const assets = window.claude && window.claude.use && await claude.use('assets'); if (!assets) return null;
      const r = await assets.upload(blob); urls.set('a:' + r.id, urls.get('l:' + id)); return 'ph:a:' + r.id + ':' + tone;
    })().catch(() => null);
    return { look: 'ph:l:' + id + ':' + tone, uploaded, kept };
  }
  function photoUrl(look, ready) {
    const [, where, id] = look.split(':'), k = where + ':' + id;
    if (urls.has(k)) return urls.get(k);
    if (where === 'a') { urls.set(k, '/_blob/' + encodeURIComponent(id)); return urls.get(k); }
    urls.set(k, ''); io('readonly', (s) => s.get(id)).then((b) => { if (b) { urls.set(k, URL.createObjectURL(b)); ready(); } }).catch(() => {});
    return '';
  }

  return { plans, prefs, live, load, seed, touch, add, remove, restore, persist, connect, photo, photoUrl, on: (f) => { onChange = f; }, get status() { return status; }, get heard() { return heard; } };
})();
