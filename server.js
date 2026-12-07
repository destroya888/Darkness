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
async function vistaScripts(req, res, extra) {
  const data = extra && extra.form ? extra.form : {};
  const code = String(data.codigo || '');
  const name = String(data.nombre || '');
  let report = null;
  let error = extra && extra.error ? extra.error : '';

  if (code.trim()) {
    report = analyze(code);
    if (!report.ok) {
      error = report.error;
      report = null;
    }
  }

  send(res, extra && extra.status ? extra.status : 200, scriptsView.page({
    code,
    name,
    report,
    error,
    publicado: extra && extra.publicado ? extra.publicado : null
  }));
}

async function analizar(req, res) {
  if (!limit('a:' + ip(req), 40, 60000)) return vistaScripts(req, res, { status: 429, error: 'Demasiados analisis. Espera un minuto.' });
  const data = await form(req);
  return vistaScripts(req, res, { form: data });
}

async function publicar(req, res) {
  if (!limit('p:' + ip(req), 15, 600000)) return vistaScripts(req, res, { status: 429, error: 'Limite de publicaciones alcanzado.' });
  const data = await form(req);
  const code = String(data.codigo || '');
  const name = cleanName(data.nombre);

  if (!code.trim()) return vistaScripts(req, res, { status: 400, form: data, error: 'El script esta vacio.' });
  if (Buffer.byteLength(code) > MAX_KB * 1024) return vistaScripts(req, res, { status: 400, form: data, error: 'Supera los ' + MAX_KB + ' KB.' });

  const report = analyze(code);
  if (report.ok && report.broken) {
    return vistaScripts(req, res, { status: 422, form: data, error: 'La estructura Lua esta rota: revisa los bloques marcados antes de publicar.' });
  }

  const id = store.newId();
  const days = Number(data.dias || 0);
  const expires = days > 0 ? Date.now() + days * 86400000 : 0;
  const maxUses = Math.max(0, Math.min(100000, Number(data.usos || 0)));
  const final = build({ code, name, id });

  store.save({
    id,
    name,
    code: final,
    lines: code.split('\n').length,
    size: Buffer.byteLength(final),
    created: Date.now(),
    expires,
    maxUses,
    uses: 0,
    bots: 0,
    humans: 0
  });

  const sig = token.sign(id, expires);
  const url = base(req) + '/s/' + id + '?t=' + sig + '&e=' + expires;
  return redirect(res, '/s/' + id + '?t=' + sig + '&e=' + expires + '&autor=1');
}

function handleScript(req, res, url) {
  const id = url.pathname.split('/').filter(Boolean)[1] || '';
  const doc = store.get(id);
  const common = { discord: discord.FALLBACK, name: doc ? doc.name : id };

  if (!doc) return send(res, 404, steal.page({ ...common, mode: 'missing' }));
  if (doc.expires && Date.now() > doc.expires) return send(res, 410, steal.page({ ...common, mode: 'expired' }));
  if (doc.maxUses && doc.uses >= doc.maxUses) return send(res, 429, steal.page({ ...common, mode: 'expired' }));

  const exp = doc.expires || 0;
  const sig = url.searchParams.get('t') || '';
  if (!token.verify(doc.id, exp, sig)) return send(res, 403, steal.page({ ...common, mode: 'invalid' }));

  const autor = url.searchParams.get('autor') === '1';
  if (!autor && isBrowser(req)) {
    doc.humans++;
    store.update(doc.id, { humans: doc.humans });
    const link = base(req) + '/s/' + doc.id + '?t=' + sig + '&e=' + exp;
    return send(res, 200, steal.page({
      mode: 'locked',
      name: doc.name,
      lines: doc.lines,
      size: doc.size,
      code: doc.code,
      loader: loaderFor(link),
      link,
      discord: discord.FALLBACK
    }), 'text/html; charset=utf-8', { vary: 'User-Agent', 'x-darknes': 'humano' });
  }

  doc.uses++;
  doc.bots++;
  store.update(doc.id, { uses: doc.uses, bots: doc.bots });
  return send(res, 200, doc.code, 'text/plain; charset=utf-8', { vary: 'User-Agent', 'x-darknes': 'ejecutor' });
}
async function herramienta(req, res, id) {
  if (!limit('h:' + ip(req), 30, 60000)) return toolsViewPage(res, { activa: id, error: 'Demasiadas peticiones.' });
  const data = await form(req);
  const code = String(data.codigo || '');

  if (id === 'menu') {
    return toolsViewPage(res, { activa: id, out: menu(data.titulo || 'Darknes Hub') });
  }

  if (!code.trim()) return toolsViewPage(res, { activa: id, error: 'Pega un codigo primero.' });
  if (Buffer.byteLength(code) > MAX_KB * 1024) return toolsViewPage(res, { activa: id, error: 'Supera los ' + MAX_KB + ' KB.' });

  if (id === 'ofuscar') {
    const fake = 'preview';
    return toolsViewPage(res, { activa: id, code, out: build({ code, name: 'ofuscado.lua', id: fake }) });
  }

  if (id === 'desofuscar') {
    return toolsViewPage(res, { activa: id, code, out: beautify(code) });
  }

  if (id === 'marca') {
    const marca = '--[[ ' + (data.autor || 'Darknes Hub') + ' | discord.gg/ykHwgmQnD ]]\n';
    return toolsViewPage(res, { activa: id, code, out: marca + code });
  }

  return toolsViewPage(res, { activa: id, error: 'Herramienta desconocida.' });
}

function toolsViewPage(res, opts) {
  send(res, 200, toolsView.page(opts));
}

async function handleDiscord(req, res) {
  const link = await discord.invite();
  const info = discord.status();
  return send(res, 200, discordView.page({ invite: link, estado: info.estado, tag: info.tag }));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', 'http://' + (req.headers.host || 'localhost'));
  const path = url.pathname;

  try {
    if (path === '/healthz') return send(res, 200, 'ok', 'text/plain; charset=utf-8');

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (staticFiles.serve(req, res, path)) return;
      if (path === '/') return send(res, 200, homeView.page());
      if (path === '/scripts') return vistaScripts(req, res, {});
      if (path === '/herramientas') return toolsViewPage(res, {});
      if (path === '/discord') return await handleDiscord(req, res);
      if (path === '/s' || path.startsWith('/s/')) return handleScript(req, res, url);
      return send(res, 404, '<h1>404</h1><p><a href="/">Volver</a></p>');
    }

    if (req.method === 'POST') {
      if (path === '/scripts/analizar') return await analizar(req, res);
      if (path === '/scripts/publicar') return await publicar(req, res);
      if (path.startsWith('/herramientas/')) return await herramienta(req, res, path.split('/').pop());
      return redirect(res, '/');
    }

    return send(res, 405, 'Metodo no permitido', 'text/plain; charset=utf-8');
  } catch (err) {
    return send(res, 500, '<h1>Error</h1><p>' + esc(err.message) + '</p>', 'text/html; charset=utf-8');
  }
});

store.ensure();
store.prune();
discord.boot();
server.listen(PORT, HOST, () => console.log('Darknes Hub en ' + HOST + ':' + PORT));

process.on('SIGTERM', () => server.close(() => process.exit(0)));