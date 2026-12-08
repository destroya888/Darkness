'use strict';
const lexer = require('./lexer');

const PROTEGIDOS = new Set(('game workspace script shared plugin print warn task string table math os coroutine bit32 utf8 pcall xpcall error assert select type typeof tostring tonumber pairs ipairs next unpack require loadstring getgenv getrenv Instance UDim UDim2 Vector2 Vector3 CFrame Color3 NumberSequence ColorSequence Enum Drawing hookfunction getrawmetatable setreadonly readfile writefile isfile isfolder makefolder HttpGet true false nil and or not return break do end then else elseif if while for in repeat until local function'.split(' ')));

const LETRAS = 'abcdefghijklmnopqrstuvwxyz';
const ESCAPES = { n: 10, t: 9, r: 13, a: 7, b: 8, f: 12, v: 11, '\\': 92, '"': 34, "'": 39, '\n': 10 };

function nombre(indice) {
  let salida = '';
  let n = indice;
  do {
    salida = LETRAS[n % 26] + salida;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  const final = '_' + salida;
  return PROTEGIDOS.has(final) ? final + '_' : final;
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
  let esperando = false;
  let anterior = null;
  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    if (tk.t === 'nl' || tk.v === ';') { enLocal = false; anterior = tk; continue; }
    if (tk.t === 'kw') {
      if (tk.v === 'local' || tk.v === 'for') enLocal = true;
      if (tk.v === 'in') enLocal = false;
      if (tk.v === 'function') esperando = true;
      anterior = tk;
      continue;
    }
    if (tk.v === '=') { enLocal = false; anterior = tk; continue; }
    if (tk.v === '(') {
      if (esperando) { enParams = 1; esperando = false; }
      else if (enParams) enParams++;
      anterior = tk;
      continue;
    }
    if (tk.v === ')') {
      if (enParams) enParams--;
      anterior = tk;
      continue;
    }
    if (tk.t === 'name') {
      const sig = tokens[i + 1];
      const antesPunto = anterior && (anterior.v === '.' || anterior.v === ':');
      const despuesPunto = sig && (sig.v === '.' || sig.v === ':');
      const clave = sig && sig.v === '=' && anterior && (anterior.v === '{' || anterior.v === ',');
      const declarado = enLocal || (enParams > 0 && anterior && (anterior.v === '(' || anterior.v === ','));
      if (declarado && !antesPunto && !despuesPunto && !clave && !PROTEGIDOS.has(tk.v)) set.add(tk.v);
    }
    anterior = tk;
  }
  return set;
}

function renombrar(tokens) {
  const mapa = new Map();
  const objetivos = declarados(tokens);
  let contador = 0;
  for (const original of objetivos) mapa.set(original, nombre(contador++));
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
  const bytes = bytesOf(raw.slice(1, -1));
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

function prefijo(clave) {
  return 'local __B=bit32 or bit local __K=' + clave + ' local function __D(t)local o={} for i=1,#t,96 do local p={} for j=i,math.min(i+95,#t) do p[#p+1]=string.char(__B.bxor(t[j],__K))end o[#o+1]=table.concat(p)end return table.concat(o)end ';
}

function serializar(tokens, clave) {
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
  return out;
}

function minify(src) {
  const kTexto = 1 + Math.floor(Math.random() * 250);
  const kCuerpo = 1 + Math.floor(Math.random() * 250);
  let tokens = lexer.lex(src).filter(t => t.t !== 'cmt' && t.t !== 'nl');
  tokens = renombrar(tokens);
  const cuerpo = prefijo(kTexto) + serializar(tokens, kTexto);
  const cifrado = [...Buffer.from(cuerpo, 'utf8')].map(b => b ^ kCuerpo);
  const trozos = [];
  for (let i = 0; i < cifrado.length; i += 4000) trozos.push('__D{' + cifrado.slice(i, i + 4000).join(',') + '}');
  const fuente = trozos.join('..');
  return 'if not game then return end ' + prefijo(kCuerpo) + 'local __f,__e=loadstring(' + fuente + ') if not __f then return warn("[DH] "..tostring(__e)) end __f()';
}

function build({ code }) {
  return minify(code);
}

module.exports = { minify, build };