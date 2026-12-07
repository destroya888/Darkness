'use strict';
const { layout, esc } = require('./layout');

function page({ invite, estado, tag }) {
  const body = `
<section class="hero discord-hero">
  <div class="hero-copy">
    <p class="kicker">Comunidad</p>
    <h1>Entra al <span>Discord</span></h1>
    <p class="lead">Scripts completos, soporte y avisos. El bot genera un invite de un solo uso cada vez que pulsas el boton.</p>
    <div class="row">
      <a class="btn discord" id="entrar" href="${esc(invite)}" target="_blank" rel="noopener">Pedir invite nuevo</a>
      <button class="btn ghost" type="button" id="copiarInvite">Copiar</button>
    </div>
    <pre class="salida" id="invite">${esc(invite)}</pre>
    <p class="hint">Estado del bot: <b>${esc(estado)}</b>${tag ? ' · ' + esc(tag) : ''}. Si el bot esta caido, el boton usa el invite fijo.</p>
  </div>
</section>

<section class="grid-cards">
  <article class="card"><h3>Scripts publicados</h3><p>Los enlaces con proteccion se reparten primero aqui.</p></article>
  <article class="card"><h3>Soporte</h3><p>Reportes de errores y ayuda con el revisor del hub.</p></article>
  <article class="card"><h3>Avisos</h3><p>Nuevas herramientas y cambios del sistema, sin spam.</p></article>
</section>`;

  return layout({ title: 'Discord', active: '/discord', body, scripts: 'discord' });
}

module.exports = { page };