// Pixa Taverna Sociale — template v2 relay server (clone of jibarito lineage, canonical funnel lines).
// Static pages from public/ + /healthz + /open pixel + POST /contact -> Brevo HTTP API.
// Env: BREVO_API_KEY (lane relay), PORT (Railway), SITE_ORIGIN (canonical, no trailing slash).
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URLSearchParams } = require('url');

const PORT = process.env.PORT || 3000;
const SITE_ORIGIN = process.env.SITE_ORIGIN || 'https://pixa-taverna-sociale-demo.up.railway.app';
const BREVO_KEY = (process.env.BREVO_API_KEY || '').trim();
const TO = 'jarvis+websites@onsmalltalk.com'; // lane mailbox — funnel leads, per lane ruling
const SITE = 'Pixa Taverna Sociale';
const PUB = path.join(__dirname, 'public');
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8',
  '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.gif': 'image/gif'
};

function serve(res, rel, type, extra) {
  fs.readFile(path.join(PUB, rel), (e, buf) => {
    if (e) { res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' }); return res.end(fs.readFileSync(path.join(PUB, '404.html'))); }
    const h = { 'Content-Type': type || TYPES[path.extname(rel)] || 'application/octet-stream', 'X-Robots-Tag': 'noindex, nofollow', 'Cache-Control': 'public, max-age=300', 'Content-Length': buf.length };
    if (extra) Object.assign(h, extra);
    res.writeHead(200, h); res.end(buf);
  });
}

function readBody(req, cb) {
  let b = ''; req.on('data', c => { b += c; if (b.length > 1e5) req.destroy(); });
  req.on('end', () => cb(b));
}

const server = http.createServer((req, res) => {
  res.setHeader('x-robots-tag', 'noindex, nofollow');
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  const q = new URLSearchParams(u.search);
  if (req.method === 'GET' || req.method === 'HEAD') {
    if (p === '/healthz') { res.writeHead(200, { 'Content-Type': 'application/json' }); return res.end('{"ok":true}'); }
    if (p === '/open') {
      // canonical token parse — funnel_aggregate needs {"t":...} JSON
      const token = (q.get('t') || 'none').slice(0, 64);
      const ua = (req.headers['user-agent'] || '').slice(0, 60);
      console.log('OPEN ' + SITE + ' ' + JSON.stringify({ t: token, ua, ts: new Date().toISOString() }));
      fs.readFile(path.join(PUB, 'pixel.gif'), (e, gif) => {
        if (e) { res.writeHead(404); return res.end(); }
        res.writeHead(200, { 'Content-Type': 'image/gif', 'Content-Length': gif.length, 'Cache-Control': 'no-store' });
        res.end(gif);
      });
      return;
    }
    if (u.searchParams.has('utm_content')) {
      const utm = (u.searchParams.get('utm_content') || '').slice(0, 80);
      const ua = (req.headers['user-agent'] || '').slice(0, 60);
      console.log('CLICK ' + SITE + ' ' + JSON.stringify({ c: utm, path: p, ua, ts: new Date().toISOString() }));
    }
    if (p === '/') return serve(res, 'index.html');
    if (p === '/favicon.ico') return serve(res, 'favicon.svg');
    if (p === '/og.png') return serve(res, 'og.png');
    if (p === '/robots.txt') return serve(res, 'robots.txt');
    if (p === '/sitemap.xml') return serve(res, 'sitemap.xml');
    if (p === '/thanks') return serve(res, 'thanks.html');
    const rel = p.replace(/^\/+/, '') || 'index.html';
    const file = /\.[a-z0-9]+$/i.test(rel) ? rel : rel + '.html';
    return serve(res, file);
  }
  if (req.method === 'POST' && p === '/contact') {
    return readBody(req, body => {
      const f = new URLSearchParams(body);
      const name = (f.get('name') || '').trim().slice(0, 120);
      const email = (f.get('email') || '').trim().slice(0, 160);
      const phone = (f.get('phone') || '').trim().slice(0, 60);
      const message = (f.get('message') || '').trim().slice(0, 2000);
      if (!name || !email || !message) {
        res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Missing name, email or message.');
      }
      console.log('CONTACT ' + SITE + ' ' + JSON.stringify({ name, email, phone, message, t: new Date().toISOString() }));
      if (!BREVO_KEY) {
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Mail relay not configured. Please email info@oneofakindhospitality.com directly.');
      }
      const payload = JSON.stringify({
        sender: { email: 'jarvis@onsmalltalk.com', name: SITE + ' website' },
        to: [{ email: TO }],
        replyTo: { email, name },
        subject: 'New message from the ' + SITE + ' site',
        htmlContent: '<p><b>Name:</b> ' + name + '</p><p><b>Email:</b> ' + email + '</p><p><b>Phone:</b> ' + (phone || '—') + '</p><p><b>Message:</b><br>' + message.replace(/\n/g, '<br>') + '</p>'
      });
      fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': BREVO_KEY, 'accept': 'application/json', 'content-type': 'application/json' },
        body: payload
      }).then(r => r.text().then(t => {
        if (!r.ok) {
          console.log('MAILERR brevo ' + r.status + ' ' + t.slice(0, 300));
          res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
          return res.end('Sorry — the form could not be delivered right now. Please email info@oneofakindhospitality.com or call the shop.');
        }
        res.writeHead(303, { Location: '/thanks' }); res.end();
      })).catch(e => {
        console.log('MAILERR ' + e.message);
        res.writeHead(502, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Sorry — the form could not be delivered right now. Please email info@oneofakindhospitality.com or call the shop.');
      });
    });
  }
  res.writeHead(405, { 'Content-Type': 'text/plain' }); res.end('Method Not Allowed');
});
server.listen(PORT, () => console.log(SITE + ' listening on ' + PORT));