'use strict';

const FALLBACK = process.env.DISCORD_INVITE || 'https://discord.gg/ykHwgmQnD';
const SID = process.env.SID || '1571016148332453890';

let client = null;
let ready = false;
let last = { url: FALLBACK, at: 0 };
let tag = null;

function boot() {
  const token = process.env.DH;
  if (!token) return console.log('Discord: sin token DH, se usa el invite fijo');
  let discord;
  try {
    discord = require('discord.js');
  } catch (e) {
    return console.warn('Discord: discord.js no instalado');
  }
  client = new discord.Client({
    intents: [discord.GatewayIntentBits.Guilds],
    allowedMentions: { parse: [] }
  });
  client.once('ready', () => {
    ready = true;
    tag = client.user.tag;
    const guild = client.guilds.cache.get(SID);
    console.log('Discord conectado como ' + tag + (guild ? ' en ' + guild.name : ' (sin acceso al servidor ' + SID + ')'));
  });
  client.on('error', err => console.warn('Discord error: ' + err.message));
  client.login(token).catch(err => console.warn('Discord login: ' + err.message));
}

function canal() {
  if (!ready || !client) return null;
  const guild = client.guilds.cache.get(SID);
  if (!guild) return null;
  const fijo = process.env.DH_CANAL;
  if (fijo) {
    const forzado = guild.channels.cache.get(fijo);
    if (forzado) return forzado;
  }
  const yo = guild.members.me;
  if (!yo) return null;
  return guild.channels.cache.find(ch => {
    if (ch.type !== 0) return false;
    const permisos = ch.permissionsFor(yo);
    return permisos && permisos.has('CreateInstantInvite');
  }) || null;
}

async function invite() {
  if (Date.now() - last.at < 45000) return last.url;
  const c = canal();
  if (!c) return FALLBACK;
  try {
    const hecho = await c.createInvite({ maxAge: 3600, maxUses: 3, unique: true, reason: 'Darknes Hub' });
    last = { url: 'https://discord.gg/' + hecho.code, at: Date.now() };
    return last.url;
  } catch (e) {
    return FALLBACK;
  }
}

function status() {
  if (!process.env.DH) return { estado: 'sin token', tag: null, servidor: false };
  if (!ready) return { estado: 'conectando', tag: null, servidor: false };
  return { estado: 'en linea', tag, servidor: !!(client && client.guilds.cache.get(SID)) };
}

module.exports = { boot, invite, status, FALLBACK, SID };