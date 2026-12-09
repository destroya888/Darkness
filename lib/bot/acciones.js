'use strict';

const fs = require('fs');
const path = require('path');
const log = require('../log');

const RUTA = path.join(__dirname, '..', '..', 'data', 'tempbans.json');

let cliente = null;
const pendientes = new Map();

function conectar(c) {
  cliente = c;
}

function cargar() {
  try {
    const crudo = JSON.parse(fs.readFileSync(RUTA, 'utf8'));
    for (const clave of Object.keys(crudo)) pendientes.set(clave, crudo[clave]);
    if (pendientes.size) log.info('bans temporales restaurados: ' + pendientes.size);
  } catch (e) {}
}

function guardar() {
  try {
    const obj = {};
    for (const [k, v] of pendientes) obj[k] = v;
    fs.mkdirSync(path.dirname(RUTA), { recursive: true });
    fs.writeFileSync(RUTA, JSON.stringify(obj));
  } catch (e) {
    log.warn('tempbans: ' + e.message);
  }
}

function jerarquia(miembro, objetivo) {
  if (!objetivo) return 'No encontré a ese miembro.';
  if (objetivo.id === miembro.guild.ownerId) return 'Ese es el dueño del servidor.';
  if (objetivo.id === cliente.user.id) return 'Ese soy yo.';
  if (objetivo.roles.highest.position >= miembro.roles.highest.position) {
    return 'Su rol está igual o por encima del tuyo.';
  }
  return null;
}

function avisar(objetivo, texto) {
  return objetivo.send(texto).catch(() => {});
}

async function banear(miembro, objetivo, razon, ms) {
  const mal = jerarquia(miembro, objetivo);
  if (mal) return mal;
  const motivo = razon || 'Sin motivo';
  try {
    await avisar(
      objetivo,
      'Fuiste baneado de **' + miembro.guild.name + '**' +
        (ms ? ' por ' + Math.round(ms / 60000) + ' min' : '') +
        '\nMotivo: ' + motivo
    );
    await objetivo.ban({ reason: motivo, deleteMessageSeconds: 604800 });
    if (ms) {
      pendientes.set(miembro.guild.id + ':' + objetivo.id, Date.now() + ms);
      guardar();
    }
    return null;
  } catch (e) {
    return e.message;
  }
}

async function expulsar(miembro, objetivo, razon) {
  const mal = jerarquia(miembro, objetivo);
  if (mal) return mal;
  try {
    await avisar(objetivo, 'Fuiste expulsado de **' + miembro.guild.name + '**\nMotivo: ' + (razon || 'Sin motivo'));
    await objetivo.kick(razon || 'Sin motivo');
    return null;
  } catch (e) {
    return e.message;
  }
}

async function silenciar(miembro, objetivo, ms, razon) {
  const mal = jerarquia(miembro, objetivo);
  if (mal) return mal;
  try {
    await objetivo.timeout(ms, razon || 'Sin motivo');
    return null;
  } catch (e) {
    return e.message;
  }
}

async function purgar(canal, cantidad) {
  try {
    const n = Math.min(Math.max(Number(cantidad) || 0, 1), 99);
    const r = await canal.bulkDelete(n, true);
    return { ok: r.size };
  } catch (e) {
    return { error: e.message };
  }
}

async function bloquear(canal, cerrar) {
  try {
    await canal.permissionOverwrites.edit(canal.guild.roles.everyone, {
      SendMessages: cerrar ? false : null
    });
    return null;
  } catch (e) {
    return e.message;
  }
}

async function desbanear(guild, id, razon) {
  try {
    await guild.bans.remove(id, razon || 'Sin motivo');
    for (const clave of [...pendientes.keys()]) {
      if (clave.endsWith(':' + id)) {
        pendientes.delete(clave);
        guardar();
      }
    }
    return null;
  } catch (e) {
    return e.message;
  }
}

async function revisarTemporales() {
  if (!cliente || !cliente.isReady()) return;
  const ahora = Date.now();
  for (const [clave, vence] of [...pendientes]) {
    if (vence > ahora) continue;
    pendientes.delete(clave);
    guardar();
    const [guildId, userId] = clave.split(':');
    try {
      const g = await cliente.guilds.fetch(guildId);
      await g.bans.remove(userId, 'Ban temporal cumplido');
      log.bot('ban temporal cumplido para ' + userId);
    } catch (e) {}
  }
}

setInterval(revisarTemporales, 60000).unref?.();

module.exports = { conectar, cargar, banear, expulsar, silenciar, purgar, bloquear, desbanear };