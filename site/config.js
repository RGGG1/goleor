// Settings. Leave googleClientId empty and the site runs without Google sign-in.
// How to get one: see "Turn on Google sign-in" in README.md. It is public by design, not a secret.
// polar: how backgrounds are sold. Leave org empty and everything in the store stays free. See "Turn on payments" in README.md.
//   { org: 'organisation id', items: { holland: { link: 'https://buy.polar.sh/...', benefit: 'id of its licence key benefit' }, ... } }
window.GOLEOR = { googleClientId: '', polar: { org: '', items: {} } };
