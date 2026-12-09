'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const analyzer = require('./lib/lua/analyzer');
const minify = require('./lib/lua/minify');
const beautifyMod = require('./lib/lua/beautify');
const menuMod = require('./lib/lua/menu');
const store = require('./lib/store');
const agent = require('./lib/http/agent');
const staticMod = require('./lib/http/static');
const bot = require('./lib/bot');
const log = require('./lib/log');

const homeMod = require('./lib/views/home');
const scriptsMod = require('./lib/views/scripts');
const toolsMod = require('./lib/views/tools');
const discordMod = require('./lib/views/discord');
const stealMod = require('./lib/views/steal');
const panelMod = require('./lib/views/panel');

const PORT = Number(process.env.PORT || 3000);
const SITE = String(process.env.SITE_URL || 'http://localhost:' + PORT).replace(/\/+$/, '');
const INVITE = process.env.DISCORD_INVITE || 'https://discord.gg/ykHwgmQnD';
const GUILD = process.env.SID || '1571016148332453890';
const CLAVE = process.env.PANEL_CLAVE || 'miname123';

const MAX_SCRIPT = 200 * 1024;
const MAX_BODY = 1024 * 1024;

const DIR_SCRIPTS = path.join(__dirname, 'data', 'scripts');

const pick = (m) =>
  typeof m === 'function' ? m : (m && (m.render || m.page || m.default)) || (() => '');
const render = (m, args) => pick(m)(args);

const staticFn =
  typeof staticMod === 'function' ? staticMod : staticMod && (staticMod.serve || staticMod.handler);

function serveStatic(req, res, ruta) {
  if (!staticFn) return false;
  try {
    return staticFn(req, res, ruta) === true;
  } catch (e) {
    log.warn('static: ' + e.message);
    return false;
  }
}

const beautify =
  typeof beautifyMod === 'function'
    ? beautifyMod
    : (beautifyMod && (beautifyMod.beautify || beautifyMod.build)) || ((x) => x);

const menu = typeof menuMod === 'function' ? menuMod : (menuMod && menuMod.menu) || (() => '');

const DATA = path.join(__dirname, 'data');
if (!fs.existsSync(DATA)) fs.mkdirSync(DATA, { recursive: true });

function secreto() {
  if (process.env.SIGNING_SECRET) return process.env.SIGNING_SECRET;
  const f = path.join(DATA, '.secret');
  if (fs.existsSync(f)) return fs.readFileSync(f, 'utf8').trim();
  const s = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(f, s);
  return s;
}
const SECRET = secreto();

const hmac = (t) => crypto.createHmac('sha256', SECRET).update(t).digest('base64url');
const COOKIE = hmac('panel-abierto');

function firmar(id, exp, max) {
  return 'e=' + exp + '&m=' + max + '&s=' + encodeURIComponent(hmac(id + '|' + exp + '|' + max));
}

function validar(id, q) {
  const exp = Number(q.get('e') || 0);
  const max = Number(q.get('m') || 0);
  const s = q.get('s') || '';
  if (!s) return false;
  const cands = [hmac(id + '|' + exp + '|' + max), hmac(id + exp + max)];
  return cands.some((c) => c === s);
}

function listar() {
  try {
    return fs
      .readdirSync(DIR_SCRIPTS)
      .filter((n) => n.endsWith('.json'))
      .map((n) => {
        try {
          return JSON.parse(fs.readFileSync(path.join(DIR_SCRIPTS, n), 'utf8'));
        } catch (e) {
          return null;
        }
      })
      .filter(Boolean)
      .sort((a, b) => (b.created || 0) - (a.created || 0));
  } catch (e) {
    return [];
  }
}

function expira(rec) {
  return Number(rec.expires || rec.exp || 0);
}

function filas() {
  return listar().map((s) => {
    const firma = firmar(s.id, expira(s), s.max || 0);
    return {
      id: s.id,
      name: s.name,
      uses: s.uses || 0,
      max: s.max || 0,
      exp: expira(s),
      created: s.created,
      peso: Buffer.byteLength(s.code || ''),
      url: SITE + '/s/' + s.id + '?' + firma,
      urlRaw: SITE + '/s/' + s.id + '/raw?' + firma + '&d=1'
    };
  });
}

