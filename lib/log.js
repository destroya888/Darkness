'use strict';

const C = {
  reset: '\x1b[0m',
  dim: '\x1b[2m',
  bold: '\x1b[1m',
  vio: '\x1b[38;5;141m',
  cy: '\x1b[38;5;80m',
  gr: '\x1b[38;5;114m',
  ye: '\x1b[38;5;179m',
  rd: '\x1b[38;5;203m',
  gy: '\x1b[38;5;245m'
};

function hora() {
  return new Date().toTimeString().slice(0, 8);
}

function linea(color, tag, texto) {
  console.log(C.dim + hora() + C.reset + ' ' + color + C.bold + tag + C.reset + ' ' + texto);
}

function banner(titulo, sub) {
  const ancho = Math.max(titulo.length, sub ? sub.length : 0) + 6;
  const borde = '─'.repeat(ancho);
  console.log('');
  console.log(C.vio + '╭' + borde + '╮' + C.reset);
  console.log(C.vio + '│' + C.reset + '   ' + C.bold + C.vio + titulo + C.reset + ' '.repeat(ancho - titulo.length - 3) + C.vio + '│' + C.reset);
  if (sub) {
    console.log(C.vio + '│' + C.reset + '   ' + C.gy + sub + C.reset + ' '.repeat(Math.max(0, ancho - sub.length - 3)) + C.vio + '│' + C.reset);
  }
  console.log(C.vio + '╰' + borde + '╯' + C.reset);
  console.log('');
}

module.exports = {
  banner,
  ok: (t) => linea(C.gr, ' OK ', t),
  info: (t) => linea(C.cy, 'INFO', t),
  warn: (t) => linea(C.ye, 'WARN', t),
  err: (t) => linea(C.rd, ' ERR', t),
  bot: (t) => linea(C.vio, ' BOT', t),
  cmd: (t) => linea(C.gy, ' CMD', t)
};