'use strict';
const lexer = require('./lexer');

let luamin = null;
try {
  luamin = require('luamin');
} catch (e) {}

const ESCAPES = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '\\': 92, '"': 34, "'": 39, '\n': 10 };

function bytesOf(body) {
  const out = [];
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (ch !== '\\') { out.push(...Buffer.from(ch, 'utf8')); continue; }
    const nx = body[i + 1];
    if (nx === undefined) { out.push(92); break; }
    if (nx in ESCAPES) { out.push(ESCAPES[nx]); i++; continue; }
    if (nx === 'x') {
      const hex = body.slice(i + 2, i + 4);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) { out.push(parseInt(hex, 16)); i += 3; continue; }
      out.push(120); i++; continue;
    }
    if (/[0-9]/.test(nx)) {
      let d = '';
      let k = i + 1;
      while (k < body.length && d.length < 3 && /[0-9]/.test(body[k])) d += body[k++];
      out.push(parseInt(d, 10) % 256);
      i = k - 1;
      continue;
    }
    if (nx === 'z') { i++; continue; }
    out.push(...Buffer.from(nx, 'utf8'));
    i++;
  }
  return out;
}

function wordish(t) {
  return t.t === 'name' || t.t === 'num' || t.t === 'kw';
}

function needsSpace(p, c) {
  if (!p) return false;
  if (wordish(p) && wordish(c)) return true;
  if (p.v === '-' && c.v === '-') return true;
  if (p.v === '..' && (c.v === '...' || c.v === '.' || c.t === 'num')) return true;
  if ((p.t === 'num' || p.v === '.') && c.v === '..') return true;
  if (p.v === '[' && (c.v === '[' || c.v === '=')) return true;
  if (p.v === ':' && c.v === ':') return true;
  if (p.t === 'str' && (wordish(c) || c.v === '...')) return true;
  if (c.t === 'str' && (wordish(p) || p.v === '...')) return true;
  return false;
}

function compacto(src) {
  const tokens = lexer.lex(src).filter(t => t.t !== 'cmt' && t.t !== 'nl');
  let out = '';
  let prev = null;
  for (const tok of tokens) {
    if (needsSpace(prev, tok)) out += ' ';
    out += tok.v;
    prev = tok;
  }
  return out;
}

function minificar(src) {
  if (luamin) {
    try {
      const salida = luamin.minify(src);
      if (salida && salida.length > 8) return salida;
    } catch (e) {}
  }
  return compacto(src);
}

function nombre(base, texto) {
  let n = base;
  while (texto.includes(n)) n += 'x';
  return n;
}

function cifrarCadenas(texto) {
  const d = nombre('__D', texto);
  const b = nombre('__B', texto);
  const k = nombre('__K', texto);
  const clave = 1 + Math.floor(Math.random() * 250);
  const tokens = lexer.lex(texto).filter(t => t.t !== 'cmt' && t.t !== 'nl');
  let out = '';
  let prev = null;
  for (const tok of tokens) {
    let valor;
    if (tok.t === 'str') {
      const raw = tok.v;
      if (raw[0] === '[') valor = raw;
      else {
        const bytes = bytesOf(raw.slice(1, -1));
        valor = bytes.length ? d + '{' + bytes.map(x => x ^ clave).join(',') + '}' : '""';
      }
    } else {
      valor = tok.v;
    }
    if (needsSpace(prev, tok)) out += ' ';
    out += valor;
    prev = tok;
  }
  const prefijo = 'local ' + b + '=bit32 or bit local ' + k + '=' + clave +
    ' local function ' + d + '(t)local s="" for i=1,#t do s=s..string.char(' + b + '.bxor(t[i],' + k + '))end return s end ';
  return 'if not game then return end ' + prefijo + out;
}

function minify(src) {
  return cifrarCadenas(minificar(src));
}

function build({ code }) {
  return minify(code);
}

module.exports = { minify, build };