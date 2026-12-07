'use strict';
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..', '..', 'public');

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
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const full = path.join(ROOT, path.normalize(clean));
  if (!full.startsWith(ROOT)) return null;
  return full;
}

function serve(req, res, urlPath) {
  if (!urlPath.startsWith('/assets/')) return false;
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
  const type = TYPES[ext] || 'application/octet-stream';
  const etag = '"' + stat.size + '-' + stat.mtimeMs.toString(36) + '"';
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, { etag });
    res.end();
    return true;
  }
  res.writeHead(200, {
    'content-type': type,
    'content-length': stat.size,
    'cache-control': 'public, max-age=86400',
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