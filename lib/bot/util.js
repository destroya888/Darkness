'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const COLOR = 0x7c3aed;

function base() {
  return new EmbedBuilder().setColor(COLOR).setFooter({ text: 'Darknes Hub' });
}

function recortar(t, n) {
  const s = String(t == null ? '' : t);
  return s.length > n ? s.slice(0, n - 1) + '…' : s;
}

function urlOk(u) {
  try {
    const p = new URL(u);
    return (p.protocol === 'http:' || p.protocol === 'https:') && u.length <= 512;
  } catch (e) {
    return false;
  }
}

function botones(url) {
  if (!urlOk(url)) return [];
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel('Abrir enlace').setStyle(ButtonStyle.Link).setURL(url)
    )
  ];
}

function duracion(texto) {
  const t = String(texto || '').trim().toLowerCase();
  const m = t.match(/^(\d{1,4})\s*([smhd])$/);
  if (!m) return null;
  const n = Number(m[1]);
  const factor = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
  const ms = n * factor;
  if (ms < 5000 || ms > 400 * 86400000) return null;
  return ms;
}

function embed(titulo, campos, color) {
  const e = base().setColor(color || COLOR).setTitle(titulo);
  for (const c of campos || []) e.addFields({ name: c[0], value: c[1], inline: c[2] !== false });
  return e;
}

function esperar(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = { base, recortar, urlOk, botones, duracion, embed, esperar, COLOR };