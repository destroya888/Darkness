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

  const m = msg.member;

  if (e.avisos < 3) {
    await msg.channel
      .send(
        '**Calma, <@' + msg.author.id + '>** · ' + e.avisos + '/3\n' +
          'Estás mandando mensajes muy rápido. Baja el ritmo o te quedas callado 20 minutos.'
      )
      .catch(() => {});
    return true;
  }

  e.avisos = 0;
  const mal = await acciones.silenciar(msg.guild.members.me, m, CASTIGO, 'Spam de mensajes');
  await msg.channel
    .send(
      mal
        ? '**<@' + msg.author.id + '>** llegó a 3/3 pero no pude silenciarlo: ' + mal
        : '**<@' + msg.author.id + '>** llegó a 3/3. Silenciado 20 minutos, aprovecha para leer.'
    )
    .catch(() => {});
  return true;
}

setInterval(() => {
  const ahora = Date.now();
  for (const [k, e] of mapa) if (ahora - (e.tocado || 0) > 10 * 60000) mapa.delete(k);
}, 5 * 60000).unref?.();

module.exports = { revisar };