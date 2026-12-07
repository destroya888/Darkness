'use strict';
const { lex } = require('./lexer');

const PROTEGIDOS = new Set(('game workspace script shared plugin print warn task string table math os coroutine bit32 utf8 pcall xpcall error assert select type typeof tostring tonumber pairs ipairs next unpack require loadstring getgenv getrenv Instance UDim UDim2 Vector2 Vector3 CFrame Color3 NumberSequence ColorSequence Enum Drawing hookfunction getrawmetatable setreadonly readfile writefile isfile isfolder makefolder HttpGet true false nil and or not return break do end then else elseif if while for in repeat until local function'.split(' '));

const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
const ESCAPES = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '\\': 92, '"': 34, "'": 39, '\n': 10 };

function nombre(indice) {
  let salida = '';
  let n = indice;
  do {
    salida = LETRAS[n % 26] + salida;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  const nombreFinal = '_' + salida;
  return PROTEGIDOS.has(nombreFinal) ? nombreFinal + '_' : nombreFinal;
}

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

function declarados(tokens) {
  const set = new Set();
  let enLocal = false;
  let enParams = 0;
  let anterior = null;
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.t === 'nl' || tk.v === ';') { enLocal = false; anterior = tk; continue; }
    if (tk.t === 'kw') {
      if (tk.v === 'local') enLocal = true;
      if (tk.v === 'function') enParams = 1;
      anterior = tk;
      continue;
    }
    if (tk.v === '=' ) { enLocal = false; anterior = tk; continue; }
    if (tk.v === '(' && enParams) { enParams++; anterior = tk; continue; }
    if (tk.v === ')' && enParams) { enParams--; anterior = tk; continue; }
    if (tk.t === 'name') {
      const siguiente = tokens[i + 1];
      const antesPunto = anterior && (anterior.v === '.' || anterior.v === ':');
      const clave = siguiente && siguiente.v === '=' && anterior && (anterior.v === '{' || anterior.v === ',');
      if (!antesPunto && !clave && !PROTEGIDOS.has(tk.v)) {
        if (enLocal || (enParams && anterior && (anterior.v === '(' || anterior.v === ','))) set.add(tk.v);
      }
    }
    anterior = tk;
  }
  return set;
}

function renombrar(tokens) {
  const mapa = new Map();
  const objetivos = declarados(tokens);
  let contador = 0;
  for (const nombreOriginal of objetivos) mapa.set(nombreOriginal, nombre(contador++));
  let anterior = null;
  for (const tk of tokens) {
    if (tk.t === 'name' && mapa.has(tk.v)) {
      const antesPunto = anterior && (anterior.v === '.' || anterior.v === ':');
      if (!antesPunto) tk.v = mapa.get(tk.v);
    }
    anterior = tk;
  }
  return tokens;
}

function codificar(tok, clave) {
  const raw = tok.v;
  if (raw[0] === '[') return raw;
  const body = raw.slice(1, -1);
  const bytes = bytesOf(body);
  if (!bytes.length) return '""';
  return '__D{' + bytes.map(b => b ^ clave).join(',') + '}';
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

function minify(src) {
  const clave = 1 + Math.floor(Math.random() * 250);
  let tokens = lex(src).filter(t => t.t !== 'cmt' && t.t !== 'nl');
  tokens = renombrar(tokens);
  let out = '';
  let prev = null;
  for (const tok of tokens) {
    let valor;
    if (tok.t === 'str') valor = codificar(tok, clave);
    else if (tok.t === 'num' && /^\d+$/.test(tok.v) && Number(tok.v) < 4294967296) valor = '0x' + Number(tok.v).toString(16);
    else valor = tok.v;
    if (needsSpace(prev, tok)) out += ' ';
    out += valor;
    prev = tok;
  }
  const prefijo = 'local __B=bit32 local __K=' + clave + ' local function __D(t)local s="" for i=1,#t do s=s..string.char(__B.bxor(t[i],__K))end return s end ';
  return 'if not game then return end ' + prefijo + out;
}

function build({ code }) {
  return minify(code);
}

module.exports = { minify, build };