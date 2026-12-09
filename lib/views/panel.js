'use strict';
const { layout, esc } = require('./layout');

function fecha(t) {
  if (!t) return '—';
  try {
    return new Date(t).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
  } catch (e) {
    return '—';
  }
}

function tamano(n) {
  const kb = Number(n || 0) / 1024;
  return kb < 1 ? Math.round(Number(n || 0)) + ' B' : kb.toFixed(1) + ' KB';
}

function fila(item) {
  const uso = item.max ? item.uses + ' / ' + item.max : String(item.uses);
  return `<article class="panel">
    <div class="panel-head">
      <div>
        <p class="kicker">${esc(item.name)}</p>
        <h2 class="h2">${esc(item.id)}</h2>
      </div>
      <span class="kb">${tamano(item.peso)}</span>
    </div>
    <pre class="salida">${esc(item.url)}</pre>
    <div class="chips">
      <span class="chip info">usos ${esc(uso)}</span>
      <span class="chip ${item.exp ? 'warn' : 'ok'}">${item.exp ? 'caduca ' + esc(fecha(item.exp)) : 'sin caducidad'}</span>
      <span class="chip">${esc(fecha(item.created))}</span>
    </div>
    <div class="row">
      <button class="btn primary small" type="button" data-copiar="${esc(item.url)}">Copiar enlace</button>
      <a class="btn ghost small" href="${esc(item.url)}" target="_blank" rel="noopener">Abrir</a>
      <a class="btn ghost small" href="${esc(item.urlRaw)}" target="_blank" rel="noopener">Ver código</a>
      <form method="post" action="/panel/borrar">
        <input type="hidden" name="id" value="${esc(item.id)}">
        <button class="btn ghost small" type="submit">Borrar</button>
      </form>
    </div>
  </article>`;
}

function entrada({ error }) {
  const body = `
<section class="panel">
  <div class="panel-head">
    <div><p class="kicker">Privado</p><h1 class="h2">Panel de enlaces</h1></div>
  </div>
  <p class="hint">Aquí se listan todos los enlaces publicados. Necesitas la contraseña.</p>
  ${error ? '<p class="alerta">' + esc(error) + '</p>' : ''}
  <form method="post" action="/panel">
    <label class="campo"><span>Contraseña</span>
      <input type="password" name="clave" autocomplete="current-password" autofocus required>
    </label>
    <button class="btn primary wide" type="submit">Entrar</button>
  </form>
</section>`;
  return layout({ title: 'Panel', active: '/panel', body });
}

function listado({ lista, site }) {
  const total = lista.length;
  const usos = lista.reduce((a, i) => a + (i.uses || 0), 0);
  const peso = lista.reduce((a, i) => a + (i.peso || 0), 0);

  const body = `
<section class="panel">
  <div class="panel-head">
    <div><p class="kicker">Administración</p><h1 class="h2">Todos los enlaces</h1></div>
    <span class="kb">${total}</span>
  </div>
  <p class="hint">${site}</p>
  <div class="chips">
    <span class="chip info">${total} enlaces</span>
    <span class="chip warn">${usos} usos</span>
    <span class="chip">${tamano(peso)}</span>
  </div>
  <div class="row">
    <a class="btn ghost small" href="/panel?salir=1">Salir</a>
    <a class="btn ghost small" href="/scripts">Publicar otro</a>
  </div>
</section>

${total ? lista.map(fila).join('') : '<section class="panel"><p class="vacio">Todavía no hay ningún enlace publicado.</p></section>'}`;

  return layout({ title: 'Panel', active: '/panel', body, scripts: 'panel' });
}

module.exports = { entrada, listado };