// Gift and thank-you links have pages of their own so that they show their own card when shared. This sends the visitor on to the app.
// /gift/holland/?from=K7M2P opens /?gift=holland&from=K7M2P, and /thanks/?thanks=CODE opens /?thanks=CODE.
{ const m = /^(.*\/)(?:gift\/([a-z]+)|thanks)\/(?:index\.html)?$/.exec(location.pathname); if (m) location.replace(m[1] + '?' + [m[2] && 'gift=' + m[2], location.search.slice(1)].filter(Boolean).join('&')); }
