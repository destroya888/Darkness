'use strict';

const UA = 'DarknesHub/1.0';

const TIPOS = {
  abrazo: { ruta: 'hug', emoji: '🤗', frase: 'le dio un abrazo a' },
  beso: { ruta: 'kiss', emoji: '😘', frase: 'le dio un beso a' },
  caricia: { ruta: 'pat', emoji: '🥰', frase: 'le acarició la cabeza a' },
  cachetada: { ruta: 'slap', emoji: '👋', frase: 'le dio una cachetada a' },
  choque: { ruta: 'poke', emoji: '👉', frase: 'le picó a' },
  sonrojo: { ruta: 'cuddle', emoji: '💜', frase: 'se acurrucó con' },
  patada: { ruta: 'kick', emoji: '🦵', frase: 'le dio una patada a' }
};

function clave(texto) {
  const t = String(texto || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (TIPOS[t]) return t;
  for (const k of Object.keys(TIPOS)) {
    if (TIPOS[k].ruta === t) return k;
  }
  return null;
}

async function imagen(tipo) {
  const def = TIPOS[tipo];
  if (!def) return null;
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 8000);
  try {
    const r = await fetch('https://nekos.best/api/v2/' + def.ruta, {
      headers: { 'user-agent': UA, accept: 'application/json' },
      signal: ctl.signal
    });
    if (!r.ok) return null;
    const j = await r.json();
    const primero = j && j.results && j.results[0];
    if (!primero) return null;
    return { url: primero.url, artista: primero.artist_name || null, fuente: primero.source_url || null };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(t);
  }
}

module.exports = { TIPOS, clave, imagen };