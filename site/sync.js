// Optional: keeps a copy of the plans in the person's own Google Drive, in a hidden folder only this site can open.
// There is no server of ours in between. Google gives a browser about an hour of access at a time, so it needs a tap now and then.
const Sync = (() => {
  const ID = (window.GOLEOR || {}).googleClientId || '', SCOPE = 'https://www.googleapis.com/auth/drive.appdata', API = 'https://www.googleapis.com/', META = 'goleor-google', TOK = 'goleor-token', DAY = 864e5;
  const get = (s, k) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } }, set = (s, k, v) => { try { if (v) s.setItem(k, JSON.stringify(v)); else s.removeItem(k); } catch (e) { /* private window */ } };
  let meta = get(localStorage, META), token = get(sessionStorage, TOK), client = null, busy = null, again = false, timer = 0, note = '', onState = () => {}, waiting = null;
  const fresh = () => !!token && token.until > Date.now() + 60000;
  const state = () => (!ID ? 'none' : !meta ? 'off' : busy ? 'busy' : note || (fresh() ? 'on' : 'tap'));
  const tell = () => onState(state());

  // ---------- signing in ----------
  let script = null;
  const prepare = () => script || (script = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = () => {
      client = google.accounts.oauth2.initTokenClient({
        client_id: ID, scope: SCOPE,
        callback: (r) => { const w = waiting; waiting = null; if (!w) return; if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) w.no(new Error('refused')); else w.ok(r); },
        error_callback: (e) => { const w = waiting; waiting = null; if (w) w.no(new Error(e && e.type === 'popup_failed_to_open' ? 'popup' : 'closed')); },
      }); ok();
    };
    s.onerror = () => { script = null; s.remove(); no(new Error('offline')); }; document.head.append(s);
  }));
  // Call straight from a tap, after prepare() has finished, or the browser blocks Google's window.
  async function connect() {
    if (!client) await prepare();
    const r = await new Promise((ok, no) => { waiting = { ok, no }; client.requestAccessToken({ prompt: '', ...(meta && meta.email ? { login_hint: meta.email } : {}) }); });
    token = { key: r.access_token, until: Date.now() + (Number(r.expires_in) || 3000) * 1000 };
    const { user } = await call('drive/v3/about?fields=user(permissionId,emailAddress)').then((x) => x.json());
    if (!meta || meta.who !== user.permissionId) Store.forget();
    meta = { who: user.permissionId, email: user.emailAddress || '' }; set(localStorage, META, meta); set(sessionStorage, TOK, token); note = '';
    await run();
  }
  function drop() { token = null; set(sessionStorage, TOK, null); }
  async function disconnect() {
    clearTimeout(timer); const t = fresh() && token.key; meta = null; note = ''; set(localStorage, META, null); drop(); Store.forget(); tell();
    if (t) { try { await prepare(); google.accounts.oauth2.revoke(t, () => {}); } catch (e) { /* offline: the access runs out by itself */ } }
  }

  // ---------- Google Drive ----------
  async function call(path, opt = {}) {
    let r; try { r = await fetch(API + path, { ...opt, headers: { ...opt.headers, Authorization: 'Bearer ' + token.key } }); } catch (e) { throw new Error('offline'); }
    if (r.ok) return r;
    if (r.status === 401) throw new Error('tap'); if (r.status === 404) throw new Error('gone');
    const t = await r.text().catch(() => ''); throw new Error(/storageQuotaExceeded/.test(t) ? 'full' : /insufficient|PermissionDenied/i.test(t) ? 'tap' : 'later');
  }
  async function listAll() {
    const out = []; let page = '';
    do { const r = await call('drive/v3/files?spaces=appDataFolder&pageSize=1000&fields=nextPageToken,files(id,name,appProperties)' + (page && '&pageToken=' + encodeURIComponent(page))).then((x) => x.json()); out.push(...r.files); page = r.nextPageToken || ''; } while (page);
    return out;
  }
  function send(file, name, body, type, at) {
    const b = 'goleor' + Math.random().toString(36).slice(2), head = { appProperties: { at: String(at) }, ...(file ? {} : { name, parents: ['appDataFolder'] }) };
    return call('upload/drive/v3/files' + (file ? '/' + file : '') + '?uploadType=multipart&fields=id', { method: file ? 'PATCH' : 'POST', headers: { 'Content-Type': 'multipart/related; boundary=' + b }, body: new Blob(['--' + b + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + JSON.stringify(head) + '\r\n--' + b + '\r\nContent-Type: ' + type + '\r\n\r\n', body, '\r\n--' + b + '--']) });
  }
  const body = (id) => call('drive/v3/files/' + id + '?alt=media'), bin = (id) => call('drive/v3/files/' + id, { method: 'DELETE' }).catch((e) => { if (e.message !== 'gone') throw e; });
  const at = (f) => Number((f.appProperties || {}).at) || 0;

  async function round() {
    const files = await listAll(), planFiles = new Map(), photoFiles = new Map();
    for (const f of files.sort((a, b) => at(a) - at(b))) {
      const m = /^(plan|photo)-([\w-]{1,40})\.(json|jpg)$/.exec(f.name); if (!m) continue;
      const map = m[1] === 'plan' ? planFiles : photoFiles; if (!map.has(m[2])) map.set(m[2], []); map.get(m[2]).push(f);
    }
    // Bring in what changed elsewhere.
    const news = []; let whole = true;
    for (const [id, fs] of planFiles) for (const f of fs) if (fs.length > 1 || at(f) !== Store.synced[id]) { try { const p = await body(f.id).then((r) => r.json()); if (p && p.id === id) news.push(p); } catch (e) { if (e.message === 'gone' || e instanceof SyntaxError) whole = false; else throw e; } }
    if (news.length) Store.merge(news);
    // Send what changed here.
    if (Store.pristine) return;
    for (const id of [...Store.plans.keys()]) {
      const p = Store.plans.get(id), fs = planFiles.get(id) || [], stamp = p.at; if (fs.length ? stamp === Store.synced[id] : p.del) continue;
      await send(fs.length ? fs[fs.length - 1].id : null, 'plan-' + id + '.json', JSON.stringify({ id, made: p.made, at: stamp, del: !!p.del, root: p.del ? null : p.root }), 'application/json', stamp); Store.mark(id, stamp);
    }
    for (const fs of planFiles.values()) for (const f of fs.slice(0, -1)) await bin(f.id);
    // Photos never change, so each one is only ever copied once.
    const used = Store.usedPhotos(), have = new Set(await Store.photoIds().catch(() => []));
    for (const id of used) {
      if (have.has(id) && !photoFiles.has(id)) { const b = await Store.getPhoto(id); if (b) await send(null, 'photo-' + id + '.jpg', b, 'image/jpeg', 1); }
      else if (!have.has(id) && photoFiles.has(id)) { try { await Store.putPhoto(id, await body(photoFiles.get(id)[0].id).then((r) => r.blob())); Sync.onPhoto(); } catch (e) { if (['tap', 'offline', 'later'].includes(e.message)) throw e; } }
    }
    if (whole) for (const [id, fs] of photoFiles) if (!used.has(id) && Store.bornAt(id) < Date.now() - DAY) for (const f of fs) await bin(f.id);
  }
  function run() {
    clearTimeout(timer); if (!ID || !meta) return Promise.resolve(); if (!fresh()) { tell(); return Promise.resolve(); }
    if (busy) { again = true; return busy; }
    const lock = navigator.locks ? (f) => navigator.locks.request('goleor-sync', f) : (f) => f();
    busy = lock(round).then(() => { note = ''; }, (e) => { if (e.message === 'tap') { drop(); note = ''; } else { note = e.message === 'full' ? 'full' : e.message === 'offline' ? 'offline' : 'later'; if (note !== 'full') soon(60000); } })
      .then(() => { busy = null; tell(); if (again) { again = false; if (!note) soon(300); } });
    tell(); return busy;
  }
  function soon(ms) { clearTimeout(timer); timer = setTimeout(run, ms); }

  Store.onTouch(() => { if (ID && meta) soon(2500); });
  Store.onPhoto(async (id) => { if (!ID || !meta || !fresh()) return null; const f = (await listAll()).find((x) => x.name === 'photo-' + id + '.jpg'); if (!f) return null; const b = await body(f.id).then((r) => r.blob()); await Store.putPhoto(id, b).catch(() => {}); return b; });
  addEventListener('online', () => soon(500)); document.addEventListener('visibilitychange', () => { if (!document.hidden) soon(300); });
  if (ID && meta) soon(400);

  return { prepare, connect, disconnect, run, on: (f) => { onState = f; }, onPhoto: () => {}, get state() { return state(); }, get email() { return meta ? meta.email : ''; } };
})();
