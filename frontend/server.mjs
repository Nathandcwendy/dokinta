/**
 * Zero-dependency production static & SPA fallback server for Dokinta on Railway (ADR-020).
 * Serves Vite's compiled `dist/` bundle, sets MIME and cache headers, prevents path traversal,
 * and falls back to `index.html` for React Router client-side routes.
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, 'dist');
const indexFile = path.join(distDir, 'index.html');

const PORT = Number(process.env.PORT || 4173);
const HOST = '0.0.0.0';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

function sendFile(res, filePath, isHashedAsset) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const cacheControl = isHashedAsset
    ? 'public, max-age=31536000, immutable'
    : ext === '.html'
      ? 'no-cache'
      : 'public, max-age=3600';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Cache-Control': cacheControl,
    'X-Content-Type-Options': 'nosniff',
  });
  fs.createReadStream(filePath).pipe(res);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Method Not Allowed');
    return;
  }

  const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  let decodedPath;
  try {
    decodedPath = decodeURIComponent(reqUrl.pathname);
  } catch {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const candidate = path.resolve(distDir, `.${decodedPath}`);
  const isInsideDist = candidate === distDir || candidate.startsWith(`${distDir}${path.sep}`);

  if (isInsideDist && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const isHashedAsset = decodedPath.startsWith('/assets/');
    sendFile(res, candidate, isHashedAsset);
    return;
  }

  // Fallback to index.html for React Router client-side routes (e.g. /doctors/20731, /doctor/dashboard).
  if (fs.existsSync(indexFile)) {
    sendFile(res, indexFile, false);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('Build output not found. Run `npm run build` first.');
});

server.listen(PORT, HOST, () => {
  console.info(`Dokinta frontend server listening on http://${HOST}:${PORT}`);
});
