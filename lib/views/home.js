'use strict';
const { layout } = require('./layout');

const AURA = 'https://i.pinimg.com/474x/bc/41/5d/bc415d476f0a937477f9c1dc673307a5.jpg';

const FEATURES = [
  { icon: 'shield', title: 'Enlaces que no se leen', text: 'El enlace responde distinto a Delta y al navegador. Si lo abres en Chrome ves el muro; si lo ejecuta Delta, corre.' },
  { icon: 'scan', title: 'Revisor crítico', text: 'Parsea bloques, `then`, `until` y revisa el menú por dentro: Parent, ResetOnSpawn, AnchorPoint, Connect y yield.' },
  { icon: 'mask', title: 'Ofuscador propio', text: 'Minifica, codifica cada cadena en bytes y deja el archivo inservible para copiar y pegar a mano.' },
  { icon: 'undo', title: 'Desofuscador', text: 'Reindenta, decodifica escapes y reconstruye cadenas para que puedas auditar lo que te pasen.' }
];

const ICONS = {
  shield: '<path d="M12 2 4 6v6c0 5 3.4 8.6 8 10 4.6-1.4 8-5 8-10V6l-8-4Z"/>',
  scan: '<path d="M4 8V5a1 1 0 0 1 1-1h3M20 8V5a1 1 0 0 0-1-1h-3M4 16v3a1 1 0 0 0 1 1h3M20 16v3a1 1 0 0 1-1 1h-3"/><path d="M4 12h16"/>',
  mask: '<path d="M3 12c3-5 6-7 9-7s6 2 9 7c-3 5-6 7-9 7s-6-2-9-7Z"/><circle cx="9" cy="12" r="1.4"/><circle cx="15" cy="12" r="1.4"/>',
  undo: '<path d="M4 10h9a5 5 0 0 1 0 10H8"/><path d="m8 6-4 4 4 4"/>'
};

function page() {
  const cards = FEATURES.map(f => `<article class="card">
    <svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[f.icon]}</svg>
    <h3>${f.title}</h3>
    <p>${f.text}</p>
  </article>`).join('');

  const body = `
<section class="hero">
  <div class="hero-art">
    <img src="${AURA}" alt="Aura de Darknes Hub">
    <span class="hero-tag">Proteccion activa</span>
  </div>
  <div class="hero-copy">
    <p class="kicker">Delta · Roblox · sin cuentas</p>
    <h1>Darknes<span>Hub</span></h1>
    <p class="lead">El taller donde tu script deja de ser gratis para cualquiera. Revisas, ofuscas y compartes con un enlace que solo los ejecutores saben leer.</p>
    <div class="row">
      <a class="btn primary" href="/scripts">Abrir Scripts</a>
      <a class="btn ghost" href="/herramientas">Herramientas</a>
    </div>
    <ul class="stats">
      <li><b>200 KB</b><span>por script</span></li>
      <li><b>0</b><span>líneas máx.</span></li>
      <li><b>HMAC</b><span>firma</span></li>
    </ul>
  </div>
</section>

<section class="band">
  <p class="kicker">Comunidad</p>
  <h2>Entra al Discord</h2>
  <p class="lead">Scripts completos, soporte y el bot que te genera un invite de un solo uso al instante.</p>
  <a class="btn discord" href="/discord">Pedir enlace</a>
</section>

<section class="grid-cards">${cards}</section>

<section class="steps">
  <p class="kicker">Tres pasos</p>
  <h2>De archivo a enlace sellado</h2>
  <ol>
    <li><b>Sube</b><span>Arrastra el .lua al editor de Scripts.</span></li>
    <li><b>Corrige</b><span>El revisor agrupa los fallos repetidos y te da el arreglo.</span></li>
    <li><b>Copia</b><span>Pulsas publicar y copias la página generada. Esa es tu URL.</span></li>
  </ol>
</section>`;

  return layout({ title: 'Inicio', active: '/', body });
}

module.exports = { page };