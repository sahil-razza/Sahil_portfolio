/**
 * Production-ready zero-dependency Node.js server for Sahil Razza's Portfolio.
 * - Serves static files with proper MIME types and cache headers
 * - Handles POST /api/contact with validation and NDJSON persistence
 * - Serves 404.html for unknown routes
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5173);
const SUBMISSIONS_FILE = path.join(ROOT, 'data', 'contact-submissions.ndjson');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
};

const SECURE_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
};

function sendJson(res, status, data) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...SECURE_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  });
  res.end(body);
}

function handleContact(req, res) {
  let body = '';
  let size = 0;
  req.on('data', (chunk) => {
    size += chunk.length;
    if (size > 16384) {
      req.destroy();
      return;
    }
    body += chunk;
  });
  req.on('end', () => {
    try {
      const data = JSON.parse(body || '{}');
      const name = String(data.name || '').trim().slice(0, 120);
      const email = String(data.email || '').trim().slice(0, 160);
      const subject = String(data.subject || '').trim().slice(0, 200);
      const message = String(data.message || '').trim().slice(0, 4000);

      if (!name || !email || !subject || !message) {
        sendJson(res, 400, { error: 'All fields (name, email, subject, message) are required.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        sendJson(res, 400, { error: 'Please provide a valid email address.' });
        return;
      }

      const record = {
        receivedAt: new Date().toISOString(),
        name,
        email,
        subject,
        message,
      };
      fs.mkdirSync(path.dirname(SUBMISSIONS_FILE), { recursive: true });
      fs.appendFileSync(SUBMISSIONS_FILE, JSON.stringify(record) + '\n', 'utf8');
      sendJson(res, 200, { ok: true, message: 'Inquiry recorded successfully.' });
    } catch {
      sendJson(res, 400, { error: 'Invalid JSON request payload.' });
    }
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/contact') {
    if (req.method === 'POST') {
      handleContact(req, res);
      return;
    }
    sendJson(res, 405, { error: 'Method not allowed' });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405);
    res.end();
    return;
  }

  let reqPath;
  try {
    reqPath = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  } catch {
    res.writeHead(400, SECURE_HEADERS);
    res.end('Bad Request');
    return;
  }

  const normalized = path.normalize(reqPath).replace(/^(\.\.[/\\])+/, '');
  const resolved = path.resolve(ROOT, '.' + path.sep + normalized);
  const rel = path.relative(ROOT, resolved);
  const parts = rel.split(path.sep);
  if (
    rel.startsWith('..')
    || path.isAbsolute(rel)
    || parts[0] === 'data'
    || parts.some((seg) => seg.startsWith('.') || seg === 'node_modules')
  ) {
    res.writeHead(403, SECURE_HEADERS);
    res.end('Forbidden');
    return;
  }

  fs.stat(resolved, (err, st) => {
    if (err || !st.isFile()) {
      const notFound = path.join(ROOT, '404.html');
      fs.readFile(notFound, (nfErr, buf) => {
        res.writeHead(404, { ...SECURE_HEADERS, 'Content-Type': 'text/html; charset=utf-8' });
        res.end(nfErr ? '404 Not Found' : buf);
      });
      return;
    }

    const ext = path.extname(resolved).toLowerCase();
    const mime = MIME[ext] || 'application/octet-stream';
    res.writeHead(200, {
      ...SECURE_HEADERS,
      'Content-Type': mime,
      'Content-Length': st.size,
      'Cache-Control': ext === '.woff2' ? 'public, max-age=31536000' : 'no-cache',
    });
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved).pipe(res);
  });
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Sahil Razza portfolio server listening at http://127.0.0.1:${PORT}`);
});
