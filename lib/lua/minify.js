'use strict';

const luamin = require('luamin');

const MAX = 200 * 1024;
const TOPE_BLOB = 700 * 1024;
const TROZO = 1400;

function scan(src) {
  const out = [];
  let buf = '';
  let i = 0;
  const n = src.length;
  const flush = () => { if (buf) { out.push({ t: 'c', s: buf }); buf = ''; } };

  while (i < n) {
    const c = src[i];

    if (c === '-' && src[i + 1] === '-') {
      const m = /^--(\[=*\[)/.exec(src.slice(i, i + 12));
      if (m) {
        flush();
        const close = ']' + m[1].slice(1, -1) + ']';
        const end = src.indexOf(close, i + m[0].length);
        const j = end < 0 ? n : end + close.length;
        out.push({ t: 'm', s: src.slice(i, j) });
        i = j;
        continue;
      }
      flush();
      let j = src.indexOf('\n', i);
      if (j < 0) j = n;
      out.push({ t: 'm', s: src.slice(i, j) });
      i = j;
      continue;
    }

    if (c === '[') {
      const m = /^(\[=*\[)/.exec(src.slice(i, i + 12));
      if (m) {
        flush();
        const close = ']' + m[1].slice(1, -1) + ']';
        const end = src.indexOf(close, i + m[0].length);
        const j = end < 0 ? n : end + close.length;
        out.push({ t: 's', s: src.slice(i, j) });
        i = j;
        continue;
      }
    }

    if (c === '"' || c === "'") {
      flush();
      let j = i + 1;
      while (j < n) {
        if (src[j] === '\\') { j += 2; continue; }
        if (src[j] === c) { j++; break; }
        if (src[j] === '\n') break;
        j++;
      }
      out.push({ t: 's', s: src.slice(i, j) });
      i = j;
      continue;
    }

    buf += c;
    i++;
  }

  flush();
  return out;
}

function valor(lit) {
  if (lit[0] === '[') {
    const m = /^\[(=*)\[/.exec(lit);
    const pad = m ? m[1].length : 0;
    return lit.slice(pad + 2, lit.length - (pad + 2));
  }
  let out = '';
  const fin = lit.length - 1;
  for (let i = 1; i < fin; i++) {
    const c = lit[i];
    if (c !== '\\') { out += c; continue; }
    i++;
    const e = lit[i];
    if (e === undefined) break;
    if (e === 'n') { out += '\n'; continue; }
    if (e === 't') { out += '\t'; continue; }
    if (e === 'r') { out += '\r'; continue; }
    if (e === 'a') { out += '\x07'; continue; }
    if (e === 'b') { out += '\b'; continue; }
    if (e === 'f') { out += '\f'; continue; }
    if (e === 'v') { out += '\v'; continue; }
    if (e === '\n') { out += '\n'; continue; }
    if (e === 'z') {
      while (i + 1 < fin && /\s/.test(lit[i + 1])) i++;
      continue;
    }
    if (e === 'x') {
      const h = lit.substr(i + 1, 2);
      i += 2;
      out += String.fromCharCode(parseInt(h, 16) || 0);
      continue;
    }
    if (e >= '0' && e <= '9') {
      let d = e;
      while (d.length < 3 && lit[i + 1] >= '0' && lit[i + 1] <= '9') d += lit[++i];
      out += String.fromCharCode(parseInt(d, 10));
      continue;
    }
    out += e;
  }
  return out;
}

function compacto(src) {
  const partes = scan(src);
  let out = '';
  for (const p of partes) {
    if (p.t === 'm') { out += '\n'; continue; }
    if (p.t === 's') { out += p.s; continue; }
    out += p.s.replace(/[ \t]+/g, ' ').replace(/ ?\n ?/g, '\n');
  }
  return out.replace(/\n{2,}/g, '\n').trim();
}

function acortar(src) {
  try {
    return luamin.minify(src);
  } catch (e) {
    return compacto(src);
  }
}

function cifrar(texto, key) {
  const bytes = Buffer.from(texto, 'utf8');
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = (bytes[i] ^ key) & 0xff;
    out += (b < 16 ? '0' : '') + b.toString(16);
  }
  return out;
}

const X = '(bit32 and bit32.bxor) or function(a,b) local r,m=0,1 while b>0 do local x,y=a%2,b%2 if x~=y then r=r+m end a=(a-x)/2 b=(b-y)/2 m=m*2 end return r end';

function blob(src) {
  const min = acortar(src);
  const key = 1 + Math.floor(Math.random() * 254);
  const hex = cifrar(min, key);

  if (hex.length + 2000 > TOPE_BLOB) return null;

  const partes = [
    'if not game then return end',
    'local K=' + key,
    'local X=' + X,
    'local function B(h) return (h:gsub("%x%x",function(p) return string.char(X(tonumber(p,16),K)) end)) end',
    'local T={}'
  ];

  let n = 0;
  for (let i = 0; i < hex.length; i += TROZO) {
    n++;
    partes.push('T[' + n + ']="' + hex.slice(i, i + TROZO) + '"');
  }

  partes.push(
    'local S={}',
    'for i=1,#T do S[i]=B(T[i]) end',
    'local f,e=loadstring(table.concat(S))',
    'if not f then return warn("[Darknes] "..tostring(e)) end',
    'f()'
  );

  return partes.join('\n') + '\n';
}

function barajar(n) {
  const orden = new Array(n);
  for (let i = 0; i < n; i++) orden[i] = i;
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = orden[i];
    orden[i] = orden[j];
    orden[j] = tmp;
  }
  return orden;
}

function inline(src) {
  const ABC = 'abcdefghijklmnopqrstuvwxyz';
  let t = '__';
  for (let i = 0; i < 4; i++) t += ABC[Math.floor(Math.random() * 26)];
  const D = t + 'd';
  const B = t + 'b';
  const Xx = t + 'x';

  const segs = scan(src);
  const lits = [];
  let body = '';

  for (const s of segs) {
    if (s.t === 'm') continue;
    if (s.t === 's') {
      lits.push(s.s);
      body += '(' + D + '[' + lits.length + '])';
      continue;
    }
    body += s.s;
  }

  const min = acortar(body);
  const orden = barajar(lits.length);

  const partes = [
    'if not game then return end',
    'local ' + Xx + '=' + X,
    'local function ' + B + '(h,k) return (h:gsub("%x%x",function(p) return string.char(' + Xx + '(tonumber(p,16),k)) end)) end',
    'local ' + D + '={}'
  ];

  for (let k = 0; k < orden.length; k++) {
    const idx = orden[k];
    const key = 1 + Math.floor(Math.random() * 254);
    partes.push(D + '[' + (idx + 1) + ']=' + B + '("' + cifrar(valor(lits[idx]), key) + '",' + key + ')');
  }

  partes.push(min);
  return partes.join('\n') + '\n';
}

function build(src) {
  if (!src || !src.trim()) throw new Error('Script vacío');
  if (Buffer.byteLength(src) > MAX) throw new Error('El límite es 200 KB');
  return blob(src) || inline(src);
}

module.exports = { build, compacto, scan };