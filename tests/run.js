// Runs the real site in a phone-sized browser. Google is played by a small stand-in below, so no account is needed.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), serve = require('./serve');
const SITE = path.join(__dirname, '..', 'site'), SHOTS = process.env.SHOTS;
let passed = 0, failed = 0;
const is = (name, got, want) => { const a = JSON.stringify(got), b = JSON.stringify(want); if (a === b) passed++; else { failed++; console.log('FAIL ' + name + '\n  got  ' + a + '\n  want ' + b); } };
const wait = (p, ms = 750) => p.waitForTimeout(ms);
const act = (p, a) => p.locator('[data-act="' + a + '"]').first(), L = (p, l) => p.locator('[aria-label="' + l + '"]').first();
const words = (p) => p.$$eval('.lay:not(.going) .tx span', (x) => x.map((e) => e.textContent)), mid = async (p) => (await words(p))[4];

function fakeDrive() {
  const files = new Map(); let n = 0; const d = { files, calls: 0, down: 0 };
  d.handle = async (route) => {
    const q = route.request(), u = new URL(q.url()), m = q.method(), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, json = (o, status = 200) => route.fulfill({ status, headers: cors, json: o });
    if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    d.calls++; if (d.down) return json({ error: {} }, d.down); if (q.headers().authorization !== 'Bearer good') return json({}, 401);
    if (u.pathname.endsWith('/about')) return json({ user: { permissionId: 'me', emailAddress: 'someone@example.com' } });
    const id = u.pathname.split('/files/')[1];
    if (u.pathname.startsWith('/upload')) {
      const raw = q.postDataBuffer(), mark = Buffer.from(/boundary=(\S+)/.exec(q.headers()['content-type'])[1]), sep = Buffer.from('\r\n\r\n');
      const h1 = raw.indexOf(sep) + 4, e1 = raw.indexOf(mark, h1) - 4, h2 = raw.indexOf(sep, e1) + 4, e2 = raw.lastIndexOf(mark) - 4, head = JSON.parse(raw.subarray(h1, e1)), key = id || 'f' + ++n;
      files.set(key, { ...(files.get(key) || {}), ...head, id: key, body: raw.subarray(h2, e2) }); return json({ id: key });
    }
    if (!id) return json({ files: [...files.values()].map(({ body, ...f }) => f) });
    if (!files.has(id)) return json({}, 404); if (m === 'DELETE') { files.delete(id); return route.fulfill({ status: 204, headers: cors }); }
    return route.fulfill({ status: 200, headers: cors, body: files.get(id).body });
  };
  d.plans = () => [...files.values()].filter((f) => f.name.startsWith('plan-')).map((f) => JSON.parse(f.body)); return d;
}
const GSI = "window.google={accounts:{oauth2:{initTokenClient:(c)=>({requestAccessToken:()=>setTimeout(()=>c.callback({access_token:window.badToken?'bad':'good',expires_in:3600}),50)}),hasGrantedAllScopes:()=>true,revoke:(t,f)=>f({successful:true})}}}";

