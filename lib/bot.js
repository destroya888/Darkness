'use strict';

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle
} = require('discord.js');

const delta = require('./delta');

let cliente = null;
let guildId = null;
let inviteFijo = 'https://discord.gg/ykHwgmQnD';
const frios = new Map();

const COMANDOS = [
  {
    name: 'key',
    description: 'Resuelve un enlace de llaves de Delta y te devuelve la llave.',
    options: [
      { name: 'enlace', description: 'Enlace del sistema de llaves de Delta', type: 3, required: true }
    ]
  },
  {
    name: 'llave',
    description: 'Igual que /key.',
    options: [
      { name: 'enlace', description: 'Enlace del sistema de llaves de Delta', type: 3, required: true }
    ]
  },
  { name: 'invite', description: 'Genera un invite de un solo uso al Discord.' },
  { name: 'ping', description: 'Estado del bot.' }
];

function embedBase() {
  return new EmbedBuilder().setColor(0x7c3aed).setFooter({ text: 'Darknes Hub · llaves Delta' });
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

async function invitar(usos) {
  if (!cliente || !cliente.isReady() || !guildId) return null;
  try {
    const g = await cliente.guilds.fetch(guildId);
    const yo = g.members.me;
    const canal = g.channels.cache.find(
      (c) => c.type === 0 && c.permissionsFor(yo) && c.permissionsFor(yo).has('CreateInstantInvite')
    );
    if (!canal) return null;
    const inv = await canal.createInvite({
      maxAge: 3600,
      maxUses: usos || 1,
      unique: true,
      reason: 'Darknes Hub'
    });
    return inv.url;
  } catch (e) {
    console.log('[bot] invite: ' + e.message);
    return null;
  }
}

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
      embeds: [
        embedBase()
          .setColor(0xe33b57)
          .setTitle('Enlace inválido')
          .setDescription(recortar(r.motivo || 'No se pudo leer el enlace.', 900))
      ]
    });
  }

  const botones = componentes(r.url);
  const largo = !urlOk(r.url);

  if (r.clave) {
    const e = embedBase()
      .setTitle('Llave de Delta')
      .setDescription('Copia la llave y pégala en Delta.\n\n```\n' + recortar(r.clave, 900) + '\n```')
      .addFields(
        { name: 'Servidor', value: '`' + recortar(r.host, 200) + '`', inline: true },
        { name: 'Uso', value: 'Una sola vez', inline: true }
      );

    if (largo) e.addFields({ name: 'Enlace final', value: recortar(r.url, 1000) });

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
  return i.editReply({
    embeds: [
      embedBase()
        .setTitle('Tu invite')
        .setDescription(url + '\n\nUn solo uso, caduca en una hora.')
    ]
  });
}

async function registrar() {
  try {
    await cliente.application.commands.set([]);
    const g = cliente.guilds.cache.get(guildId);
    if (g) {
      await g.commands.set(COMANDOS);
      console.log('[bot] comandos registrados');
    } else {
      await cliente.application.commands.set(COMANDOS);
      console.log('[bot] comandos globales registrados');
    }
  } catch (e) {
    console.log('[bot] comandos: ' + e.message);
  }
}

function arrancar(opciones) {
  const o = opciones || {};
  if (!o.token) return null;
  guildId = o.guild || null;
  if (o.invite) inviteFijo = o.invite;

  cliente = new Client({ intents: [GatewayIntentBits.Guilds] });

  cliente.once('ready', async () => {
    console.log('[bot] conectado como ' + cliente.user.tag);
    await registrar();
  });

  cliente.on('error', (e) => console.log('[bot] ' + e.message));

  cliente.on('interactionCreate', async (i) => {
    if (!i.isChatInputCommand()) return;
    try {
      if (i.commandName === 'key' || i.commandName === 'llave') return await comandoKey(i);
      if (i.commandName === 'invite') return await comandoInvite(i);
      if (i.commandName === 'ping') {
        return i.reply({
          embeds: [embedBase().setTitle('En línea').setDescription('Latencia: ' + Math.round(cliente.ws.ping) + ' ms')],
          ephemeral: true
        });
      }
    } catch (e) {
      console.log('[bot] comando: ' + e.message);
      const texto = 'Falló: ' + recortar(e.message, 1500);
      if (i.deferred) i.editReply({ content: texto }).catch(() => {});
      else i.reply({ content: texto, ephemeral: true }).catch(() => {});
    }
  });

  cliente.login(o.token).catch((e) => console.log('[bot] login: ' + e.message));
  return cliente;
}

module.exports = { arrancar, invitar };