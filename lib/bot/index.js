'use strict';

const {
  Client,
  GatewayIntentBits,
  Partials,
  PermissionFlagsBits
} = require('discord.js');

const log = require('../log');
const acciones = require('./acciones');
const antispam = require('./antispam');
const comands = require('./comands');
const { recortar } = require('./util');

const PREFIJO = /^d\.\s*([a-záéíóúñ]+)\s*([\s\S]*)$/i;

let cliente = null;
let guildId = null;
let inviteFijo = 'https://discord.gg/ykHwgmQnD';
const frios = new Map();

function buscar(nombre) {
  const n = String(nombre).toLowerCase();
  return comands.find((c) => c.nombre === n || (c.alias || []).includes(n)) || null;
}

function permiso(def) {
  return def.permiso ? PermissionFlagsBits[def.permiso] : null;
}

function defSlash(def) {
  const d = {
    name: def.nombre,
    description: recortar(def.descripcion, 100),
    options: (def.args || []).map((a) => ({
      name: a.nombre,
      description: a.nombre,
      type: a.tipo === 'miembro' ? 6 : a.tipo === 'entero' ? 4 : 3,
      required: Boolean(a.requerido)
    }))
  };
  const p = permiso(def);
  if (p) d.default_member_permissions = String(p);
  return d;
}

async function invitar(usos) {
  if (!cliente || !cliente.isReady() || !guildId) return null;
  try {
    const g = await cliente.guilds.fetch(guildId);
    const yo = g.members.me;
    const canal = g.channels.cache.find(
      (c) => c.type === 0 && c.permissionsFor(yo) && c.permissionsFor(yo).has('CreateInstantInvite')
    );
    if (!canal) return null;
    const inv = await canal.createInvite({ maxAge: 3600, maxUses: usos || 1, unique: true, reason: 'Darknes Hub' });
    return inv.url;
  } catch (e) {
    log.warn('invite: ' + e.message);
    return null;
  }
}

function contextoSlash(i) {
  const args = {};
  for (const a of i.options.data) {
    if (a.type === 6) args[a.name] = i.options.getMember(a.name) || i.options.getUser(a.name);
    else args[a.name] = i.options.get(a.name)?.value;
  }
  return {
    miembro: i.member,
    guild: i.guild,
    canal: i.channel,
    autor: i.user,
    args,
    latencia: Math.round(cliente.ws.ping),
    invitar,
    responder: (cuerpo) => i.editReply(cuerpo)
  };
}

function contextoPrefijo(msg, def, resto) {
  let tokens = resto.trim().split(/\s+/).filter(Boolean);
  const args = {};

  for (const a of def.args || []) {
    if (a.tipo !== 'miembro') continue;
    const m =
      msg.mentions.members.first() ||
      (tokens.length ? msg.guild.members.cache.get(tokens[0].replace(/\D/g, '')) : null);
    if (!m) return { error: 'Menciona a alguien o pasa su ID.' };
    args[a.nombre] = m;
    tokens = tokens.filter((t) => !t.includes(m.id));
    break;
  }

  for (const a of def.args || []) {
    if (a.tipo === 'miembro') continue;
    const t = tokens.shift();
    if (t === undefined) {
      if (a.requerido) return { error: 'Falta `' + a.nombre + '`.' };
      continue;
    }
    args[a.nombre] = a.tipo === 'entero' ? Number(t.replace(/\D/g, '')) : t;
  }

  return {
    ctx: {
      miembro: msg.member,
      guild: msg.guild,
      canal: msg.channel,
      autor: msg.author,
      args,
      latencia: Math.round(cliente.ws.ping),
      invitar,
      responder: (cuerpo) => msg.reply(cuerpo)
    }
  };
}

async function registrar() {
  try {
    await cliente.application.commands.set([]);
    const g = cliente.guilds.cache.get(guildId);
    const lista = comands.map(defSlash);
    if (g) {
      await g.commands.set(lista);
      log.ok('comandos registrados en ' + g.name);
    } else {
      await cliente.application.commands.set(lista);
      log.warn('gremio no encontrado, comandos globales');
    }
  } catch (e) {
    log.err('comandos: ' + e.message);
  }
}

function arrancar(opciones) {
  const o = opciones || {};
  if (!o.token) return null;
  guildId = o.guild || null;
  if (o.invite) inviteFijo = o.invite;

  cliente = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent
    ],
    partials: [Partials.Channel]
  });

  acciones.conectar(cliente);
  acciones.cargar();

  cliente.once('ready', async () => {
    log.ok('conectado como ' + cliente.user.tag);
    cliente.user.setPresence({ activities: [{ name: 'D.help · darknes hub' }], status: 'online' });
    await registrar();
  });

  cliente.on('error', (e) => log.err('cliente: ' + e.message));
  cliente.on('warn', (t) => log.warn(t));

  cliente.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    const def = buscar(i.commandName);
    if (!def) return;
    try {
      if (!def.rapido) await i.deferReply({ ephemeral: Boolean(def.efimero) });
      else if (def.efimero) await i.deferReply({ ephemeral: true }).catch(() => {});
      log.cmd('/' + def.nombre + ' · ' + i.user.tag);
      await def.ejecutar(contextoSlash(i));
    } catch (e) {
      log.err('/' + def.nombre + ': ' + e.message);
      const texto = 'Falló: ' + recortar(e.message, 1400);
      if (i.deferred) i.editReply({ content: texto }).catch(() => {});
      else i.reply({ content: texto, ephemeral: true }).catch(() => {});
    }
  });

  cliente.on('messageCreate', async (msg) => {
    if (!msg.guild || msg.author.bot) return;

    if (await antispam.revisar(msg)) return;

    const m = msg.content.match(PREFIJO);
    if (!m) return;

    const def = buscar(m[1]);
    if (!def) return msg.reply('No conozco `' + m[1] + '`. Prueba `D.help`.').catch(() => {});

    const p = permiso(def);
    if (p && !msg.member.permissions.has(p)) {
      return msg.reply('Te falta el permiso `' + def.permiso + '`.').catch(() => {});
    }

    const r = contextoPrefijo(msg, def, m[2]);
    if (r.error) return msg.reply(r.error).catch(() => {});

    try {
      log.cmd('D.' + def.nombre + ' · ' + msg.author.tag);
      await def.ejecutar(r.ctx);
    } catch (e) {
      log.err('D.' + def.nombre + ': ' + e.message);
      msg.reply('Falló: ' + recortar(e.message, 1400)).catch(() => {});
    }
  });

  cliente.login(o.token).catch((e) => log.err('login: ' + e.message));
  return cliente;
}

module.exports = { arrancar, invitar };