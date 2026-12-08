'use strict';

const EXECUTORES = [
  /Delta/i,
  /Roblox\/WinInet/i,
  /Synapse/i,
  /Script[- ]?Ware/i,
  /Krnl/i,
  /Fluxus/i,
  /Hydrogen/i,
  /Arceus[- ]?X/i,
  /Solara/i,
  /Wave/i,
  /AWP/i,
  /Codex/i,
  /Sirius/i,
  /Electron/i,
  /Nihon/i,
  /Vega/i,
  /MacSploit/i,
  /Cryptic/i,
  /Riptide/i,
  /Appleware/i
];

function ua(req) {
  return String((req.headers && req.headers['user-agent']) || '');
}

function esEjecutor(req) {
  const u = ua(req);
  if (!u) return false;
  return EXECUTORES.some((r) => r.test(u));
}

function isBrowser(req) {
  return !esEjecutor(req);
}

module.exports = { ua, esEjecutor, isBrowser, EXECUTORES };