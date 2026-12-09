'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const COLOR = 0x8b5cf6;
const AUTOR = { nombre: 'Darknes Hub', url: 'https://darkness.fadehost.app' };

function base(titulo) {
  const e = new EmbedBuilder()
    .setColor(COLOR)
    .setAuthor(AUTOR)
    .setFooter({ text: 'Darknes Hub · protección y utilidades' })
    .setTimestamp();
  if (titulo) e.setTitle(titulo);
  return e;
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

function boton(etiqueta, url) {
  if (!urlOk(url)) return null;
  return new ActionRowBuilder().addComponents(
    new ButtonBuilder().setLabel(etiqueta).setStyle(ButtonStyle.Link).setURL(url)
  );
}

function botones(url) {
  const b = boton('Abrir enlace', url);
  return b ? [b] : [];
}

function duracion(texto) {
  const t = String(texto || '').trim().toLowerCase();
  const m = t.match(/^(\d{1,4})\s*([smhd])$/);
  if (!m) return null;
  const factor = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[m[2]];
  const ms = Number(m[1]) * factor;
  if (ms < 5000 || ms > 400 * 86400000) return null;
  return ms;
}

function embed(titulo, campos, color) {
  const e = base(titulo).setColor(color || COLOR);
  for (const c of campos || []) e.addFields({ name: c[0], value: c[1], inline: c[2] !== false });
  return e;
}

function listaComandos(defs, conPermiso) {
  const visibles = defs.filter((d) => !d.oculto || conPermiso);
  const bloques = visibles.map((d) => {
    const args = (d.args || []).map((a) => (a.requerido ? '<' + a.nombre + '>' : '[' + a.nombre + ']')).join(' ');
    return '`D.' + d.nombre + (args ? ' ' + args : '') + '`\n' + d.descripcion;
  });
  return bloques.join('\n\n');
}

function esperar(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

module.exports = { base, recortar, urlOk, boton, botones, duracion, embed, listaComandos, esperar, COLOR };