function borrar(id) {
  if (!/^[a-f0-9]{6,32}$/.test(id)) return false;
  try {
    fs.unlinkSync(path.join(DIR_SCRIPTS, id + '.json'));
    return true;
  } catch (e) {
    return false;
  }
}

function cookieDe(req) {
  const c = String(req.headers.cookie || '');
  const m = c.match(/(?:^|;\s*)panel=([^;]+)/);
  return m ? decodeURIComponent(m[1]) : '';
}

function abierto(req) {
  return cookieDe(req) === COOKIE;
}

const fallos = new Map();
function castigar(ip) {
  const ahora = Date.now();
  let f = fallos.get(ip);
  if (!f || ahora - f.desde > 600000) {
    f = { n: 0, desde: ahora };
    fallos.set(ip, f);
  }
  f.n++;
  return f.n;
}
function bloqueado(ip) {
  const f = fallos.get(ip);
  return Boolean(f && f.n >= 12 && Date.now() - f.desde < 600000);
}

function cabeceras(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer-when-downgrade');
}

function sendHtml(res, html, code) {
  cabeceras(res);
  res.writeHead(code || 200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
  res.end(html);
}

function sendJson(res, code, obj) {
  cabeceras(res);
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function sendText(res, code, txt) {
  cabeceras(res);
  res.writeHead(code, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(txt);
}

function ir(res, destino) {
  res.writeHead(303, { Location: destino, 'Cache-Control': 'no-store' });
  res.end();
}

function notFound(res) {
  sendHtml(
    res,
    '<!doctype html><meta charset="utf-8"><title>404</title>' +
      '<body style="background:#05040a;color:#f2eeff;font-family:system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center">' +
      '<div><h1 style="font-size:3rem;margin:0">404</h1><p style="color:#8a84a5">Nada por aqui.</p>' +
      '<a href="/" style="color:#b39cff">Volver al inicio</a></div>',
    404
  );
}

function quiereJson(req) {
  const a = String(req.headers.accept || '');
  return a.includes('application/json') || req.headers['x-requested-with'] === 'fetch';
}

function leer(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const trozos = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('Cuerpo demasiado grande')); req.destroy(); return; }
      trozos.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(trozos).toString('utf8');
      const tipo = String(req.headers['content-type'] || '');
      try {
        if (tipo.includes('application/json')) return resolve(JSON.parse(raw || '{}'));
        const out = {};
        new URLSearchParams(raw).forEach((v, k) => { out[k] = v; });
        resolve(out);
      } catch (e) {
        resolve({});
      }
    });
    req.on('error', reject);
  });
}

function marca(code, autor) {
  const nom = String(autor || 'Darknes Hub').replace(/\]\]/g, '').slice(0, 48);
  return '--[[\n  ' + nom + '\n  Discord: ' + INVITE + '\n  Protegido con Darknes Hub\n]]\n\n' + code;
}

async function handleScript(req, res, p, q) {
  const partes = p.slice(3).split('/').filter(Boolean);
  const id = partes[0] || '';

  if (!/^[a-f0-9]{6,32}$/.test(id)) return notFound(res);

  const rec = store.get(id);
  if (!rec) return notFound(res);

  if (!validar(id, q)) return sendText(res, 403, '-- Enlace invalido o firma alterada');

  const exp = expira(rec);
  if (exp && Date.now() > exp) return sendText(res, 410, '-- Enlace expirado');
  if (rec.max && (rec.uses || 0) >= rec.max) return sendText(res, 410, '-- Limite de usos alcanzado');

  const bypass = q.get('d') === '1';

  if (!bypass && agent.isBrowser(req)) {
    const nuevo = await bot.invitar(1);
    return sendHtml(res, render(stealMod, { invite: nuevo || INVITE, nombre: rec.name, bot: Boolean(nuevo) }));
  }

  store.update(id, { uses: (rec.uses || 0) + 1 });
  sendText(res, 200, rec.code);
}

