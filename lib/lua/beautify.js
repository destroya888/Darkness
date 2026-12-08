'use strict';
const lexer = require('./lexer');

const OPEN = new Set(['function', 'if', 'for', 'while', 'do', 'repeat']);
const MID = new Set(['else', 'elseif', 'until']);

function desenvolver(src) {
  const bloque = src.match(/loadstring\(\s*(__D\{[\d,\s]+\}(?:\s*\.\.\s*__D\{[\d,\s]+\})*)\s*\)/);
  if (!bloque) return src;
  const llave = src.match(/__K=(\d+)/);
  if (!llave) return src;
  const clave = Number(llave[1]);
  const nums = [];
  const re = /__D\{([\d,\s]+)\}/g;
  let x;
  while ((x = re.exec(bloque[1]))) {
    for (const n of x[1].split(',')) if (n.trim() !== '') nums.push(Number(n));
  }
  if (!nums.length) return src;
  return Buffer.from(nums.map(n => n ^ clave)).toString('utf8');
}

function decodificarCadenas(src) {
  const llave = src.match(/__K=(\d+)/);
  const clave = llave ? Number(llave[1]) : 0;
  return src.replace(/__D\{([\d,\s]+)\}/g, (all, nums) => {
    const bytes = nums.split(',').filter(n => n.trim() !== '').map(n => Number(n) ^ clave);
    const texto = Buffer.from(bytes).toString('utf8')
      .replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n').replace(/\r/g, '\\r');
    return '"' + texto + '"';
  });
}

function limpiar(src) {
  return src
    .replace(/if not game then return end\s*/g, '')
    .replace(/local __B=[^\s]+ /g, '')
    .replace(/local __K=\d+ /g, '')
    .replace(/local function __D\(t\)[\s\S]*?table\.concat\(o\)end\s*/g, '')
    .replace(/local __f,__e=loadstring\(/g, '')
    .replace(/\)\s*if not __f then return warn\([^)]*\)\s*end\s*__f\(\)/g, '')
    .replace(/^--\[\[[^\]]*\]\]\s*/g, '');
}

function beautify(src) {
  let texto = decodificarCadenas(limpiar(desenvolver(src)));
  const tokens = lexer.lex(texto).filter(t => t.t !== 'cmt');
  const lineas = [];
  let actual = [];
  let nivel = 0;
  const volcar = () => {
    const t = actual.join(' ').replace(/\s+([,;)\]}])/g, '$1').replace(/([({])\s+/g, '$1');
    if (t.trim()) lineas.push('    '.repeat(nivel) + t);
    actual = [];
  };

  for (const tk of tokens) {
    if (tk.t === 'nl') { if (actual.length) volcar(); continue; }
    const v = tk.v;
    if (tk.t === 'kw' && (v === 'end' || MID.has(v))) {
      if (actual.length) volcar();
      nivel = Math.max(0, nivel - 1);
      actual.push(v);
      if (v === 'else' || v === 'until') { volcar(); nivel++; }
      continue;
    }
    actual.push(tk.t === 'str' ? tk.v : v);
    if (tk.t === 'kw' && (v === 'then' || v === 'do')) { volcar(); nivel++; continue; }
    if (tk.t === 'kw' && v === 'repeat') { volcar(); nivel++; }
  }
  if (actual.length) volcar();

  const salida = [];
  let hueco = false;
  for (const linea of lineas) {
    const vacia = !linea.trim();
    if (vacia && hueco) continue;
    hueco = vacia;
    salida.push(linea.replace(/\s+$/, ''));
  }
  return salida.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

module.exports = { beautify };