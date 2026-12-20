/**
 * Local Zero-Dependency Dev Server for AKHILESH // DEV
 * Reads CARTESIA_API_KEY strictly from .env.local (gitignored) and serves:
 *  - Static portfolio files (index.html, css/, js/, assets/)
 *  - POST /api/tts (Cartesia "Daniel" voice proxy via api/tts.js)
 *
 * Run: node server.js (or double-click START_PORTFOLIO.bat on Windows)
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const ttsHandler = require('./api/tts');
const contactHandler = require('./api/contact');

const ROOT = __dirname;
const PORT = Number(process.env.PORT) || 3000;

// Load .env.local safely without external dependencies
const envPath = path.join(ROOT, '.env.local');
if (fs.existsSync(envPath)) {
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (key && !process.env[key]) process.env[key] = val;
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function makeExpressLikeRes(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.json = (obj) => {
    if (!res.getHeader('Content-Type')) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
    }
    res.end(JSON.stringify(obj));
    return res;
  };
  res.send = (data) => {
    res.end(data);
    return res;
  };
  return res;
}

const server = http.createServer((req, res) => {
  const urlPath = (req.url || '/').split('?')[0];

  // Secure server-side Cartesia TTS proxy
  if (urlPath === '/api/tts') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 32 * 1024) req.destroy();
    });
    req.on('end', () => {
      req.body = raw;
      ttsHandler(req, makeExpressLikeRes(res));
    });
    return;
  }

  // Secure server-side n8n Contact Webhook proxy
  if (urlPath === '/api/contact') {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 64 * 1024) req.destroy();
    });
    req.on('end', () => {
      req.body = raw;
      contactHandler(req, makeExpressLikeRes(res));
    });
    return;
  }

  // Serve static files safely inside ROOT
  const rel = urlPath === '/' ? 'index.html' : decodeURIComponent(urlPath).replace(/^\/+/, '');
  const fullPath = path.resolve(ROOT, rel);
  if (!fullPath.startsWith(ROOT)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(fullPath, (err, content) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      res.end(err.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }
    const ext = path.extname(fullPath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(content);
  });
});

server.listen(PORT, () => {
  const hasKey = Boolean(process.env.CARTESIA_API_KEY);
  const hasN8n = Boolean(process.env.N8N_WEBHOOK_URL);
  console.log(`\n  AKHILESH // DEV running at http://localhost:${PORT}`);
  console.log(`  Cartesia Daniel TTS (/api/tts): ${hasKey ? 'READY (key loaded from .env.local)' : 'NOT SET (falling back to browser voice)'}`);
  console.log(`  n8n Contact Webhook (/api/contact): ${hasN8n ? 'READY (URL loaded from .env.local)' : 'NOT SET (add N8N_WEBHOOK_URL to .env.local)'}\n`);
});
