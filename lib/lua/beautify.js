'use strict';
const { lex } = require('./lexer');

const OPEN = new Set(['function', 'if', 'for', 'while', 'do', 'repeat']);
const MID = new Set(['else', 'elseif', 'until']);

function decodeEscapes(text) {
  return text.replace(/\\(\d{1,3})/g, (all, num) => {
    const n = parseInt(num, 10);
    if (n < 32 || n > 126) return all;
    return String.fromCharCode(n);
  });
}

function decodeTables(src) {
  return src.replace(/S\{([\d,\s]+)\}/g, (all, nums) => {
    const parts = nums.split(',').filter(Boolean).map(Number);
    if (!parts.length) return '""';
    const text = parts.map(n => (n >= 32 && n <= 126 ? String.fromCharCode(n) : '\\' + n)).join('');
    return '"' + text.replace(/"/g, '\\"') + '"';
  });
}

function stripPrefix(src) {
  return src
    .replace(/^--\[\[[^\]]*\]\]\s*/, '')
    .replace(/^if not game then return end\s*/, '')
    .replace(/^local c=string\.char local u=unpack or table\.unpack local function S\(t\)return c\(u\(t\)\)end\s*/, '');
}

function beautify(src) {
  const prepared = decodeTables(stripPrefix(src));
  const tokens = lex(prepared).filter(t => t.t !== 'cmt');
  const lines = [];
  let current = [];
  let depth = 0;
  let pad = '';
  const pushLine = () => {
    const text = current.join(' ').replace(/\s+([,;)\]}])/g, '$1').replace(/([({])\s+/g, '$1');
    if (text.trim()) lines.push(pad.repeat(depth) + text);
    current = [];
  };

  for (const tok of tokens) {
    if (tok.t === 'nl') {
      if (current.length) pushLine();
      continue;
    }
    const v = tok.v;
    if (tok.t === 'kw' && (v === 'end' || MID.has(v))) {
      if (current.length) pushLine();
      depth = Math.max(0, depth - 1);
      current.push(tok.t === 'str' ? tok.v : v);
      if (v === 'else' || v === 'until') {
        pushLine();
        depth++;
      }
      continue;
    }
    current.push(tok.t === 'str' ? decodeEscapes(tok.v) : v);
    if (tok.t === 'kw' && OPEN.has(v)) {
      if (v === 'do' && current.length === 1) {
        depth++;
      }
    }
    const last = current[current.length - 1];
    if ((tok.t === 'kw' && (v === 'then' || v === 'do')) || (tok.t === 'op' && v === '{')) {
      pushLine();
      depth++;
      continue;
    }
    if (tok.t === 'kw' && v === 'repeat') {
      pushLine();
      depth++;
    }
  }
  if (current.length) pushLine();

  const out = [];
  let blank = false;
  for (const line of lines) {
    const empty = !line.trim();
    if (empty && blank) continue;
    blank = empty;
    out.push(line.replace(/\s+$/, ''));
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

module.exports = { beautify };