(async () => {
  const server = await serve(0), base = 'http://localhost:' + server.address().port + '/goleor/', b = await chromium.launch(), errors = [], outside = [];
  const phone = { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 };
  async function open(drive, opt = phone, before) {
    const c = await b.newContext({ ...opt, serviceWorkers: drive ? 'block' : 'allow', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
    if (drive) { await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.GOLEOR={googleClientId:'test'}" })); await c.route('https://accounts.google.com/**', (r) => r.fulfill({ contentType: 'text/javascript', body: GSI })); await c.route('https://www.googleapis.com/**', drive.handle); }
    if (before) await c.addInitScript(before);
    const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); p.on('console', (m) => { if (m.type() === 'error' && !/401|503|ERR_INTERNET|ERR_FAILED|Failed to load/.test(m.text())) errors.push(m.text()); }); p.on('request', (q) => { if (!q.url().startsWith(base) && !/^(blob|data):/.test(q.url())) outside.push(q.url()); });
    await p.goto(base); await wait(p, 900); if (await p.locator('.film').count()) await p.locator('.shut').tap().catch(() => p.locator('.shut').click()); await wait(p, 300); return p;
  }
  const shot = (p, n) => (SHOTS ? p.screenshot({ path: path.join(SHOTS, n + '.png') }) : 0);

  const parts = {
    async 'first visit'() {
      const c = await b.newContext(phone), p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); await p.goto(base); await wait(p, 900); is('explainer opens by itself', await p.locator('.film').count(), 1); await wait(p, 7000); await shot(p, 'intro');
      await act(p, 'begin').tap(); await wait(p, 500); await p.keyboard.type('More time outside'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await wait(p, 300); await shot(p, 'first-plan'); is('first plan', [(await words(p))[0], await mid(p)], ['Health', 'More time outside']);
      is('the samples step aside', await p.evaluate(() => Store.live().length), 1); await p.reload(); await wait(p, 900); is('explainer shows once', [await p.locator('.film').count(), await mid(p)], [0, 'More time outside']);
      await act(p, 'look').tap(); await wait(p, 500); const seen = []; for (const k of await p.$$eval('.lk[data-v]', (x) => x.map((e) => e.dataset.v))) { const ok = await p.evaluate((n) => Promise.all(['art/' + n + '.jpg', 'art/t-' + n + '.jpg', ...(n === 'aran' || n === 'washi' ? [] : ['art/' + n + 'w.jpg'])].map((u) => fetch(u).then((r) => r.ok))).then((x) => x.every(Boolean)), k); if (!ok) seen.push(k); } is('every scene has its pictures', seen, []); await shot(p, 'look');
    },
    async 'saving on this device'() {
      const p = await open(); await act(p, 'menu').tap(); await wait(p, 400); await shot(p, 'menu'); is('no Google button without an ID', await act(p, 'google').count(), 0); await act(p, 'new').tap(); await wait(p, 300);
      await p.keyboard.type('Learn the fiddle'); await p.keyboard.press('Enter'); await p.keyboard.type('Find a teacher'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await p.reload(); await wait(p, 900);
      is('kept after closing', [(await words(p))[0], await mid(p)], ['Find a teacher', 'Learn the fiddle']);
      const q = await p.context().newPage(); await q.goto(base); await wait(q, 700); await L(q, 'Tick Find a teacher').tap(); await wait(p, 300); is('a second tab stays in step', await L(p, 'Untick Find a teacher').count(), 1);
      await L(p, 'Open Find a teacher').tap(); await wait(p); await act(p, 'look').tap(); await wait(p, 300); await p.locator('#photo').setInputFiles(path.join(SITE, 'art', 'nightw.jpg')); await wait(p, 900); await p.reload(); await wait(p, 1000);
      is('photo kept', await p.$eval('.scene', (e) => e.style.backgroundImage.slice(5, 10)), 'blob:');
      // backup, then open it in a clean browser
      await act(p, 'menu').tap(); await wait(p, 350); const [d] = await Promise.all([p.waitForEvent('download'), act(p, 'backup').tap()]), f = path.join(os.tmpdir(), 'goleor-test-backup.json'); await d.saveAs(f);
      await p.evaluate(() => { navigator.canShare = () => true; navigator.share = async (x) => { window.kept = x.files[0].name; }; }); await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'backup').tap(); await wait(p, 300); is('a phone saves it through the share options', await p.evaluate(() => window.kept), 'goleor-backup.json');
      const r = await open(); await act(r, 'menu').tap(); await wait(r, 350); await r.locator('#unpack').setInputFiles(f); await wait(r, 900); is('backup opens', (await r.$$eval('.cap span', (x) => x.map((e) => e.textContent))).includes('Learn the fiddle'), true);
      const n = await r.$$eval('.cap', (x) => x.length); await act(r, 'menu').tap(); await wait(r, 350); await r.locator('#unpack').setInputFiles(f); await wait(r, 600); is('opening it twice adds nothing', await r.$$eval('.cap', (x) => x.length), n);
      await act(r, 'menu').tap(); await wait(r, 350); await r.locator('#unpack').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"goleor":1,"plans":[{"id":"\\"><img src=x onerror=alert(1)>","root":{"t":"bad"}}]}') }); await wait(r, 500); is('a tampered backup is refused', await r.locator('#toast span').textContent(), 'That is not a Goleor backup');
    },
    async 'clearing ticks'() {
      const p = await open(), names = () => p.$$eval('.lay:not(.going) .o.full .tx span', (x) => x.map((e) => e.textContent)); await L(p, 'Open Home').tap(); await wait(p); const had = await names(); is('some are ticked', had.length > 2, true); await shot(p, 'clear');
      await L(p, 'Clear the ticks').tap(); await wait(p, 300); is('all cleared, and the button goes', [await names(), await p.locator('.lay .mid.can').count()], [[], 0]); await shot(p, 'cleared'); await p.locator('#toast button').tap(); await wait(p, 300); is('undo brings them back', await names(), had);
      await L(p, 'Clear the ticks').tap(); await p.reload(); await wait(p, 900); is('stays cleared', await names(), []); await act(p, 'back').tap(); await wait(p);
      const inside = () => p.evaluate(() => Store.live()[0].root.kids.map((n) => n.kids.filter((k) => k && k.d === true).length)), was = await inside(); is('Work is finished by its squares', await names(), ['Work']); await L(p, 'Clear the ticks').tap(); await wait(p, 300); const now = await inside();
      is('so its squares are cleared, and unfinished cards keep theirs', [await names(), now], [[], was.map((n, i) => (i === 6 ? 0 : n))]);
    },
    async 'starting fresh, and streaks'() {
      const c = await b.newContext({ ...phone, timezoneId: 'Europe/Dublin' }), p = await c.newPage(), monday = new Date('2027-03-01T08:00:00Z'); p.on('pageerror', (e) => errors.push(String(e)));
      const at = async (iso) => { await p.clock.setSystemTime(new Date(iso)); await p.reload(); await wait(p, 700); };
      await p.clock.setSystemTime(monday); await p.goto(base); await wait(p, 900); await p.locator('.shut').tap(); await wait(p, 300);
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'store').tap(); await wait(p, 700); await shot(p, 'store'); await L(p, 'Use Morning routine').tap(); await wait(p, 900); is('a ready-made plan opens', await mid(p), 'Morning routine'); await shot(p, 'routine');
      const all = async () => { for (const n of (await words(p)).filter((_, i) => i !== 4)) await L(p, 'Tick ' + n).tap(); }, ticked = () => p.locator('.lay .o.full').count(), run = () => p.$eval('.lay .mid .sk', (e) => e.textContent);
      await all(); is('one day done', [await ticked(), await run()], [8, '1']); const seen = await p.evaluate(() => [...Store.plans.values()][0].at);
      await at('2027-03-02T07:00:00Z'); is('the next day starts fresh and keeps the streak', [await ticked(), await run()], [0, '1']); is('which is not an edit', await p.evaluate(() => [...Store.plans.values()][0].at), seen);
      await all(); is('two in a row', [await run(), await p.locator('#toast span').textContent()], ['2', 'Morning routine: 2 days in a row']); await L(p, 'Untick Stretch').tap(); is('unticking takes the day back', await run(), '1'); await L(p, 'Tick Stretch').tap(); await L(p, 'Clear the ticks').tap(); await wait(p, 200); is('clearing keeps it', [await ticked(), await run()], [0, '2']);
      await at('2027-03-04T07:00:00Z'); is('a missed day ends it', await run(), ''); await act(p, 'more').tap(); await wait(p, 400); is('the best is remembered', await p.locator('#st').textContent(), 'Ticks clear every night. Streak: 0 days. Best: 2.'); await shot(p, 'options');
      await p.locator('[data-act="rep"][data-v="week"]').tap(); await p.locator('#note').fill('Coffee after, not before'); await p.locator('#due').fill('2027-03-06'); await p.locator('.veil').tap({ position: { x: 20, y: 80 } }); await wait(p, 300); is('note and due date show', await p.$eval('.lay .mid .sk', (e) => [...e.children].map((x) => x.textContent)), ['', 'by ' + await p.evaluate(() => new Date(2027, 2, 6).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })), '']);
      await L(p, 'Tick Stretch').tap(); await at('2027-03-07T22:00:00Z'); is('still this week on Sunday', await ticked(), 1); await at('2027-03-08T07:00:00Z'); is('cleared on Monday', await ticked(), 0); await shot(p, 'badges');
      await L(p, 'Tick Stretch').tap(); await p.clock.setSystemTime(new Date('2027-03-15T07:00:00Z')); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(p, 200); is('and while it stays open', await ticked(), 0);
      const same = await p.evaluate(() => { const full = (n) => n.d === true, mk = () => ({ rep: 'day', on: '2027-10-30', d: true, kids: null }), a = mk(), out = []; Habits.roll(a, new Date(2027, 9, 31, 9), full); out.push(a.on, a.d, Habits.streak(a).now); const w = mk(); Habits.roll(w, new Date(2027, 9, 29, 23), full); out.push(w.d); const x = mk(); Habits.roll(x, new Date(2026, 1, 1), full); out.push(x.d, x.on); return out; }); is('clocks changing, flying west and a wrong clock', same, ['2027-10-31', null, 1, true, true, '2026-02-01']);
      is('weeks and months across a year end', await p.evaluate(() => [Habits.start('week', new Date(2027, 0, 1)), Habits.before('week', '2027-01-04'), Habits.before('month', '2027-01-01'), Habits.before('year', '2027-01-01')]), ['2026-12-28', '2026-12-28', '2026-12-01', '2026-01-01']);
      // today and find
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'today').tap(); await wait(p, 500); await shot(p, 'today'); await p.locator('.tall [aria-label="Tick Stretch"]').tap(); await wait(p, 200); is('ticked from Today', await p.evaluate(() => Store.live()[0].root.kids[3].d), true); await act(p, 'close').tap({ position: { x: 10, y: 10 } }); await wait(p, 300);
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'find').tap(); await wait(p, 300); await p.locator('#q').fill('coffee AFTER'); is('found by its note', await p.$$eval('#hits .nm', (x) => x.map((e) => e.firstChild.textContent)), ['Morning routine']); await p.locator('#hits .nm').tap(); await wait(p, 600); is('and opened', await mid(p), 'Morning routine');
    },
    async 'reminders'() {
      const p = await open(); await p.evaluate(() => { Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true }); navigator.share = async (x) => { window.sent = { name: x.files[0].name, type: x.files[0].type, text: await x.files[0].text() }; }; window.open = (u) => { window.went = u; }; });
      await L(p, 'Open Health').tap(); await wait(p); await act(p, 'more').tap(); await wait(p, 300); await act(p, 'remind').tap(); await wait(p, 400); await shot(p, 'remind'); await p.locator('#rday').fill('2099-01-05'); await p.locator('#rtime').fill('07:30'); await p.locator('[data-act="every"][data-v="week"]').tap(); await act(p, 'tocal').tap(); await wait(p, 300);
      const s = await p.evaluate(() => window.sent); is('a calendar reminder', [s.name, s.type, ...['DTSTART:20990105T073000', 'RRULE:FREQ=WEEKLY', 'SUMMARY:Health', 'TRIGGER:PT0M'].map((x) => s.text.includes('\r\n' + x + '\r\n'))], ['reminder.ics', 'text/calendar', true, true, true, true]);
      is('awkward words are safe and lines are short', await p.evaluate(() => { const t = Habits.calendar({ title: 'a,b;c\nBEGIN:X ' + 'é'.repeat(80), at: new Date(), link: 'x' }); return [t.includes('\r\nBEGIN:X'), t.includes('SUMMARY:a\\,b\\;c\\nBEGIN'), t.split('\r\n').every((l) => new TextEncoder().encode(l).length <= 75)]; }), [false, true, true]);
      await act(p, 'more').tap(); await wait(p, 300); await act(p, 'remind').tap(); await wait(p, 300); is('the time is remembered', await p.locator('#rtime').inputValue(), '07:30'); await p.locator('[data-act="every"][data-v=""]').tap(); await p.locator('#rday').fill('2001-01-01'); await act(p, 'togoogle').tap(); is('not in the past', await p.locator('#toast span').textContent(), 'That time has already gone'); await p.locator('#rday').fill('2099-01-05'); await act(p, 'togoogle').tap(); is('Google Calendar', await p.evaluate(() => [new URL(window.went).searchParams.get('text'), new URL(window.went).searchParams.get('dates')]), ['Health', '20990105T073000/20990105T074500']);
    },
    async 'a saved reminder'() {
      const p = await open(), rem = () => p.evaluate(() => Store.live()[0].root.kids.find((n) => n && n.t === 'Health').rem), sheet = async (x) => { await act(p, 'more').tap(); await wait(p, 300); if (x) { await act(p, x).tap(); await wait(p, 400); } };
      await L(p, 'Open Health').tap(); await wait(p); await sheet('remind'); await p.locator('#rday').fill('2001-01-01'); await act(p, 'setrem').tap(); is('Done refuses a time that has gone', [await p.locator('#toast span').textContent(), await rem()], ['That time has already gone', undefined]);
      await p.locator('#rday').fill('2099-01-05'); await p.locator('#rtime').fill('07:30'); await shot(p, 'remind-done'); await act(p, 'setrem').tap(); await wait(p, 400); await shot(p, 'saved');
      is('Done saves it and says so', [await rem(), await p.locator('#toast span').textContent(), await p.locator('.sheet').count()], [{ d: '2099-01-05', t: '07:30', e: '' }, 'Saved to your schedule. Find it in the menu, under Schedule and streaks.', 0]);
      is('pointing at the menu', await p.evaluate(() => { const m = document.querySelector('.ib.here').getBoundingClientRect(), t = document.getElementById('toast').getBoundingClientRect(); return [m.left < t.left + 19 && t.left + 19 < m.right, t.top >= m.bottom, t.right <= innerWidth]; }), [true, true, true]);
      await sheet('remind'); is('and it opens as it was set', [await p.locator('#rday').inputValue(), await p.locator('#rtime').inputValue()], ['2099-01-05', '07:30']); await p.keyboard.press('Escape'); await wait(p, 200);
      await sheet(); await act(p, 'optdone').tap(); await wait(p, 200); is('Done with nothing new just closes', [await p.locator('.sheet').count(), await p.locator('.ib.here').count()], [0, 0]);
      await sheet(); await p.locator('#due').fill('2098-03-01'); await act(p, 'optdone').tap(); await wait(p, 200); is('a due date says it is saved too', await p.locator('.ib.here').count(), 1);
      await act(p, 'menu').tap(); await wait(p, 350); await shot(p, 'menu2'); is('the menu name', await act(p, 'stats').textContent(), 'Schedule and streaks'); await act(p, 'stats').tap(); await wait(p, 500); await shot(p, 'schedule'); is('both are in the schedule', await p.locator('.it:has(.cal)').count(), 2);
    },
    async 'inviting a friend'() {
      const grab = (p) => p.evaluate(() => { navigator.share = async (x) => { window.said = x.text; }; }), menu = async (p, x) => { await act(p, 'menu').tap(); await wait(p, 350); await act(p, x).tap(); await wait(p, 400); }, toast = (p) => p.locator('#toast span').textContent(), link = (s) => /\S+$/.exec(s)[0];
      const a = await open(); await grab(a); await menu(a, 'invite'); await shot(a, 'invite'); await act(a, 'sendinv').tap(); await wait(a, 300); const inv = link(await a.evaluate(() => window.said)); is('the invite link', /\?gift=(holland|venice|arizona|lighthouse)&from=[A-Z2-9]{5}$/.test(inv), true);
      const c = await b.newContext(phone), f = await c.newPage(); f.on('pageerror', (e) => errors.push(String(e))); await f.goto(inv); await wait(f, 900); await act(f, 'begin').tap(); await wait(f, 700); await grab(f); for (const w of ['My year', 'Run', 'Read']) { await f.keyboard.type(w); await f.keyboard.press('Enter'); } await f.keyboard.press('Escape'); await wait(f, 1000); is('not asked too soon', await act(f, 'sendthx').count(), 0);
      await L(f, 'Add Home or your own in square 3').tap(); await f.keyboard.type('Rest'); await f.keyboard.press('Enter'); await f.keyboard.press('Escape'); await wait(f, 1100); await shot(f, 'thank'); is('a new friend is asked to say thanks', await act(f, 'sendthx').count(), 1); await act(f, 'sendthx').tap(); await wait(f, 300); const thx = link(await f.evaluate(() => window.said)); is('the thank-you link', /\?thanks=[A-Z2-9]{9}$/.test(thx), true);
      await act(f, 'menu').tap(); await wait(f, 350); is('and only once', await act(f, 'thank').count(), 0);
      const gifts = (p) => p.evaluate(() => Store.prefs.gifts || []); await a.goto(thx); await wait(a, 900); is('the sender gets one too', [await gifts(a), await toast(a), a.url()], [['holland'], 'Your friend said thanks. Holland is yours to keep. Find it in Look', base]); await a.goto(thx); await wait(a, 900); is('once for each friend', [await gifts(a), await toast(a)], [['holland'], 'You already have the background from that thank-you']);
      const s = await (await b.newContext(phone)).newPage(); s.on('pageerror', (e) => errors.push(String(e))); await s.goto(thx); await wait(s, 900); await shot(s, 'thanks-code'); is('anywhere else it shows a code', [(await s.locator('.code').textContent()).replace(' ', ''), await s.locator('.film').count(), await gifts(s)], [thx.slice(-9), 0, []]);
      await menu(a, 'invite'); const type = async (x) => { await a.locator('#tcode').fill(x); await act(a, 'claim').tap(); await wait(a, 250); }; await type('hello'); is('nonsense is refused', await toast(a), 'That is not a thank-you code'); const mine = thx.slice(-9, -4); await type(mine.toLowerCase() + ' abcd'); is('a typed code works', await gifts(a), ['venice', 'holland']); await menu(a, 'invite'); await shot(a, 'invite-won'); await type(base + '?thanks=' + mine + 'EFGH'); await menu(a, 'invite'); await type(mine + 'JKMN'); await menu(a, 'invite'); await type(mine + 'PQRS'); is('then the ones that move, never the dearest', (await gifts(a))[0], 'orbit');
      const two = await a.context().newPage(); await two.goto(base); await wait(two, 800); await two.evaluate(() => { Store.prefs.gifts = [...Store.prefs.gifts, 'koi']; Store.persist(); }); await a.evaluate(() => Store.persist()); is('a second tab never loses one', (await gifts(a)).includes('koi') && await a.evaluate(() => JSON.parse(localStorage.getItem('goleor-1')).prefs.gifts.includes('koi')), true); await two.close();
      await a.goto(inv); await wait(a, 900); is('your own invite earns nothing', await a.evaluate(() => !!Store.prefs.from), false);
    },
    async 'gifts and the store'() {
      const c = await b.newContext(phone), p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); await p.goto(base + '?gift=koi'); await wait(p, 900); is('the address is tidied', p.url(), base); await act(p, 'begin').tap(); await wait(p, 700);
      is('an empty plan already wearing the gift', await p.evaluate(() => [Store.live().length, Store.live()[0].root.look, Store.live()[0].root.t]), [1, 'koi', '']); await p.keyboard.type('My year'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await wait(p, 400); await shot(p, 'gift');
      await p.goto(base + '?gift=orbit'); await wait(p, 900); is('someone already here keeps their plans', [await p.evaluate(() => Store.live().length), await p.locator('#toast span').textContent()], [1, 'The Space background is yours, a gift from a friend']); await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'new').tap(); await wait(p, 500); is('and the next one wears it', await p.evaluate(() => Store.live()[1].root.look), 'orbit'); await p.keyboard.press('Escape');
      await p.goto(base + '?gift=' + encodeURIComponent('"><img src=x>')); await wait(p, 700); is('nonsense is ignored', [await p.locator('#toast').isVisible(), p.url()], [false, base]);
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'store').tap(); await wait(p, 500); await L(p, 'Use the Blossom background').tap(); await wait(p, 700); const look = () => p.evaluate(() => Store.live()[1].root.look); is('worn from the store', await look(), 'blossom'); await p.locator('#toast button').tap(); await wait(p, 300); is('and undone', await look(), 'orbit');
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'store').tap(); await wait(p, 500); await L(p, 'Use Perfect guy').tap(); await wait(p, 700); await L(p, 'Add Height or your own in square 1').tap(); await p.keyboard.type('6 foot 2'); await p.keyboard.press('Enter'); await p.keyboard.press('Enter'); await p.keyboard.type('Galway'); await p.keyboard.press('Enter'); await p.keyboard.press('Escape'); await wait(p, 300);
      is('questions become answers, and skipped ones stay empty', await p.evaluate(() => Store.live().pop().root.kids.map((n) => n && n.t)), ['Height: 6 foot 2', null, 'Location: Galway', null, null, null, null, null]); await p.reload(); await wait(p, 900); is('and the questions are still there', (await words(p))[1], 'Salary'); await shot(p, 'guy'); await act(p, 'share').tap(); await wait(p, 900); await shot(p, 'share');
      is('every ready-made plan fits', await p.evaluate(() => { const bad = [], walk = (x) => { if (typeof x === 'string') { if (x.length > 80) bad.push(x); return; } if ((x.kids || []).length > 8 || (x.rep && !Habits.EVERY[x.rep])) bad.push(x.t); (x.kids || []).forEach(walk); }; Shop.plans.forEach(walk); return bad; }), []);
    },
    async 'stats and dating'() {
      const p = await open(); await p.evaluate(() => { const r = Store.live()[0], g = r.root.kids[5], now = new Date(), full = (n) => n.d === true; Habits.set(g.kids[0], 'day', now, full); const l = []; let k = g.kids[0].on; for (let i = 0; i < 9; i++) { k = Habits.before('day', k); if (i !== 5) l.push(k); } g.kids[0].log = { day: l.sort() }; Habits.set(g.kids[4], 'week', now, full); g.kids[4].rem = { d: '2020-01-01', t: '07:30', e: 'day' }; r.root.kids[1].due = '2098-05-01'; Store.touch(r.id); });
      await act(p, 'menu').tap(); await wait(p, 350); await shot(p, 'menu'); await act(p, 'stats').tap(); await wait(p, 500); await shot(p, 'stats');
      is('streaks, best first', await p.$$eval('.tall .it:has(.dots7) .nm small', (x) => x.map((e) => e.textContent)), ['5 days in a row', 'No streak yet']); is('the last seven days', await p.$$eval('.dots7', (x) => [...x[0].children].map((e) => +!!e.className)), [0, 1, 1, 1, 1, 1, 0].map((v, i) => (i === 0 ? 0 : v)));
      is('what is coming up, soonest first', await p.$$eval('.it:has(.cal) .nm', (x) => x.map((e) => e.firstChild.textContent)), ['Drink more water', 'Travel']); await p.locator('[data-act="unremind"]').tap(); await wait(p, 200); is('a reminder can be taken off', await p.locator('[data-act="unremind"]').count(), 0); await p.locator('#toast button').tap(); await wait(p, 200); is('and put back', await p.locator('[data-act="unremind"]').count(), 1);
      is('when a reminder next rings', await p.evaluate(() => { const f = (d, t, e, now) => { const x = Habits.next({ d, t, e }, new Date(now)); return x && Habits.iso(x); }; return [f('2027-01-31', '09:00', 'month', '2027-02-01T10:00'), f('2027-01-04', '09:00', 'week', '2027-01-11T09:30'), f('2024-02-29', '09:00', 'year', '2027-01-01T00:00'), f('2027-01-04', '09:00', '', '2027-01-05T00:00'), f('2027-03-01', '09:00', 'day', '2027-03-28T08:00')]; }), ['2027-03-31', '2027-01-18', '2028-02-29', null, '2027-03-28']);
      await act(p, 'close').tap({ position: { x: 10, y: 10 } }); await wait(p, 300); await act(p, 'menu').tap(); await wait(p, 350); is('dating is marked as coming', await act(p, 'dating').textContent(), 'DatingComing soon'); await act(p, 'dating').tap(); await wait(p, 400); await shot(p, 'dating'); await act(p, 'looking').tap(); await wait(p, 700); is('and there is a board for it', await mid(p), 'Looking for'); await p.reload(); await wait(p, 800);
    },
    async 'moving backgrounds'() {
      const p = await open(), lit = () => p.evaluate(() => { const c = document.getElementById('live'), d = c.getContext('2d').getImageData(0, 0, c.width || 1, c.height || 1).data; let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i]) n++; return n; }), wear = async (k) => { await p.evaluate((k) => { const r = Store.live()[0]; r.root.kids[3].look = k; Store.touch(r.id); }, k); await L(p, 'Open Home').tap(); await wait(p, 1800); };
      is('a still picture has nothing moving', await lit(), 0); await wear('tree'); const some = await lit(); await shot(p, 'tree'); is('the tree has blossom', some > 500, true); for (const n of ['Paint the hall']) await L(p, 'Tick ' + n).tap(); await wait(p, 1500); is('a tick brings more', (await lit()) > some, true); await shot(p, 'tree-full');
      for (const k of ['lanterns', 'valley', 'koi', 'orbit', 'jungle', 'blossom']) { await act(p, 'back').tap(); await wait(p, 700); await wear(k); is(k + ' moves', (await lit()) > 0, true); await shot(p, k); } await act(p, 'share').tap(); await wait(p, 700); await act(p, 'close').tap({ position: { x: 10, y: 10 } }); await act(p, 'zoom').tap(); await wait(p, 1300); is('and rests while zoomed out', await lit(), 0);
    },
    async 'paying for a background'() {
      const c = await b.newContext({ ...phone, serviceWorkers: 'block' }), asked = []; await c.route('**/config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "window.GOLEOR={googleClientId:'',polar:{org:'org1',items:{holland:{link:'https://buy.polar.sh/x',benefit:'b1'},tree:{link:'https://buy.polar.sh/t',benefit:'b2'}}}}" }));
      await c.route('https://api.polar.sh/**', (r) => { const q = r.request(), h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }; if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h }); const x = q.postDataJSON(); asked.push(x); return x.key === 'GOOD' ? r.fulfill({ status: 200, headers: h, json: { status: 'granted', benefit_id: 'b1' } }) : r.fulfill({ status: 404, headers: h, json: { error: 'ResourceNotFound' } }); });
      const p = await c.newPage(); p.on('pageerror', (e) => errors.push(String(e))); await p.goto(base); await wait(p, 900); await p.locator('.shut').tap(); await wait(p, 300); const look = () => p.evaluate(() => Store.live()[0].root.look), store = async () => { await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'store').tap(); await wait(p, 400); };
      await store(); await L(p, 'Use the Holland background').tap(); await wait(p, 400); await shot(p, 'buy'); is('a price instead of the picture', [await look(), await p.locator('.buy a').getAttribute('href'), await p.locator('.buy a').textContent()], ['hills', 'https://buy.polar.sh/x', 'Buy for $1.99']);
      await p.locator('#code').fill('BAD'); await act(p, 'unlock').tap(); await wait(p, 300); is('a wrong code', [await look(), await p.locator('#toast span').textContent()], ['hills', 'That code did not work']); await p.locator('#code').fill(' GOOD '); await act(p, 'unlock').tap(); await wait(p, 600); is('the right code opens it', await look(), 'holland'); is('only the code is sent', asked[1], { key: 'GOOD', organization_id: 'org1' });
      await p.reload(); await wait(p, 900); is('and it stays open, alone', await p.evaluate(() => [Pay.has('holland'), Pay.has('tree'), Pay.has('hills'), Pay.has('koi')]), [true, false, true, false]); await p.evaluate(() => { const r = Store.live()[0]; r.root.kids[0].look = 'koi'; Store.touch(r.id); }); is('what is already on a plan is never taken away', await p.evaluate(() => Pay.has('koi')), true);
      await act(p, 'look').tap(); await wait(p, 300); await p.locator('.lk[data-v="tree"]').tap(); await wait(p, 400); is('Look asks too', await p.locator('.buy h2').textContent(), 'Growing tree');
    },
    async 'back gesture'() {
      const p = await open(); await L(p, 'Open Health').tap(); await wait(p); await L(p, 'Open Run 10k').tap(); await wait(p); is('two deep', await mid(p), 'Run 10k');
      await act(p, 'share').tap(); await wait(p, 400); await p.goBack(); await wait(p, 400); is('back closes the sheet first', [await p.locator('.sheet').count(), await mid(p)], [0, 'Run 10k']);
      await p.goBack(); await wait(p); is('then steps out one', await mid(p), 'Health'); await act(p, 'back').tap(); await wait(p); is('the arrow agrees', await mid(p), 'A calmer, stronger year'); is('nothing left to go back to', await p.evaluate(() => (history.state || { d: 0 }).d), 0);
      await L(p, 'Open Health').tap(); await wait(p); await L(p, 'Open Run 10k').tap(); await wait(p); await act(p, 'home').tap(); await wait(p); await L(p, 'Open Mind').tap(); await wait(p); await p.goBack(); await wait(p); is('home then in then back', await mid(p), 'A calmer, stronger year');
      await p.goForward(); await wait(p); is('forward does no harm', [await mid(p), await p.evaluate(() => (history.state || { d: 0 }).d)], ['A calmer, stronger year', 0]);
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'list').tap(); await wait(p, 400); await p.goBack(); await wait(p, 500); is('back leaves My plans', await p.locator('#shelf').isHidden(), true);
    },
    async 'zoom and back'() {
      const p = await open(), d = () => p.evaluate(() => (history.state || { d: 0 }).d); await act(p, 'zoom').tap(); await wait(p, 900); is('zoomed out', [await p.locator('#mega').isVisible(), await d()], [true, 1]); await shot(p, 'zoom1'); await act(p, 'zoom').tap(); await wait(p, 900); await shot(p, 'zoom2');
      const b2 = await p.locator('#mega').boundingBox(); await p.touchscreen.tap(b2.x + b2.width * 0.17, b2.y + b2.height * 0.17); await wait(p, 900); const m = await mid(p); is('a tap opens a card', typeof m, 'string');
      await p.goBack(); await wait(p, 900); is('back returns to all cards', await p.locator('#mega').isVisible(), true); await p.goBack(); await wait(p, 1200); is('then to the home card', [await p.locator('.lay').count(), await mid(p), await d()], [1, 'A calmer, stronger year', 0]);
      await act(p, 'menu').tap(); await wait(p, 350); await p.locator('[data-act="sethome"][data-v="2"]').tap(); await wait(p, 900); is('home set to 81 cards leaves on back', await d(), 0); await p.reload(); await wait(p, 900); is('and stays after closing', [await p.locator('#mega').isVisible(), await d()], [true, 0]);
      await act(p, 'share').tap(); await wait(p, 1500); is('the wide view can be shared', await p.evaluate(() => { const g = document.getElementById('card').getContext('2d').getImageData(300, 300, 1, 1).data; return g[3]; }), 255); await shot(p, 'zoom-share'); await p.goBack(); await wait(p, 400); is('back closes sharing', [await p.locator('.sheet').count(), await d()], [0, 0]);
    },
    async 'own photos join up too'() {
      const p = await open(), f = path.join(SITE, 'art', 'nightw.jpg'); await p.evaluate(() => { const r = Store.live()[0]; ['gold', 'sahara', 'riot', 'ink', 'gold', 'sahara', 'riot', 'ink'].forEach((k, i) => { r.root.kids[i].look = k; }); Store.touch(r.id); });
      const pick = async (how) => { await act(p, 'look').tap(); await wait(p, 400); await how(); await wait(p, 900); await act(p, 'close').tap(); await wait(p, 200); }, upload = () => p.locator('#photo').setInputFiles(f), again = () => p.locator('.lk[data-v^="ph:"]').first().tap();
      await pick(upload); for (const [n, how] of [['Mind', upload], ['Travel', again], ['Home', again]]) { await L(p, 'Open ' + n).tap(); await wait(p); await pick(how); await act(p, 'back').tap(); await wait(p); }
      is('one photo, however it was picked', await p.evaluate(() => Store.photoLooks().length), 1); await act(p, 'look').tap(); await wait(p, 500); await shot(p, 'photo-look'); await act(p, 'close').tap(); await act(p, 'zoom').tap(); await wait(p, 1200); await shot(p, 'photo-block');
      is('and one picture over the four', await p.evaluate(() => { let n = 0; const d = CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (i.src && i.src.startsWith('blob:')) n++; return d.call(this, i, ...a); }; Mega.redraw(); return new Promise((ok) => setTimeout(() => ok(n), 200)); }), 1);
    },
    async 'step by step from the deepest card'() {
      const p = await open(); await p.evaluate(() => {
        const mk = (t, first) => ({ t, d: null, look: null, font: null, kids: first === undefined ? null : Array.from({ length: 8 }, (_, i) => (i ? mk(t + i) : first)) }), r = Store.live()[0];
        r.root = mk('Top', mk('One', mk('Two', mk('Three', null)))); r.root.look = 'hills'; Store.prefs.intro = 2; Store.prefs.cur = { id: r.id, path: [0, 0, 0] }; Store.touch(r.id); });
      await p.reload(); await wait(p, 900); is('starts on the deepest card', await mid(p), 'Three');
      // the card in the middle of the screen, found by where a tap would land
      const middle = () => p.evaluate(() => { const c = document.getElementById('mega'), e = Mega.hit(c.clientWidth / 2, c.clientHeight / 2); return [e && e.c.name, Mega.depth, Mega.whole]; }), got = [];
      for (let i = 0; i < 4; i++) { await act(p, 'zoom').tap(); await wait(p, 900); got.push(await middle()); }
      is('one step out at a time, up to the whole plan', got, [['Three', 4, false], ['Two', 4, false], ['One', 4, false], ['Top', 4, true]]); is('no further out', await act(p, 'zoom').isDisabled(), true);
      const back = []; for (let i = 0; i < 3; i++) { await act(p, 'zoomin').tap(); await wait(p, 900); back.push(await middle()); } is('and in again the same way', back, [['One', 4, false], ['Two', 4, false], ['Three', 4, false]]);
      await act(p, 'zoomin').tap(); await wait(p, 1000); is('to the card it started from', [await mid(p), await act(p, 'zoomin').isDisabled()], ['Three', true]);
      await act(p, 'home').tap(); await wait(p, 900); const down = [], up = []; for (let i = 0; i < 4; i++) { await act(p, 'zoom').tap(); await wait(p, 900); down.push(await middle()); if (i === 1) await shot(p, 'uneven'); } for (let i = 0; i < 3; i++) { await act(p, 'zoomin').tap(); await wait(p, 900); up.push(await middle()); }
      is('from the top the main card stays and the squares divide', down, [1, 2, 3, 4].map((d) => ['Top', d, true])); is('and fold up again', up, [3, 2, 1].map((d) => ['Top', d, true])); await act(p, 'zoomin').tap(); await wait(p, 1000); is('into the top card', await mid(p), 'Top');
      await p.evaluate(() => { Store.prefs.home = 6; Store.persist(); }); await p.reload(); await wait(p, 900); await act(p, 'zoomin').tap(); await wait(p, 900); is('one level too when it opens zoomed out', await middle(), ['Top', 3, true]);
    },
    async 'one picture across a card'() {
      const p = await open(); await p.evaluate(() => { const r = Store.live()[0], strip = (n) => { if (n) { n.look = null; (n.kids || []).forEach(strip); } }; r.root.kids.forEach(strip); r.root.kids[1].look = 'santorini'; Store.touch(r.id); });
      await p.evaluate(() => { const d = CanvasRenderingContext2D.prototype.drawImage; window.drawn = []; CanvasRenderingContext2D.prototype.drawImage = function (i, ...a) { if (i.src) window.drawn.push([this.canvas.id, i.src.split('/').pop().replace(/^t-|w?\.jpg$/g, '')]); return d.call(this, i, ...a); }; });
      const seen = async (id) => { await wait(p, 500); return seen_(id); }, seen_ = (id) => p.evaluate((x) => { window.drawn = []; Mega.redraw(); return new Promise((ok) => setTimeout(() => ok(window.drawn.filter((q) => q[0] === x).map((q) => q[1]).sort()), 150)); }, id);
      const set = (looks) => p.evaluate((l) => { const r = Store.live()[0]; r.root.look = l[4]; l.forEach((k, i) => { if (i !== 4) r.root.kids[i < 4 ? i : i - 1].look = k; }); Store.touch(r.id); Mega.refresh(); }, looks), H = 'hills', S = 'santorini', G = 'gold', A = 'sahara', R = 'riot', I = 'ink';
      const run = (x) => x.reduce((o, k) => ({ ...o, [k]: (o[k] || 0) + 1 }), {});
      for (const n of ['9', '81']) { await act(p, 'zoom').tap(); await wait(p, 1000); is('a picture taken from above is never repeated over ' + n + ' cards', await seen('mega'), ['hills', 'santorini']); }
      await act(p, 'home').tap(); await wait(p, 900);
      await act(p, 'zoom').tap(); await wait(p, 1000); await set(Array(9).fill(H)); is('nine alike share one picture', await seen('mega'), [H]);
      await set([S, S, G, S, S, A, R, I, G]); is('four in a square share one', run(await seen('mega')), { gold: 2, ink: 1, riot: 1, sahara: 1, santorini: 1 }); await shot(p, 'block');
      await set([G, A, R, I, S, S, G, S, S]); is('wherever the square starts', run(await seen('mega')).santorini, 1);
      await set([S, S, S, G, A, R, I, G, A]); is('a row is not a square', run(await seen('mega')).santorini, 3);
      await set([S, S, G, S, S, A, R, I, G]); await act(p, 'zoom').tap(); await wait(p, 1000); is('still one further out', run(await seen('mega')).santorini, 1); await shot(p, 'block81');
      await p.evaluate(() => { window.drawn = []; }); await act(p, 'share').tap(); await wait(p, 1300); is('and one in the shared picture', run(await p.evaluate(() => window.drawn.filter((q) => q[0] === 'card').map((q) => q[1]))).santorini, 1);
    },
    async 'sharing'() {
      const p = await open(null, phone, () => { navigator.canShare = () => true; navigator.share = async (d) => { window.shared = { active: navigator.userActivation.isActive, file: d.files[0].name, type: d.files[0].type, big: d.files[0].size > 50000, text: d.text }; }; });
      await act(p, 'share').tap(); await wait(p, 900); await p.locator('#who').fill('Niamh'); await wait(p, 900); await shot(p, 'share'); await act(p, 'send').tap(); await wait(p, 300);
      const s = await p.evaluate(() => window.shared); is('phone share', { ...s, text: s.text.startsWith('Goleor') && s.text.includes('Niamh') && s.text.includes('/goleor/') }, { active: true, file: 'my-plan.jpg', type: 'image/jpeg', big: true, text: true });
      const q = await open(null, { viewport: { width: 1280, height: 800 } }); await act(q, 'share').click(); await wait(q, 900); const [d] = await Promise.all([q.waitForEvent('download'), act(q, 'save').click()]); is('computer saves the picture', d.suggestedFilename(), 'my-plan.jpg'); await shot(q, 'computer');
    },
    async 'offline'() {
      const p = await open(); await p.evaluate(() => navigator.serviceWorker.ready); await wait(p, 1200); await p.context().setOffline(true); await p.reload(); await wait(p, 1000);
      is('opens offline', await mid(p), 'A calmer, stronger year'); is('with its lettering', await p.evaluate(() => [...document.fonts].some((f) => f.family.includes('Alegreya') && f.weight === '700' && f.status === 'loaded')), true); is('and its picture', await p.evaluate(() => fetch(document.querySelector('.scene').style.backgroundImage.slice(5, -2)).then((r) => r.ok)), true);
    },
    async 'Google copy'() {
      const g = fakeDrive(), p = await open(g); is('nothing sent to Google before asking', [g.calls, outside.filter((u) => u.includes('google')).length], [0, 0]);
      const join = async (x) => { await act(x, 'menu').tap(); await wait(x, 350); await act(x, 'google').tap(); await wait(x, 400); await act(x, 'glink').tap(); await wait(x, 1500); };
      await L(p, 'Tick Mind').tap(); await L(p, 'Open Health').tap(); await wait(p); await act(p, 'look').tap(); await wait(p, 300); await p.locator('#photo').setInputFiles(path.join(SITE, 'art', 'nightw.jpg')); await wait(p, 900); await act(p, 'close').tap(); await act(p, 'home').tap(); await wait(p);
      await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'google').tap(); await wait(p, 400); await shot(p, 'google'); await act(p, 'glink').tap(); await wait(p, 1500); is('plans and photo copied', [g.plans().length, [...g.files.values()].filter((f) => f.name.startsWith('photo-')).length], [3, 1]);
      const q = await open(g); await join(q); is('second device has them', await L(q, 'Untick Mind').count(), 1); await L(q, 'Open Health').tap(); await wait(q, 1000); is('and the photo', await q.$eval('.scene', (e) => e.style.backgroundImage.slice(5, 10)), 'blob:'); await act(q, 'home').tap(); await wait(q);
      await L(q, 'Tick Travel').tap(); await wait(q, 3400); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(p, 1200); is('a change comes back', await L(p, 'Untick Travel').count(), 1);
      // both change the same plan while apart
      g.down = 503; await L(p, 'Tick Play').tap(); await wait(p, 30); await L(q, 'Tick Money').tap(); await wait(q, 3200); g.down = 0;
      await p.evaluate(() => Sync.run()); await q.evaluate(() => Sync.run()); await p.evaluate(() => Sync.run()); await wait(p, 300);
      const names = (x) => x.evaluate(() => Store.live().map((y) => y.root.t).sort()); is('a clash keeps both', (await names(p)).filter((x) => x.includes('other copy')).length, 1); is('and both devices agree', await names(q), await names(p));
      is('exactly', await q.evaluate(() => JSON.stringify(Store.live().map((x) => [x.id, x.root]))), await p.evaluate(() => JSON.stringify(Store.live().map((x) => [x.id, x.root]))));
      // deleting travels too
      await p.evaluate(() => { Store.remove(Store.live().find((x) => x.root.t === 'Open a small bakery').id); return Sync.run(); }); await q.evaluate(() => Sync.run()); is('a delete reaches the other device', (await names(q)).includes('Open a small bakery'), false);
      // access runs out
      await p.evaluate(() => { sessionStorage.clear(); }); await p.reload(); await wait(p, 900); is('asks for a tap', [await p.evaluate(() => Sync.state), await p.locator('#app.nudge').count()], ['tap', 1]); await act(p, 'menu').tap(); await wait(p, 350); await act(p, 'gnow').tap(); await wait(p, 400); await act(p, 'glink').tap(); await wait(p, 1200); is('and carries on', await p.evaluate(() => Sync.state), 'on');
      await act(p, 'menu').tap(); await wait(p, 350); await shot(p, 'menu-google'); await act(p, 'goff').tap(); await wait(p, 300); is('disconnecting keeps the plans', [await p.evaluate(() => Sync.state), (await names(p)).length], ['off', 3]);
    },
    async 'files'() { const sw = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8'), list = eval(/SHELL = (\[.*?\])/s.exec(sw)[1]); const page = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8'), linked = [...page.matchAll(/(?:href|src)="([^":]+)"/g)].map((m) => m[1]); is('every file the page links to exists', linked.filter((f) => !fs.existsSync(path.join(SITE, f))), []); is('every offline file exists', list.filter((f) => !fs.existsSync(path.join(SITE, f))), []); },
  };
  const only = process.argv[2];
  await Promise.all(Object.entries(parts).filter(([n]) => !only || n.includes(only)).map(([n, f]) => f().catch((e) => { failed++; console.log('FAIL ' + n + ': ' + String(e.stack).slice(0, 700)); })));
  is('no errors in the page', errors, []); is('no other site contacted, apart from Google when asked', outside.filter((u) => !/^https:\/\/((accounts\.google|www\.googleapis)\.com|api\.polar\.sh)\//.test(u)), []);
  console.log(passed + ' passed, ' + failed + ' failed'); await b.close(); server.close(); process.exit(failed ? 1 : 0);
})();
