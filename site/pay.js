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
  async function redeem(code) {
    const r = await fetch('https://api.polar.sh/v1/customer-portal/license-keys/validate', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ key: code, organization_id: P.org }) });
    if (r.status === 404 || r.status === 422) return []; if (!r.ok) throw new Error('busy');
    const k = await r.json(), got = k.status === 'granted' ? Object.keys(P.items).filter((l) => PRICE[l] && P.items[l].benefit === k.benefit_id) : []; Store.prefs.own = [...new Set([...own(), ...got])]; Store.persist(); return got;
  }
  return { on, price: (l) => '$' + PRICE[l], has, redeem, link: (l) => (on && P.items[l] && /^https:\/\//.test(P.items[l].link) ? P.items[l].link : '') };
})();
