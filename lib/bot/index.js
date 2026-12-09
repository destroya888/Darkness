'use strict';

const {
  Client,
  GatewayIntentBits,
  Partials,
  PermissionFlagsBits,
  MessageFlags
} = require('discord.js');

const log = require('../log');
const acciones = require('./acciones');
const antispam = require('./antispam');
const comands = require('./comands');
const { recortar } = require('./util');

const PREFIJO = /^d\.\s*([a-záéíóúñ]+)\s*([\s\S]*)$/i;

const lista = Array.isArray(comands) ? comands : [];
const DUENOS = comands.DUENOS || [];

let cliente = null;
let guildId = null;
let inviteFijo = 'https://discord.gg/ykHwgmQnD';

function buscar(nombre) {
  const n = String(nombre).toLowerCase();
  return lista.find((c) => c.nombre === n || (c.alias || []).includes(n)) || null;
}

function permiso(def) {
  return def.permiso ? PermissionFlagsBits[def.permiso] : null;
}

function esDueno(usuario) {
  return Boolean(
    usuario &&
      (DUENOS.includes(usuario.id) || (usuario.username && DUENOS.includes(usuario.username.toLowerCase())))
  );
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
  // el raid va sin candado: se controla en tiempo de ejecución para que el dueño
  // lo vea aunque esté de invitado en otro servidor
  if (p && def.nombre !== 'raid') d.default_member_permissions = String(p);
  return d;
}

const cuerpo = () => lista.map(defSlash);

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

function base(usuario) {
  return {
    autor: usuario,
    esDueno: esDueno(usuario),
    latencia: Math.round(cliente.ws.ping),
    invitar,
    cliente
  };
}

function responderDe(i) {
  return async (cuerpo2) => {
    try {
      return await i.editReply(cuerpo2);
    } catch (e) {
      return i.followUp(cuerpo2).catch(() => {});
    }
  };
}

function contextoSlash(i) {
  const args = {};
  for (const a of i.options.data) {
    if (a.type === 6) args[a.name] = i.options.getMember(a.name) || i.options.getUser(a.name);
    else args[a.name] = i.options.get(a.name)?.value;
  }
  return Object.assign(base(i.user), {
    miembro: i.member,
    guild: i.guild,
    canal: i.channel,
    args,
    responder: responderDe(i)
  });
}

function contextoPrefijo(msg, def, resto) {
  let tokens = resto.trim().split(/\s+/).filter(Boolean);
  const args = {};

  for (const a of def.args || []) {
    if (a.tipo !== 'miembro') continue;
    const m =
      msg.mentions.members.first() ||
      (tokens.length ? msg.guild.members.cache.get(tokens[0].replace(/\D/g, '')) : null);
    if (!m) {
      if (a.requerido) return { error: 'Necesito que menciones a alguien o pases su ID.' };
      continue;
    }
    args[a.nombre] = m;
    tokens = tokens.filter((t) => !t.includes(m.id));
    break;
  }

  for (const a of def.args || []) {
    if (a.tipo === 'miembro') continue;
    const t = tokens.shift();
    if (t === undefined) {
      if (a.requerido) return { error: 'Me falta `' + a.nombre + '` para poder hacerlo.' };
      continue;
    }
    args[a.nombre] = a.tipo === 'entero' ? Number(t.replace(/\D/g, '')) : t;
  }

  return {
    ctx: Object.assign(base(msg.author), {
      miembro: msg.member,
      guild: msg.guild,
      canal: msg.channel,
      args,
      responder: (cuerpo2) => msg.reply(cuerpo2)
    })
  };
}

async function registrar() {
  try {
    await cliente.application.commands.set(cuerpo());
    log.ok('comandos globales publicados');

    const g = cliente.guilds.cache.get(guildId);
    if (g) {
      await g.commands.set(cuerpo());
      log.ok('copia instantánea en ' + g.name);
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
  comands.fijarCliente(cliente.user ? cliente.user.id : null);

  cliente.once('ready', async () => {
    comands.fijarCliente(cliente.user.id);
    log.ok('conectado como ' + cliente.user.tag);
    cliente.user.setPresence({ activities: [{ name: 'D.help · darknes hub' }], status: 'online' });
    await registrar();
  });

  cliente.on('error', (e) => log.err('cliente: ' + e.message));
  cliente.on('warn', (t) => log.warn(t));

  // comandos al instante en cada servidor nuevo, sin esperar la propagación global
  cliente.on('guildCreate', async (g) => {
    try {
      await g.commands.set(cuerpo());
      log.ok('comandos instalados en ' + g.name);
    } catch (e) {
      log.warn('instalación en ' + g.name + ': ' + e.message);
    }
  });

  cliente.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;

    const def = buscar(i.commandName);
    if (!def) return;

    if (def.nombre === 'raid' && !esDueno(i.user)) {
      return i.reply({ content: 'El raid está reservado al dueño del hub.', flags: MessageFlags.Ephemeral });
    }

    try {
      await i.deferReply(def.efimero ? { flags: MessageFlags.Ephemeral } : {});
    } catch (e) {
      log.warn('/' + def.nombre + ' defer: ' + e.message);
      return;
    }

    try {
      log.cmd('/' + def.nombre + ' · ' + i.user.tag);
      await def.ejecutar(contextoSlash(i));
    } catch (e) {
      log.err('/' + def.nombre + ': ' + e.message);
      const texto = 'Algo falló: ' + recortar(e.message, 1400);
      i.editReply({ content: texto }).catch(() => {
        i.followUp({ content: texto, flags: MessageFlags.Ephemeral }).catch(() => {});
      });
    }
  });

  cliente.on('messageCreate', async (msg) => {
    if (!msg.guild || msg.author.bot) return;

    if (await antispam.revisar(msg)) return;

    const m = msg.content.match(PREFIJO);
    if (!m) return;

    const def = buscar(m[1]);
    if (!def) return msg.reply('Ese comando no existe, crack. Prueba `D.help`.').catch(() => {});

    if (def.nombre === 'raid' && !esDueno(msg.author)) {
      return msg.reply('El raid está reservado al dueño del hub.').catch(() => {});
    }

    const p = permiso(def);
    if (p && !msg.member.permissions.has(p)) {
      return msg.reply('Te falta el permiso `' + def.permiso + '` para eso.').catch(() => {});
    }

    const r = contextoPrefijo(msg, def, m[2]);
    if (r.error) return msg.reply(r.error).catch(() => {});

    try {
      log.cmd('D.' + def.nombre + ' · ' + msg.author.tag);
      await def.ejecutar(r.ctx);
    } catch (e) {
      log.err('D.' + def.nombre + ': ' + e.message);
      msg.reply('Algo falló: ' + recortar(e.message, 1400)).catch(() => {});
    }
  });

  cliente.login(o.token).catch((e) => log.err('login: ' + e.message));
  return cliente;
}

module.exports = { arrancar, invitar };