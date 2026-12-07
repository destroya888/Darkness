'use strict';

const $ = s => document.querySelector(s);
const toastEl = $('#toast');
let timer = null;

function toast(text) {
  if (!toastEl) return;
  toastEl.textContent = text;
  toastEl.classList.add('on');
  clearTimeout(timer);
  timer = setTimeout(() => toastEl.classList.remove('on'), 2200);
}

async function copy(text, ok) {
  try {
    await navigator.clipboard.writeText(text);
    toast(ok || 'Copiado');
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
    toast(ok || 'Copiado');
  }
}

const burger = $('#burger');
const drawer = $('#drawer');
const scrim = $('#scrim');

function drawerToggle(open) {
  if (!burger || !drawer) return;
  const on = open === undefined ? !drawer.classList.contains('on') : open;
  drawer.classList.toggle('on', on);
  burger.classList.toggle('on', on);
  burger.setAttribute('aria-expanded', String(on));
  drawer.setAttribute('aria-hidden', String(!on));
  if (scrim) scrim.hidden = !on;
}

if (burger) burger.addEventListener('click', () => drawerToggle());
if (scrim) scrim.addEventListener('click', () => drawerToggle(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') drawerToggle(false);
});

document.querySelectorAll('[data-snippet]').forEach(btn => {
  btn.addEventListener('click', () => copy(btn.getAttribute('data-snippet'), 'Fragmento copiado'));
});

window.addEventListener('DOMContentLoaded', () => {
  import('/assets/ads.js').catch(() => {});
});