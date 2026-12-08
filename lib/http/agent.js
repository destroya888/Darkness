'use strict';

const EXEC = /roblox|delta|wininet|luau|codex|arceus|wave|fluxus|hydrogen|solara|xeno|trigon|swift|evon|atom|macsploit|potassium|synapse|krnl|exploit/i;

function isBrowser(req) {
  const h = req.headers;
  const ua = h['user-agent'] || '';
  if (EXEC.test(ua)) return false;
  if (h['sec-fetch-mode'] === 'navigate') return true;
  if (h['sec-fetch-dest'] === 'document') return true;
  if (/text\/html/i.test(h['accept'] || '')) return true;
  if (!ua) return true;
  return /mozilla|chrome|crios|safari|firefox|edg\/|opr\//i.test(ua);
}

module.exports = { isBrowser };