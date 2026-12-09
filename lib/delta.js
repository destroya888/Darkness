'use strict';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const LV = /(?:linkvertise\.com|up-to-down\.net|link-to\.net|direct-link\.net|file-upload\.net)\/(\d+)\/([^/?#]+)/i;
const PATRONES = [
  /[?&]key=([A-Za-z0-9_\-]{6,64})/,
  /"key"\s*:\s*"([A-Za-z0-9_\-]{6,64})"/,
  /"code"\s*:\s*"([A-Za-z0-9_\-]{16,64})"/,
  /(?:key|llave)[^A-Za-z0-9]{0,14}([A-Za-z0-9_\-]{18,64})/i
];

function sesion() {
  return { cookies: new Map() };
}

function limpiar(url) {
  const t = String(url || '').trim().replace(/^<|>$/g, '');
  if (!/^https?:\/\//i.test(t)) return 'https://' + t;
  return t;
}

function extraer(html) {
  for (const re of PATRONES) {
    const m = html.match(re);
    if (m && m[1]) return m[1];
  }
  return null;
}

async function pedir(url, s, opciones) {
  const o = opciones || {};
  const cabeceras = Object.assign(
    {
      'user-agent': UA,
      accept: 'text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8',
      'accept-language': 'es-ES,es;q=0.9,en;q=0.8'
    },
    o.headers || {}
  );
  if (s.cookies.size) {
    cabeceras.cookie = [...s.cookies].map(([k, v]) => k + '=' + v).join('; ');
  }

  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 12000);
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
  for (let n = 0; n < (tope || 8); n++) {
    const r = await pedir(actual, s);
    if (r.status >= 300 && r.status < 400) {
      const destino = r.headers.get('location');
      if (!destino) return { url: actual, html: '' };
      actual = new URL(destino, actual).toString();
      continue;
    }
    const html = await r.text();
    const salto = html.match(/location(?:\.href)?\s*=\s*['"]([^'"]+)['"]/i);
    const meta = html.match(/http-equiv=["']?refresh["']?[^>]*content=["'][^;]*;\s*url=([^"']+)/i);
    const clave = extraer(html);
    if (clave) return { url: actual, html, clave };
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
  const id = m[1];
  const corto = m[2];
  const base = 'https://publisher.linkvertise.com/api/v1/redirect/link';
  const serial = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
  const cab = {
    'content-type': 'application/json',
    origin: 'https://linkvertise.com',
    referer: url
  };

  const r1 = await pedir(base + '/static/' + id + '/' + corto, s, {
    method: 'POST',
    headers: cab,
    body: JSON.stringify({ serial: serial })
  });
  if (!r1.ok) return null;
  const j1 = await r1.json().catch(() => null);
  const estatico = j1 && j1.data && j1.data.link && j1.data.link.target;
  if (!estatico) return null;

  const r2 = await pedir(base + '/' + id + '/' + corto + '/target?serial=' + encodeURIComponent(serial), s, {
    method: 'POST',
    headers: cab,
    body: '{}'
  });
  const j2 = r2.ok ? await r2.json().catch(() => null) : null;
  return (j2 && j2.data && j2.data.target) || estatico;
}

async function resolver(enlace) {
  const original = limpiar(enlace);
  let host;
  try {
    host = new URL(original).hostname.toLowerCase();
  } catch (e) {
    return { ok: false, motivo: 'Enlace inválido.' };
  }

  const s = sesion();
  let destino = null;

  if (LV.test(original)) {
    destino = await linkvertise(original, s).catch(() => null);
  }

  if (!destino) {
    const paso = await seguir(original, s, 4).catch(() => null);
    destino = paso ? paso.url : original;
  }

  const final = await seguir(destino, s, 8).catch(() => null);

  if (!final) {
    return { ok: true, clave: null, url: destino, host: host };
  }

  return { ok: true, clave: final.clave || extraer(final.html || ''), url: final.url, host: host };
}

module.exports = { resolver, extraer, limpiar };