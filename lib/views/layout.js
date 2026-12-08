'use strict';

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

const NAV = [
  { href: '/', label: 'Inicio' },
  { href: '/scripts', label: 'Scripts' },
  { href: '/herramientas', label: 'Herramientas' },
  { href: '/discord', label: 'Discord' }
];

function layout({ title, active, body, scripts }) {
  const links = NAV.map(item => '<a class="drawer-link' + (active === item.href ? ' on' : '') + '" href="' + item.href + '">' + item.label + '</a>').join('');
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#07060c">
<meta name="description" content="Darknes Hub: editor, analizador, ofuscador y enlaces protegidos para scripts de Delta.">
<title>${esc(title)} · Darknes Hub</title>
<link rel="stylesheet" href="/css/base.css?v=5">
<link rel="stylesheet" href="/css/components.css?v=5">
<link rel="stylesheet" href="/css/pages.css?v=5">
</head>
<body>
<div class="gif"></div>
<div class="aura"></div>
<div class="fog fog-a"></div>
<div class="fog fog-b"></div>
<div class="grain"></div>

<header class="topbar">
  <button class="burger" id="burger" aria-label="Abrir menu" aria-expanded="false">
    <span></span><span></span><span></span>
  </button>
  <a class="brand" href="/">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 6v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6l-8-4Z"/><path d="m9 12 2 2 4-4" class="tick"/></svg>
    <span>Darknes<b>Hub</b></span>
  </a>
  <a class="mini-cta" href="/discord">Discord</a>
</header>

<nav class="drawer" id="drawer" aria-hidden="true">
  <div class="drawer-head">Navegacion</div>
  ${links}
  <div class="drawer-foot">Darknes Hub<br><span>Protege tu trabajo</span></div>
</nav>
<div class="scrim" id="scrim" hidden></div>

<main class="page">${body}</main>

<footer class="foot">
  <p>Darknes Hub · scripts protegidos para Delta</p>
  <a href="/discord">discord.gg/ykHwgmQnD</a>
</footer>

<div class="toast" id="toast" role="status" aria-live="polite"></div>
<div class="ad-slot" id="ad-slot" hidden></div>

<script src="/js/app.js?v=5" defer></script>
${scripts ? '<script src="/js/' + scripts + '.js?v=5" defer></script>' : ''}
</body>
</html>`;
}

module.exports = { layout, esc };