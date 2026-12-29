// Buying a background. There is no server and no account: Polar (polar.sh) takes the payment and emails a code, the code is typed in here,
// and Polar is asked if it is real. Until config.js has an organisation in it nothing is for sale, so everything is simply open.
const Pay = (() => {
  const P = (window.GOLEOR || {}).polar || {}, on = !!(P.org && P.items), PRICE = {}; Shop.packs.forEach(([, price, looks]) => looks.forEach((l) => { PRICE[l] = price; }));
  const own = () => Store.prefs.own || (Store.prefs.own = []);
  // Somebody who already has a picture on a plan, was given it, or bought it, keeps it.
  function has(look) {
    if (!on || !PRICE[look] || own().includes(look) || (Store.prefs.gifts || []).includes(look)) return true;
    const worn = (n) => !!n && (n.look === look || (n.kids || []).some(worn)); return Store.live().some((p) => worn(p.root));
  }
  // ---------- saving a board: the first week is free, then $4.99 once keeps one board, or $25 opens every board for a year ----------
  // Dormant until config.js has a `board` item. `from` is the day it opened: anybody who already had a board by then keeps everything free.
  const S = Store.prefs, WEEK = 7, DAY = 864e5, selling = !!(on && P.items.board), opened = Date.parse(P.from || '') || 0;
  const FREE = ['hills', 'izakaya', 'santorini', 'savanna', 'aurora', 'cafe', 'andes', 'sahara', 'wave', 'riot'];
  const boards = () => Store.live().filter((p) => p.at > 0), since = (p) => (p.made > 1000 ? p.made : p.at);
  function wide() {
    if (!selling || S.early || S.year > Date.now()) return true; const b = boards(); if (b.some((p) => since(p) < opened)) { S.early = 1; Store.persist(); return true; }
    if (b.length && !S.trial) { S.trial = Math.min(...b.map(since)); Store.persist(); } return false;
  }
  const ends = () => (S.trial || Date.now()) + WEEK * DAY, slots = () => (S.codes || []).length;
  // 'full': paid or free for good. 'trial': the free week. 'over': the board can be looked at, shared, backed up and deleted, but not changed.
  const state = (id) => { if (wide()) return 'full'; const i = boards().findIndex((p) => p.id === id); return i >= 0 && i < slots() ? 'full' : Date.now() < ends() ? 'trial' : 'over'; };
  const room = () => wide() || boards().length < Math.max(1, slots());
  const scene = (look, id) => state(id) === 'full' || PRICE[look] !== undefined || FREE.includes(look) || Store.live().some((p) => { const w = (n) => !!n && (n.look === look || (n.kids || []).some(w)); return w(p.root); });
  async function redeem(code) {
    const r = await fetch('https://api.polar.sh/v1/customer-portal/license-keys/validate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: code, organization_id: P.org }) });
    if (r.status === 404 || r.status === 422) return []; if (!r.ok) throw new Error('busy');
    const k = await r.json(), got = k.status === 'granted' ? Object.keys(P.items).filter((l) => PRICE[l] && P.items[l].benefit === k.benefit_id) : []; Store.prefs.own = [...new Set([...own(), ...got])];
    if (k.status === 'granted' && P.items.board && k.benefit_id === P.items.board.benefit) { S.codes = [...new Set([...(S.codes || []), code])]; got.push('board'); }
    const until = Date.parse(k.expires_at || '') || Date.now() + 365 * DAY; if (k.status === 'granted' && P.items.year && k.benefit_id === P.items.year.benefit && until > Date.now()) { S.year = Math.max(S.year || 0, until); got.push('year'); }
    Store.persist(); return got;
  }
  // The wording a buyer saw goes along with the checkout, so Polar's sales list shows which one works. Nothing is kept about anybody who does not buy.
  const pay = (what, words) => { const l = selling && P.items[what] && P.items[what].link; return l && /^https:\/\//.test(l) ? l + (l.includes('?') ? '&' : '?') + 'utm_source=app&utm_content=' + words : ''; };
  return { more: 31 - FREE.length, selling, state, room, scene, ends, pay, on, price: (l) => '$' + PRICE[l], has, redeem, link: (l) => (on && P.items[l] && /^https:\/\//.test(P.items[l].link) ? P.items[l].link : '') };
})();
