// Boards are kept per address, and http counts as another address, so always use the secure one.
if (location.protocol === 'http:' && /(^|\.)goleor\.si$/.test(location.hostname)) location.replace(location.href.replace('http:', 'https:'));
// Settings. Leave googleClientId empty and the site runs without Google sign-in.
// How to get one: see "Turn on Google sign-in" in README.md. It is public by design, not a secret.
// polar: how backgrounds are sold. Leave org empty and everything in the store stays free. See "Turn on payments" in README.md.
//   { org: 'organisation id', items: { holland: { link: 'https://buy.polar.sh/...', benefit: 'id of its licence key benefit' }, ... } }
//   items can also hold `board` ($4.99, saves one board) and `year` ($25, every board for a year). With `board` set, new people get a free week and are
//   then asked to pay. Set from: '2027-01-15' to the day you switch it on: anybody with a board from before then keeps everything free.
window.GOLEOR = { googleClientId: '', polar: { org: '', items: {} } };
