// Inviting a friend, with no server and nothing kept about anybody. A share link carries a code this device made up: /gift/holland/?from=K7M2P.
// The friend gets the picture. Their "say thanks" link carries that code back with four characters of their own: /thanks/?thanks=K7M2P4XQR.
// When it reaches the device that made the first code, that opens a background there too. The same thank-you only counts once.
const Invite = (() => {
  const SET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', P = Store.prefs, tidy = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const make = (n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (x) => SET[x % SET.length]).join(''), good = (s, n) => s.length === n && [...s].every((c) => SET.includes(c));
  const POOL = [...Shop.packs[0][2], ...Shop.packs[1][2]]; // the $1.99 pictures first, then the $4.99 ones
  const got = () => (Array.isArray(P.got) ? P.got : []);
  function mine() { if (!P.inv) Store.persist(); if (!P.inv) { P.inv = make(5); Store.persist(); } return P.inv; }
  // A new person arrived from a friend's link.
  function from(code, look) { code = tidy(code); if (!good(code, 5) || code === P.inv || P.from) return; P.from = { c: code, l: look, n: make(4) }; }
  const owe = () => (P.from && !P.from.sent ? P.from : null), thanks = () => P.from.c + P.from.n;
  // Takes a code, or the whole link it came in. Gives back 'bad', 'other' (made for another device), 'again', 'all' or the picture it opens.
  function claim(text) {
    const m = /thanks=([^&\s]+)/i.exec(text || ''), code = tidy(m ? m[1] : text); if (!good(code, 9)) return 'bad'; if (code.slice(0, 5) !== P.inv) return 'other';
    const n = code.slice(5); if (got().some((x) => x.n === n)) return 'again';
    const have = [...(P.own || []), ...(P.gifts || [])], look = POOL.find((l) => !have.includes(l)); P.got = [...got(), { n, l: look || '' }]; if (look) P.gifts = [look, ...(P.gifts || [])]; Store.persist(); return look || 'all';
  }
  return { mine, from, owe, thanks, claim, got, tidy, show: (c) => c.slice(0, 5) + ' ' + c.slice(5) };
})();
