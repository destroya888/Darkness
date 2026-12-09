'use strict';

const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits
} = require('discord.js');

const delta = require('./delta');
const log = require('./log');

const PREFIJO = /^d\.\s*([a-záéíóúñ]+)\s*([\s\S]*)$/i;

let cliente = null;
let guildId = null;
let inviteFijo = 'https://discord.gg/ykHwgmQnD';
const frios = new Map();

const COMANDOS = [
  {
    name: 'key',
    description: 'Resuelve un enlace de llaves de Delta y te devuelve la llave.',
    options: [{ name: 'enlace', description: 'Enlace del sistema de llaves de Delta', type: 3, required: true }]
  },
  { name: 'llave', description: 'Igual que /key.', options: [{ name: 'enlace', description: 'Enlace', type: 3, required: true }] },
  { name: 'invite', description: 'Genera un invite de un solo uso al Discord.' },
  { name: 'ping', description: 'Estado del bot.' },
  { name: 'help', description: 'Lista de comandos.' },
  {
    name: 'ban',
    description: 'Banea a un miembro.',
    defaultMemberPermissions: PermissionFlagsBits.BanMembers,
    options: [
      { name: 'usuario', description: 'Miembro a banear', type: 6, required: true },
      { name: 'razon', description: 'Motivo', type: 3, required: false }
    ]
  },
  {
    name: 'unban',
    description: 'Quita el ban por ID.',
    defaultMemberPermissions: PermissionFlagsBits.BanMembers,
    options: [
      { name: 'id', description: 'ID del usuario', type: 3, required: true },
      { name: 'razon', description: 'Motivo', type: 3, required: false }
    ]
  },
  {
    name: 'kick',
    description: 'Expulsa a un miembro.',
    defaultMemberPermissions: PermissionFlagsBits.KickMembers,
    options: [
      { name: 'usuario', description: 'Miembro a expulsar', type: 6, required: true },
      { name: 'razon', description: 'Motivo', type: 3, required: false }
    ]
  },
  {
    name: 'mute',
    description: 'Silencia a un miembro.',
    defaultMemberPermissions: PermissionFlagsBits.ModerateMembers,
    options: [
      { name: 'usuario', description: 'Miembro a silenciar', type: 6, required: true },
      { name: 'duracion', description: 'Ej: 10m, 2h, 1d', type: 3, required: false },
      { name: 'razon', description: 'Motivo', type: 3, required: false }
    ]
  },
  {
    name: 'unmute',
    description: 'Quita el silencio.',
    defaultMemberPermissions: PermissionFlagsBits.ModerateMembers,
    options: [{ name: 'usuario', description: 'Miembro', type: 6, required: true }]
  },
  {
    name: 'purgue',
    description: 'Borra mensajes (máximo 99).',
    defaultMemberPermissions: PermissionFlagsBits.ManageMessages,
    options: [{ name: 'cantidad', description: '1 a 99', type: 4, required: true, min_value: 1, max_value: 99 }]
  },
  {
    name: 'lock',
    description: 'Bloquea el canal.',
    defaultMemberPermissions: PermissionFlagsBits.ManageChannels,
    options: [{ name: 'canal', description: 'Canal (por defecto el actual)', type: 7, required: false }]
  },
  {
    name: 'unlock',
    description: 'Desbloquea el canal.',
    defaultMemberPermissions: PermissionFlagsBits.ManageChannels,
    options: [{ name: 'canal', description: 'Canal (por defecto el actual)', type: 7, required: false }]
  }
];

function embedBase() {
  return new EmbedBuilder().setColor(0x7c3aed).setFooter({ text: 'Darknes Hub · moderación' });
}

function urlOk(u) {
  try {
    const p = new URL(u);
    return (p.protocol === 'http:' || p.protocol === 'https:') && u.length <= 512;
  } catch (e) {
    return false;
  }
}

function recortar(t, n) {
  const s = String(t || '');
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function componentes(url) {
  if (!urlOk(url)) return [];
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Abrir enlace').setStyle(ButtonStyle.Link).setURL(url)
    )
  ];
}

