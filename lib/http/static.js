'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..', 'public');
const PREFIJOS = ['/assets/', '/css/', '/js/'];

const TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.json': 'application/json; charset=utf-8'
};

function resolve(urlPath) {
  let rel = decodeURIComponent(urlPath.split('?')[0]);
  if (rel.startsWith('/assets/')) rel = rel.slice('/assets'.length);
  const full = path.join(ROOT, path.normalize(rel));
  if (!full.startsWith(ROOT)) return null;
  return full;
}

function serve(req, res, urlPath) {
  if (!PREFIJOS.some(p => urlPath.startsWith(p))) return false;
  const full = resolve(urlPath);
  if (!full) return false;
  let stat;
  try {
    stat = fs.statSync(full);
  } catch (e) {
    return false;
  }
  if (!stat.isFile()) return false;
  const ext = path.extname(full).toLowerCase();
  const etag = '"' + stat.size + '-' + stat.mtimeMs.toString(36) + '"';
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { etag });
    res.end();
    return true;
  }
  const cache = /\.(js|css)$/i.test(full) ? 'no-cache, must-revalidate' : 'public, max-age=86400';
  res.writeHead(200, {
    'content-type': TYPES[ext] || 'application/octet-stream',
    'content-length': stat.size,
    'cache-control': cache,
    etag,
    'x-content-type-options': 'nosniff'
  });
  if (req.method === 'HEAD') {
    res.end();
    return true;
  }
  fs.createReadStream(full).pipe(res);
  return true;
}

module.exports = { serve };