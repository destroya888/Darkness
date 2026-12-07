'use strict';
const http = require('node:http');
const store = require('./lib/store');
const token = require('./lib/token');
const discord = require('./lib/discord');
const { analyze, MAX_KB } = require('./lib/lua/analyzer');
const { build } = require('./lib/lua/minify');
const { beautify } = require('./lib/lua/beautify');
const { menu } = require('./lib/lua/menu');
const staticFiles = require('./lib/http/static');
const { isBrowser } = require('./lib/http/agent');
const homeView = require('./lib/views/home');
const scriptsView = require('./lib/views/scripts');
const toolsView = require('./lib/views/tools');
const discordView = require('./lib/views/discord');
const steal = require('./lib/views/steal');
const { esc } = require('./lib/views/layout');

const PORT = Number(process.env.PORT || 3000);
const HOST = process.env.HOST || '0.0.0.0';
const MAX_BODY = 1024 * 1024;
const SITE = (process.env.SITE_URL || '').replace(/\/+$/, '');

const buckets = new Map();

function limit(key, max, ms) {
  const now = Date.now();
  const b = buckets.get(key);
  if (!b || now > b.reset) {
    buckets.set(key, { n: 1, reset: now + ms });
    return true;
  }
  b.n++;
  return b.n <= max;
}

function ip(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (fwd) return String(fwd).split(',')[0].trim();
  return req.socket.remoteAddress || '0.0.0.0';
}

function base(req) {
  if (SITE) return SITE;
  const host = req.headers.host || 'localhost:' + PORT;
  if (/localhost|127\.0\.0\.1/.test(host)) return 'http://' + host;
  return 'https://' + host;
}

function loaderFor(url) {
  return 'loadstring(game:HttpGet("' + url + '"))()';
}

function send(res, status, body, type, extra) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body), 'utf8');
  res.writeHead(status, Object.assign({
    'content-type': type || 'text/html; charset=utf-8',
    'content-length': buf.length,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'cache-control': 'no-store'
  }, extra || {}));
  if (res.req.method === 'HEAD') return res.end();
  res.end(buf);
}

function redirect(res, to) {
  res.writeHead(303, { location: to, 'cache-control': 'no-store' });
  res.end();
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY) { reject(new Error('Cuerpo demasiado grande.')); req.destroy(); return; }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function form(req) {
  const raw = await readBody(req);
  const params = new URLSearchParams(raw);
  const data = {};
  for (const [k, v] of params) data[k] = v;
  return data;
}

function cleanName(name) {
  const raw = String(name || 'script.lua').split(/[\\/]/).pop().trim();
  const safe = raw.replace(/[^\w.\- ]+/g, '_').slice(0, 64) || 'script.lua';
  return /\.lua$/i.test(safe) ? safe : safe + '.lua';
}