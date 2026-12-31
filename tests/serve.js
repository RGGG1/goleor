// A plain file server for trying the site on this computer: npm start, then open http://localhost:8080
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', 'site'), TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
const serve = (port) => new Promise((ok) => {
  const s = http.createServer((q, r) => {
    r.setHeader('Access-Control-Allow-Origin', '*'); // as GitHub Pages does
    if (s.sendTo) { r.writeHead(301, { Location: s.sendTo + q.url.replace(/^\/goleor\//, '') }); r.end(); return; }
    const f = path.join(ROOT, path.normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/goleor\//, '/')).replace(/\/$/, '/index.html'));
    fs.readFile(f, (e, d) => { if (e || !f.startsWith(ROOT)) { r.writeHead(404); r.end('Not found'); return; } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f).slice(1)] || 'text/plain' }); r.end(d); });
  }).listen(port, () => ok(s));
});
module.exports = serve;
if (require.main === module) serve(Number(process.argv[2]) || 8080).then((s) => console.log('http://localhost:' + s.address().port));
