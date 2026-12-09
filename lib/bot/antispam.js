'use strict';

const acciones = require('./acciones');

const VENTANA = 6000;
const MAXIMO = 7;
const CALMA = 30000;
const CASTIGO = 20 * 60000;

const mapa = new Map();

async function revisar(msg) {
  const clave = msg.guild.id + ':' + msg.author.id;
  const ahora = Date.now();
  let e = mapa.get(clave);

  if (!e) {
    e = { tiempos: [], avisos: 0 };
    mapa.set(clave, e);
  }

  if (ahora - (e.tocado || 0) > CALMA) e.avisos = 0;
  e.tocado = ahora;

  e.tiempos = e.tiempos.filter((t) => ahora - t < VENTANA);
  e.tiempos.push(ahora);

  if (e.tiempos.length <= MAXIMO) return false;

  e.tiempos = [];
  e.avisos++;

  if (e.avisos < 3) {
    await msg.channel
      .send('<@' + msg.author.id + '> ' + e.avisos + '/3 Evita spamear mensajes o serás muteado')
      .catch(() => {});
    return true;
  }

  e.avisos = 0;
  const yo = msg.guild.members.me;
  const mal = await acciones.silenciar(yo, msg.member, CASTIGO, 'Spam de mensajes');
  await msg.channel
    .send(
      mal
        ? '<@' + msg.author.id + '> 3/3 pero no pude mutearlo: ' + mal
        : '<@' + msg.author.id + '> 3/3 · muteado 20 minutos'
    )
    .catch(() => {});
  return true;
}

function limpiar() {
  const ahora = Date.now();
  for (const [k, e] of mapa) {
    if (ahora - (e.tocado || 0) > 10 * 60000) mapa.delete(k);
  }
}

setInterval(limpiar, 5 * 60000).unref?.();

module.exports = { revisar };