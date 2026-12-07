'use strict';

const FALLBACK = process.env.DISCORD_INVITE || 'https://discord.gg/ykHwgmQnD';

let client = null;
let ready = false;
let last = { url: FALLBACK, at: 0 };
let tag = null;

function boot() {
  const token = process.env.DH;
  if (!token) return console.log('Discord: sin token DH, se usara el invite fijo');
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
    console.log('Discord conectado como ' + tag);
  });
  client.on('error', err => console.warn('Discord error: ' + err.message));
  client.login(token).catch(err => console.warn('Discord login: ' + err.message));
}

function canal() {
  if (!ready || !client) return null;
  const fijo = process.env.DH_CANAL;
  if (fijo) {
    const c = client.channels.cache.get(fijo);
    if (c) return c;
  }
  for (const guild of client.guilds.cache.values()) {
    const c = guild.channels.cache.find(ch => ch.type === 0 && ch.permissionsFor(guild.members.me).has('CreateInstantInvite'));
    if (c) return c;
  }
  return null;
}

async function invite() {
  if (Date.now() - last.at < 45000) return last.url;
  const c = canal();
  if (!c) return FALLBACK;
  try {
    const made = await c.createInvite({ maxAge: 3600, maxUses: 3, unique: true, reason: 'Darknes Hub' });
    last = { url: 'https://discord.gg/' + made.code, at: Date.now() };
    return last.url;
  } catch (e) {
    return FALLBACK;
  }
}

function status() {
  if (!process.env.DH) return { estado: 'sin token', tag: null };
  if (!ready) return { estado: 'conectando', tag: null };
  return { estado: 'en linea', tag };
}

module.exports = { boot, invite, status, FALLBACK };