const server = http.createServer(async (req, res) => {
  let url;
  try {
    url = new URL(req.url, SITE);
  } catch (e) {
    return notFound(res);
  }

  let p;
  try {
    p = decodeURIComponent(url.pathname);
  } catch (e) {
    p = url.pathname;
  }
  const q = url.searchParams;

  try {
    if (serveStatic(req, res, p)) return;

    if (req.method === 'GET' || req.method === 'HEAD') {
      if (p === '/') return sendHtml(res, render(homeMod, {}));
      if (p === '/scripts') return sendHtml(res, render(scriptsMod, {}));
      if (p === '/herramientas') return sendHtml(res, render(toolsMod, {}));
      if (p === '/discord') {
        const nuevo = await bot.invitar(1);
        return sendHtml(res, render(discordMod, {
          invite: nuevo || INVITE,
          estado: nuevo ? 'generando invites' : 'invite fijo',
          tag: ''
        }));
      }

      if (p === '/panel') {
        if (q.get('salir') === '1') {
          res.setHeader('Set-Cookie', 'panel=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
          return ir(res, '/panel');
        }
        if (!abierto(req)) return sendHtml(res, render(panelMod.entrada, { error: '' }));
        return sendHtml(res, render(panelMod.listado, { lista: filas(), site: SITE }));
      }

      if (p === '/api/check') {
        return sendJson(res, 200, { ok: true, ua: agent.ua(req), browser: agent.isBrowser(req), headers: req.headers });
      }
      if (p === '/api/whoami') return sendJson(res, 200, { ua: agent.ua(req), browser: agent.isBrowser(req) });
      if (p === '/api/ping-lua') return sendText(res, 200, 'pong-darknes');
      if (p === '/api/scripts') {
        return sendJson(res, 200, {
          ok: true,
          scripts: listar().map((s) => ({ id: s.id, name: s.name, uses: s.uses, max: s.max, exp: expira(s) }))
        });
      }

      if (p.startsWith('/s/')) return await handleScript(req, res, p, q);
      if (p === '/favicon.ico') { res.writeHead(204); return res.end(); }
      return notFound(res);
    }

    if (req.method === 'POST') {
      const body = await leer(req);
      const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

      if (p === '/panel') {
        if (bloqueado(ip)) {
          return sendHtml(res, render(panelMod.entrada, { error: 'Demasiados intentos. Espera 10 minutos.' }), 429);
        }
        if (String(body.clave || '') !== CLAVE) {
          castigar(ip);
          return sendHtml(res, render(panelMod.entrada, { error: 'Contraseña incorrecta.' }), 401);
        }
        res.setHeader('Set-Cookie', 'panel=' + encodeURIComponent(COOKIE) + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=604800');
        return ir(res, '/panel');
      }

      if (p === '/panel/borrar') {
        if (!abierto(req)) return ir(res, '/panel');
        borrar(String(body.id || ''));
        log.info('panel: enlace borrado ' + body.id);
        return ir(res, '/panel');
      }

      if (p.startsWith('/herramientas/')) {
        const id = p.slice('/herramientas/'.length).replace(/\/+$/, '');
        if (['ofuscar', 'desofuscar', 'menu', 'marca'].indexOf(id) < 0) return notFound(res);

        const codigo = String(body.codigo || '');
        if (id !== 'menu' && !codigo.trim()) {
          return sendHtml(res, render(toolsMod, { activa: id, code: codigo, error: 'Pega el codigo primero.' }), 400);
        }
        if (Buffer.byteLength(codigo) > MAX_SCRIPT) {
          return sendHtml(res, render(toolsMod, { activa: id, code: codigo, error: 'El limite es 200 KB.' }), 413);
        }

        let out = '';
        let error = '';
        try {
          if (id === 'ofuscar') out = minify.build(codigo);
          else if (id === 'desofuscar') out = beautify(codigo);
          else if (id === 'menu') out = menu(String(body.titulo || 'Darknes Hub'));
          else out = marca(codigo, body.autor);
        } catch (e) {
          error = e.message;
        }

        return sendHtml(res, render(toolsMod, { activa: id, code: codigo, out: out, error: error }));
      }

      if (p === '/api/analyze') {
        const code = String(body.code || '');
        if (!code.trim()) return sendJson(res, 400, { ok: false, error: 'Pega un script primero.' });
        if (Buffer.byteLength(code) > MAX_SCRIPT) return sendJson(res, 413, { ok: false, error: 'El limite es 200 KB.' });
        const r = analyzer.analyze(code);
        return sendJson(res, 200, Object.assign({ ok: true }, r));
      }

      if (p === '/api/ofuscar') {
        const code = String(body.code || '');
        if (!code.trim()) return sendJson(res, 400, { ok: false, error: 'Pega un script primero.' });
        if (Buffer.byteLength(code) > MAX_SCRIPT) return sendJson(res, 413, { ok: false, error: 'El limite es 200 KB.' });
        try {
          const out = minify.build(code);
          return sendJson(res, 200, { ok: true, code: out, bytes: Buffer.byteLength(out) });
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: 'No se pudo ofuscar: ' + e.message });
        }
      }

      if (p === '/api/desofuscar') {
        const code = String(body.code || '');
        if (!code.trim()) return sendJson(res, 400, { ok: false, error: 'Pega un script primero.' });
        if (Buffer.byteLength(code) > MAX_SCRIPT) return sendJson(res, 413, { ok: false, error: 'El limite es 200 KB.' });
        try {
          return sendJson(res, 200, { ok: true, code: beautify(code) });
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: 'No se pudo ordenar: ' + e.message });
        }
      }

      if (p === '/api/publicar') {
        const code = String(body.code || '');
        if (!code.trim()) return sendJson(res, 400, { ok: false, error: 'Pega un script primero.' });
        if (Buffer.byteLength(code) > MAX_SCRIPT) return sendJson(res, 413, { ok: false, error: 'El limite es 200 KB.' });

        let ofuscado;
        try {
          ofuscado = minify.build(code);
        } catch (e) {
          return sendJson(res, 400, { ok: false, error: 'No se pudo ofuscar: ' + e.message });
        }

        const id = store.newId();
        const dias = Math.min(Math.max(Number(body.dias) || 0, 0), 365);
        const max = Math.min(Math.max(Number(body.max) || 0, 0), 100000);
        const exp = dias ? Date.now() + dias * 86400000 : 0;
        const nombre = String(body.nombre || 'script').slice(0, 60).trim() || 'script';

        store.save({ id: id, name: nombre, code: ofuscado, orig: code, expires: exp, max: max, uses: 0, created: Date.now() });

        const firma = firmar(id, exp, max);
        const link = SITE + '/s/' + id + '?' + firma;
        const loader = 'loadstring(game:HttpGet("' + SITE + '/s/' + id + '/raw?' + firma + '&d=1"))()';

        log.info('publicado ' + id + ' · ' + nombre + ' · ' + Buffer.byteLength(ofuscado) + ' B');

        if (quiereJson(req)) return sendJson(res, 200, { ok: true, id: id, url: link, loader: loader });
        return sendHtml(res, render(scriptsMod, { code: code, publicado: { url: link, loader: loader } }));
      }

      if (p === '/api/bot/invite') {
        const nuevo = await bot.invitar(Number(body.usos) || 1);
        if (!nuevo) return sendJson(res, 503, { ok: false, error: 'El bot no esta listo o le falta permiso.' });
        return sendJson(res, 200, { ok: true, url: nuevo });
      }

      return notFound(res);
    }

    return notFound(res);
  } catch (e) {
    log.err(e.stack || e.message);
    if (!res.headersSent) sendJson(res, 500, { ok: false, error: e.message });
    else res.end();
  }
});

log.banner('DARKNES HUB', 'scripts protegidos para Delta');

server.listen(PORT, () => {
  log.ok('servidor en ' + SITE + ' · puerto ' + PORT);
  store.ensure();
  try { store.prune(); } catch (e) {}
  bot.arrancar({ token: process.env.DH, guild: GUILD, invite: INVITE });
});