'use strict';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const LV = /(?:linkvertise\.com|up-to-down\.net|link-to\.net|direct-link\.net|file-upload\.net)\/(\d+)\/([^/?#]+)/i;

const PERMITIDOS = [
  'linkvertise.com', 'www.linkvertise.com', 'publisher.linkvertise.com',
  'up-to-down.net', 'link-to.net', 'direct-link.net', 'file-upload.net',
  'loot-link.com', 'www.loot-link.com', 'loot-links.com', 'www.loot-links.com',
  'lootlabs.gg', 'lootdest.com', 'lootdest.org', 'trfm.lol', 'mboost.me',
  'deltaexecutor.com', 'delta-executor.com', 'gateway.deltaexecutor.com', 'api.deltaexecutor.com'
];

const PATRONES = [
  /[?&]key=([A-Za-z0-9_\-]{6,64})/,
  /"key"\s*:\s*"([A-Za-z0-9_\-]{6,64})"/,
  /"code"\s*:\s*"([A-Za-z0-9_\-]{16,64})"/,
  /(?:key|llave)[^A-Za-z0-9]{0,14}([A-Za-z0-9_\-]{18,64})/i
];

const PRESUPUESTO = 25000;

function sesion() {
  return { cookies: new Map(), fin: Date.now() + PRESUPUESTO };
}

function limpiar(url) {
  const t = String(url || '').trim().replace(/^<|>$/g, '');
  if (!/^https?:\/\//i.test(t)) return 'https://' + t;
  return t;
}

function permitido(url) {
  try {
    const host = new URL(url).hostname.toLowerCase();
    return PERMITIDOS.includes(host);
  } catch (e) {
    return false;
  }
}

function extraer(html) {
  for (const re of PATRONES) {
    const m = String(html || '').match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

async function pedir(url, s, opciones) {
  const o = opciones || {};
  const resto = s.fin - Date.now();
  if (resto <= 0) throw new Error('La cadena tardó demasiado.');

  const cabeceras = Object.assign(
    {
      'user-agent': UA,
      accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
      'accept-language': 'es-ES,es;q=0.9,en;q=0.8'
    },
    o.headers || {}
  );
  if (s.cookies.size) cabeceras.cookie = [...s.cookies].map(([k, v]) => k + '=' + v).join('; ');

  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), Math.min(10000, resto));
  try {
    const r = await fetch(url, {
      method: o.method || 'GET',
      headers: cabeceras,
      body: o.body,
      redirect: 'manual',
      signal: ctl.signal
    });
    const set = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : [];
    for (const linea of set) {
      const par = linea.split(';')[0];
      const i = par.indexOf('=');
      if (i > 0) s.cookies.set(par.slice(0, i).trim(), par.slice(i + 1).trim());
    }
    return r;
  } finally {
    clearTimeout(t);
  }
}

async function seguir(url, s, tope) {
  let actual = url;
  for (let n = 0; n < (tope || 6); n++) {
    if (!permitido(actual)) return { url: actual, html: '', clave: null, fuera: true };
    const r = await pedir(actual, s);
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get('location');
      if (!destino) return { url: actual, html: '' };
      actual = new URL(destino, actual).toString();
      continue;
    }
    const html = await r.text();
    const clave = extraer(html);
    if (clave) return { url: actual, html, clave };
    const salto = html.match(/location(?:\.href)?\s*=\s*['"]([^"']+)['"]/i);
    const meta = html.match(/http-equiv=["']?refresh["']?[^>]*content=["'][^;]*;\s*url=([^"']+)/i);
    if (salto || meta) {
      actual = new URL((salto || meta)[1], actual).toString();
      continue;
    }
    return { url: actual, html, clave: null };
  }
  return { url: actual, html: '', clave: null };
}

async function linkvertise(url, s) {
  const m = url.match(LV);
  if (!m) return null;
  const base = 'https://publisher.linkvertise.com/api/v1/redirect/link';
  const serial = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  });
  const cab = { 'content-type': 'application/json', origin: 'https://linkvertise.com', referer: url };

  const r1 = await pedir(base + '/static/' + m[1] + '/' + m[2], s, {
    method: 'POST',
    headers: cab,
    body: JSON.stringify({ serial: serial })
  });
  if (!r1.ok) return null;
  const j1 = await r1.json().catch(() => null);
  const estatico = j1 && j1.data && j1.data.link && j1.data.link.target;
  if (!estatico) return null;

  const r2 = await pedir(base + '/' + m[1] + '/' + m[2] + '/target?serial=' + encodeURIComponent(serial), s, {
    method: 'POST',
    headers: cab,
    body: '{}'
  });
  const j2 = r2.ok ? await r2.json().catch(() => null) : null;
  return (j2 && j2.data && j2.data.target) || estatico;
}

async function resolver(enlace) {
  const original = limpiar(enlace);

  if (!permitido(original)) {
    return { ok: false, motivo: 'Dominio no soportado. Solo enlaces de Linkvertise, Loot-link o Delta.' };
  }

  const s = sesion();
  let destino = null;

  if (LV.test(original)) destino = await linkvertise(original, s).catch(() => null);
  if (!destino) {
    const paso = await seguir(original, s, 4).catch(() => null);
    destino = paso ? paso.url : original;
  }

  const final = await seguir(destino, s, 6).catch(() => null);
  const host = new URL(original).hostname;

  if (!final) return { ok: true, clave: null, url: destino, host: host };
  return { ok: true, clave: final.clave || extraer(final.html), url: final.url, host: host };
}

module.exports = { resolver, extraer, limpiar, permitido };