function duracion(texto) {
  const t = String(texto || '').trim().toLowerCase();
  const m = t.match(/^(\d{1,3})\s*([smhd])?$/);
  if (!m) return null;
  const n = Number(m[1]);
  const unidad = m[2] || 'm';
  const factor = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[unidad];
  const ms = n * factor;
  if (ms < 5000 || ms > 28 * 86400000) return null;
  return ms;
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

/* ---------- moderación ---------- */

function jerarquia(miembro, objetivo) {
  if (!objetivo) return 'No encontré a ese miembro.';
  if (objetivo.id === miembro.guild.ownerId) return 'Ese es el dueño del servidor.';
  if (objetivo.id === cliente.user.id) return 'Ese soy yo.';
  if (objetivo.roles.highest.position >= miembro.roles.highest.position) {
    return 'Su rol está igual o por encima del tuyo.';
  }
  return null;
}

async function banear(miembro, objetivo, razon) {
  const mal = jerarquia(miembro, objetivo);
  if (mal) return mal;
  try {
    await objetivo.send(
      'Fuiste baneado de **' + miembro.guild.name + '**' + (razon ? '\nMotivo: ' + razon : '')
    ).catch(() => {});
    await objetivo.ban({ reason: razon || 'Sin motivo', deleteMessageSeconds: 604800 });
    return null;
  } catch (e) {
    return e.message;
  }
}

async function expulsar(miembro, objetivo, razon) {
  const mal = jerarquia(miembro, objetivo);
  if (mal) return mal;
  try {
    await objetivo.send(
      'Fuiste expulsado de **' + miembro.guild.name + '**' + (razon ? '\nMotivo: ' + razon : '')
    ).catch(() => {});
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
    const borrados = await canal.bulkDelete(n, true);
    return { ok: borrados.size };
  } catch (e) {
    return { error: e.message };
  }
}

async function bloquear(canal, estado) {
  try {
    await canal.permissionOverwrites.edit(canal.guild.roles.everyone, {
      SendMessages: estado ? false : null
    });
    return null;
  } catch (e) {
    return e.message;
  }
}

function embedAccion(titulo, campos, color) {
  const e = embedBase().setColor(color || 0x7c3aed).setTitle(titulo);
  for (const c of campos) e.addFields({ name: c[0], value: c[1], inline: c[2] !== false });
  return e;
}

function ayuda() {
  return embedBase()
    .setTitle('Comandos')
    .setDescription(
      'Funcionan igual con `/` y con el prefijo `D.`, en cualquier combinación de mayúsculas.\n\n' +
        '`D.ban @user [razon]` · `D.unban id` · `D.kick @user [razon]`\n' +
        '`D.mute @user 10m [razon]` · `D.unmute @user`\n' +
        '`D.purgue 99` · `D.lock` · `D.unlock`\n' +
        '`D.key enlace` · `D.invite` · `D.ping` · `D.help`'
    );
}

/* ---------- slash ---------- */

async function comandoKey(i) {
  const enlace = i.options.getString('enlace', true);

  const ultimo = frios.get(i.user.id) || 0;
  if (Date.now() - ultimo < 8000) {
    return i.reply({ content: 'Espera unos segundos antes de pedir otra llave.', ephemeral: true });
  }
  frios.set(i.user.id, Date.now());

  await i.deferReply();

  let r;
  try {
    r = await delta.resolver(enlace);
  } catch (e) {
    r = { ok: false, motivo: e.message };
  }

  if (!r.ok) {
    return i.editReply({
      embeds: [embedBase().setColor(0xe33b57).setTitle('Enlace inválido').setDescription(recortar(r.motivo || 'No se pudo leer el enlace.', 900))]
    });
  }

  const botones = componentes(r.url);

  if (r.clave) {
    const e = embedBase()
      .setTitle('Llave de Delta')
      .setDescription('Copia la llave y pégala en Delta.\n\n```\n' + recortar(r.clave, 900) + '\n```')
      .addFields(
        { name: 'Servidor', value: '`' + recortar(r.host, 200) + '`', inline: true },
        { name: 'Uso', value: 'Una sola vez', inline: true }
      );
    if (!urlOk(r.url)) e.addFields({ name: 'Enlace final', value: recortar(r.url, 1000) });
    return i.editReply({ embeds: [e], components: botones });
  }

  const e = embedBase()
    .setColor(0xf0aa3c)
    .setTitle('Enlace desbloqueado')
    .setDescription('No pude extraer la llave, pero este es el enlace final. Ábrelo y la verás ahí.')
    .addFields(
      { name: 'Servidor', value: '`' + recortar(r.host, 200) + '`', inline: true },
      { name: 'Enlace final', value: recortar(r.url, 1000) }
    );
  return i.editReply({ embeds: [e], components: botones });
}

async function comandoInvite(i) {
  await i.deferReply({ ephemeral: true });
  const url = (await invitar(1)) || inviteFijo;
  return i.editReply({ embeds: [embedBase().setTitle('Tu invite').setDescription(url + '\n\nUn solo uso, caduca en una hora.')] });
}

async function slash(i) {
  const nombre = i.commandName;
  const miembro = i.member;
  const canal = i.channel;

  if (nombre === 'key' || nombre === 'llave') return comandoKey(i);
  if (nombre === 'invite') return comandoInvite(i);
  if (nombre === 'help') return i.reply({ embeds: [ayuda()] });
  if (nombre === 'ping') {
    return i.reply({ embeds: [embedBase().setTitle('En línea').setDescription('Latencia: ' + Math.round(cliente.ws.ping) + ' ms')], ephemeral: true });
  }

  if (nombre === 'purgue') {
    const r = await purgar(canal, i.options.getInteger('cantidad', true));
    log.cmd('purgue ' + i.options.getInteger('cantidad', true) + ' · ' + i.user.tag);
    if (r.error) return i.reply({ content: 'Falló: ' + r.error, ephemeral: true });
    return i.reply({ embeds: [embedAccion('Mensajes borrados', [['Cantidad', String(r.ok), true], ['Canal', '<#' + canal.id + '>', true]], 0x22d3ee)] });
  }

  if (nombre === 'lock' || nombre === 'unlock') {
    const objetivo = i.options.getChannel('canal') || canal;
    const cerrar = nombre === 'lock';
    const mal = await bloquear(objetivo, cerrar);
    log.cmd(nombre + ' ' + objetivo.name + ' · ' + i.user.tag);
    if (mal) return i.reply({ content: 'Falló: ' + mal, ephemeral: true });
    return i.reply({ embeds: [embedAccion(cerrar ? 'Canal bloqueado' : 'Canal desbloqueado', [['Canal', '<#' + objetivo.id + '>', true], ['Por', '<@' + i.user.id + '>', true]], cerrar ? 0xe33b57 : 0x22c55e)] });
  }

  if (nombre === 'ban' || nombre === 'kick' || nombre === 'mute' || nombre === 'unmute' || nombre === 'unban') {
    await i.deferReply();
  }

  if (nombre === 'ban') {
    const u = i.options.getUser('usuario', true);
    const razon = i.options.getString('razon') || 'Sin motivo';
    const objetivo = await i.guild.members.fetch(u.id).catch(() => null);
    const mal = objetivo ? await banear(miembro, objetivo, razon) : 'Ese usuario no está en el servidor.';
    log.cmd('ban ' + u.tag + ' · ' + i.user.tag);
    if (mal) return i.editReply({ content: 'Falló: ' + mal });
    return i.editReply({ embeds: [embedAccion('Baneado', [['Usuario', '<@' + u.id + '>', true], ['Motivo', razon, false]], 0xe33b57)] });
  }

  if (nombre === 'unban') {
    const id = i.options.getString('id', true).trim();
    try {
      await i.guild.bans.remove(id, i.options.getString('razon') || 'Sin motivo');
      log.cmd('unban ' + id + ' · ' + i.user.tag);
      return i.editReply({ embeds: [embedAccion('Ban retirado', [['ID', '`' + id + '`', true]], 0x22c55e)] });
    } catch (e) {
      return i.editReply({ content: 'Falló: ' + e.message });
    }
  }

  if (nombre === 'kick') {
    const u = i.options.getUser('usuario', true);
    const razon = i.options.getString('razon') || 'Sin motivo';
    const objetivo = await i.guild.members.fetch(u.id).catch(() => null);
    const mal = objetivo ? await expulsar(miembro, objetivo, razon) : 'Ese usuario no está en el servidor.';
    log.cmd('kick ' + u.tag + ' · ' + i.user.tag);
    if (mal) return i.editReply({ content: 'Falló: ' + mal });
    return i.editReply({ embeds: [embedAccion('Expulsado', [['Usuario', '<@' + u.id + '>', true], ['Motivo', razon, false]], 0xf0aa3c)] });
  }

  if (nombre === 'mute') {
    const u = i.options.getUser('usuario', true);
    const ms = duracion(i.options.getString('duracion') || '10m');
    const razon = i.options.getString('razon') || 'Sin motivo';
    if (!ms) return i.editReply({ content: 'Duración inválida. Usa por ejemplo `10m`, `2h` o `1d` (mínimo 5 s, máximo 28 d).' });
    const objetivo = await i.guild.members.fetch(u.id).catch(() => null);
    const mal = objetivo ? await silenciar(miembro, objetivo, ms, razon) : 'Ese usuario no está en el servidor.';
    log.cmd('mute ' + u.tag + ' · ' + i.user.tag);
    if (mal) return i.editReply({ content: 'Falló: ' + mal });
    return i.editReply({ embeds: [embedAccion('Silenciado', [['Usuario', '<@' + u.id + '>', true], ['Duración', Math.round(ms / 60000) + ' min', true], ['Motivo', razon, false]], 0xf0aa3c)] });
  }

  if (nombre === 'unmute') {
    const u = i.options.getUser('usuario', true);
    const objetivo = await i.guild.members.fetch(u.id).catch(() => null);
    const mal = objetivo ? await silenciar(miembro, objetivo, null, 'Sin motivo') : 'Ese usuario no está en el servidor.';
    log.cmd('unmute ' + u.tag + ' · ' + i.user.tag);
    if (mal) return i.editReply({ content: 'Falló: ' + mal });
    return i.editReply({ embeds: [embedAccion('Silencio retirado', [['Usuario', '<@' + u.id + '>', true]], 0x22c55e)] });
  }
}

/* ---------- prefijo ---------- */

function mencionado(msg, resto) {
  if (msg.mentions.members.size) return msg.mentions.members.first();
  const id = (resto.match(/\d{17,20}/) || [])[0];
  return id ? msg.guild.members.cache.get(id) || null : null;
}

async function prefijo(msg, nombre, resto) {
  const miembro = msg.member;
  const canal = msg.channel;
  const limpio = resto.replace(/<@!?\d{17,20}>|\d{17,20}/, '').trim();

  if (nombre === 'help' || nombre === 'ayuda') return msg.reply({ embeds: [ayuda()] });
  if (nombre === 'ping') return msg.reply({ embeds: [embedBase().setTitle('En línea').setDescription('Latencia: ' + Math.round(cliente.ws.ping) + ' ms')] });
  if (nombre === 'invite') {
    const url = (await invitar(1)) || inviteFijo;
    return msg.reply({ embeds: [embedBase().setTitle('Invite').setDescription(url)] });
  }
  if (nombre === 'key' || nombre === 'llave') {
    if (!limpio) return msg.reply('Pasa un enlace: `D.key https://...`');
    const r = await delta.resolver(limpio).catch((e) => ({ ok: false, motivo: e.message }));
    if (!r.ok) return msg.reply({ embeds: [embedBase().setColor(0xe33b57).setTitle('Enlace inválido').setDescription(recortar(r.motivo, 900))] });
    const e = r.clave
      ? embedBase().setTitle('Llave de Delta').setDescription('```\n' + r.clave + '\n```')
      : embedBase().setColor(0xf0aa3c).setTitle('Enlace desbloqueado').setDescription(recortar(r.url, 1000));
    return msg.reply({ embeds: [e], components: componentes(r.url) });
  }

  if (nombre === 'purgue' || nombre === 'purge' || nombre === 'clear') {
    if (!miembro.permissions.has(PermissionFlagsBits.ManageMessages)) return msg.reply('Te falta Gestionar mensajes.');
    const r = await purgar(canal, limpio || 99);
    log.cmd('purgue ' + (limpio || 99) + ' · ' + msg.author.tag);
    if (r.error) return msg.reply('Falló: ' + r.error);
    return msg.reply({ embeds: [embedAccion('Mensajes borrados', [['Cantidad', String(r.ok), true]], 0x22d3ee)] });
  }

  if (nombre === 'lock' || nombre === 'unlock') {
    if (!miembro.permissions.has(PermissionFlagsBits.ManageChannels)) return msg.reply('Te falta Gestionar canales.');
    const cerrar = nombre === 'lock';
    const mal = await bloquear(canal, cerrar);
    log.cmd(nombre + ' ' + canal.name + ' · ' + msg.author.tag);
    if (mal) return msg.reply('Falló: ' + mal);
    return msg.reply({ embeds: [embedAccion(cerrar ? 'Canal bloqueado' : 'Canal desbloqueado', [['Canal', '<#' + canal.id + '>', true]], cerrar ? 0xe33b57 : 0x22c55e)] });
  }

  if (nombre === 'ban' || nombre === 'kick' || nombre === 'mute' || nombre === 'unmute') {
    const objetivo = mencionado(msg, resto);
    if (!objetivo) return msg.reply('Menciona a alguien o pasa su ID.');

    if (nombre === 'ban') {
      if (!miembro.permissions.has(PermissionFlagsBits.BanMembers)) return msg.reply('Te falta Banear miembros.');
      const mal = await banear(miembro, objetivo, limpio || 'Sin motivo');
      log.cmd('ban ' + objetivo.user.tag + ' · ' + msg.author.tag);
      if (mal) return msg.reply('Falló: ' + mal);
      return msg.reply({ embeds: [embedAccion('Baneado', [['Usuario', '<@' + objetivo.id + '>', true], ['Motivo', limpio || 'Sin motivo', false]], 0xe33b57)] });
    }

    if (nombre === 'kick') {
      if (!miembro.permissions.has(PermissionFlagsBits.KickMembers)) return msg.reply('Te falta Expulsar miembros.');
      const mal = await expulsar(miembro, objetivo, limpio || 'Sin motivo');
      log.cmd('kick ' + objetivo.user.tag + ' · ' + msg.author.tag);
      if (mal) return msg.reply('Falló: ' + mal);
      return msg.reply({ embeds: [embedAccion('Expulsado', [['Usuario', '<@' + objetivo.id + '>', true], ['Motivo', limpio || 'Sin motivo', false]], 0xf0aa3c)] });
    }

    if (nombre === 'unmute') {
      if (!miembro.permissions.has(PermissionFlagsBits.ModerateMembers)) return msg.reply('Te falta Moderar miembros.');
      const mal = await silenciar(miembro, objetivo, null, 'Sin motivo');
      log.cmd('unmute ' + objetivo.user.tag + ' · ' + msg.author.tag);
      if (mal) return msg.reply('Falló: ' + mal);
      return msg.reply({ embeds: [embedAccion('Silencio retirado', [['Usuario', '<@' + objetivo.id + '>', true]], 0x22c55e)] });
    }

    if (!miembro.permissions.has(PermissionFlagsBits.ModerateMembers)) return msg.reply('Te falta Moderar miembros.');
    const partes = limpio.split(/\s+/);
    const ms = duracion(partes[0]) || 10 * 60000;
    const razon = (duracion(partes[0]) ? partes.slice(1) : partes).join(' ') || 'Sin motivo';
    const mal = await silenciar(miembro, objetivo, ms, razon);
    log.cmd('mute ' + objetivo.user.tag + ' · ' + msg.author.tag);
    if (mal) return msg.reply('Falló: ' + mal);
    return msg.reply({ embeds: [embedAccion('Silenciado', [['Usuario', '<@' + objetivo.id + '>', true], ['Duración', Math.round(ms / 60000) + ' min', true], ['Motivo', razon, false]], 0xf0aa3c)] });
  }

  if (nombre === 'unban') {
    if (!miembro.permissions.has(PermissionFlagsBits.BanMembers)) return msg.reply('Te falta Banear miembros.');
    const id = (resto.match(/\d{17,20}/) || [])[0];
    if (!id) return msg.reply('Pasa el ID.');
    try {
      await msg.guild.bans.remove(id, 'Sin motivo');
      log.cmd('unban ' + id + ' · ' + msg.author.tag);
      return msg.reply({ embeds: [embedAccion('Ban retirado', [['ID', '`' + id + '`', true]], 0x22c55e)] });
    } catch (e) {
      return msg.reply('Falló: ' + e.message);
    }
  }

  return msg.reply('No conozco `' + nombre + '`. Prueba `D.help`.');
}

/* ---------- arranque ---------- */

async function registrar() {
  try {
    await cliente.application.commands.set([]);
    const g = cliente.guilds.cache.get(guildId);
    if (g) {
      await g.commands.set(COMANDOS);
      log.ok('comandos registrados en ' + g.name);
    } else {
      await cliente.application.commands.set(COMANDOS);
      log.warn('gremio no encontrado, comandos globales registrados');
    }
  } catch (e) {
    log.err('comandos: ' + e.message);
  }
}

function