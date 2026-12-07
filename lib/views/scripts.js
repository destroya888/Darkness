'use strict';
const { layout, esc } = require('./layout');

function renderReport(report) {
  if (!report || !report.ok) return '';
  const chips = [];
  const errors = report.groups.filter(g => g.severity === 'error').length;
  const warns = report.groups.filter(g => g.severity === 'warn').length;
  const infos = report.groups.filter(g => g.severity === 'info').length;
  if (errors) chips.push('<span class="chip error">' + errors + ' tipos de error</span>');
  if (warns) chips.push('<span class="chip warn">' + warns + ' tipos de aviso</span>');
  if (infos) chips.push('<span class="chip info">' + infos + ' mejoras</span>');
  if (!errors && !warns) chips.push('<span class="chip ok">sin bloqueos</span>');

  const items = report.groups.map(g => {
    const lineas = g.lines.join(', ');
    const veces = g.count > 1 ? '<span class="veces">x' + g.count + '</span>' : '';
    return `<article class="item ${g.severity}">
      <div class="item-top">
        <span class="code">${esc(g.code)}</span>
        ${veces}
        <span class="donde">linea ${esc(lineas)}${g.count > 12 ? '…' : ''}</span>
      </div>
      <p>${esc(g.message)}</p>
      ${g.fix ? '<pre>' + esc(g.fix) + '</pre>' : ''}
    </article>`;
  }).join('');

  const buenas = report.good.map(g => '<p class="buena">' + esc(g) + '</p>').join('');

  return `<section class="panel report" id="reporte">
    <div class="panel-head">
      <div><p class="kicker">Resultado</p><h2>Revisor</h2></div>
      <button class="btn ghost small" type="button" id="copiarErrores">Copiar todo</button>
    </div>
    <div class="score-row">
      <div class="ring" style="--p:${report.score}"><span>${report.score}</span></div>
      <div>
        <b>${esc(report.verdict)}</b>
        <p>Proposito: ${esc(report.purpose.label)}${report.purpose.confidence ? ' (' + report.purpose.confidence + '%)' : ''}</p>
        <p class="meta">${report.stats.lines} lineas · ${report.stats.kb} KB · ${report.stats.functions} funciones · ${report.stats.connections} conexiones</p>
      </div>
    </div>
    <div class="chips">${chips.join('')}</div>
    <div class="items">${items || '<p class="vacio">Sin hallazgos.</p>'}</div>
    ${buenas ? '<div class="buenas">' + buenas + '</div>' : ''}
  </section>`;
}
function page({ code, name, report, error, publicado }) {
  const body = `
<section class="panel">
  <div class="panel-head">
    <div><p class="kicker">Editor</p><h1 class="h2">Scripts</h1></div>
    <span class="kb" id="kb">0 / 200 KB</span>
  </div>

  ${error ? '<p class="alerta">' + esc(error) + '</p>' : ''}

  <form method="post" action="/scripts/analizar" id="forma" enctype="application/x-www-form-urlencoded">
    <label class="drop" for="archivo">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
      <b>Arrastra tu .lua</b>
      <span>o toca para elegirlo</span>
      <input type="file" id="archivo" accept=".lua,.txt" hidden>
    </label>

    <div class="editor">
      <div class="gutter" id="gutter">1</div>
      <textarea id="codigo" name="codigo" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="-- pega aqui tu script">${esc(code || '')}</textarea>
    </div>

    <div class="row">
      <button class="btn primary" type="submit">Analizar</button>
      <button class="btn ghost" type="button" id="ejemplo">Ejemplo con fallos</button>
      <button class="btn ghost" type="button" id="limpiar">Limpiar</button>
    </div>

    <div class="grid2 publicar">
      <label class="campo"><span>Nombre del archivo</span><input name="nombre" id="nombre" maxlength="64" value="${esc(name || '')}" placeholder="mi-menu.lua"></label>
      <label class="campo"><span>Caducidad</span>
        <select name="dias">
          <option value="0">Sin caducidad</option>
          <option value="7">7 dias</option>
          <option value="30" selected>30 dias</option>
          <option value="90">90 dias</option>
        </select>
      </label>
    </div>
    <label class="campo"><span>Usos maximos (0 = ilimitado)</span><input name="usos" type="number" min="0" max="100000" value="0" inputmode="numeric"></label>
    <button class="btn primary wide" type="submit" formaction="/scripts/publicar">Publicar enlace</button>
    <p class="hint">Sin limite de lineas. Tope de 200 KB. Al publicar se ofusca y se firma; la pagina resultante es tu enlace.</p>
  </form>
</section>

${renderReport(report)}

${publicado ? `<section class="panel">
  <p class="kicker">Publicado</p>
  <h2>Tu enlace esta listo</h2>
  <p class="hint">Copialo y compartelo. Delta lo lee; el navegador ve el muro.</p>
  <pre class="salida" id="enlaceFinal">${esc(publicado.url)}</pre>
  <div class="row"><button class="btn primary" type="button" id="copiarEnlace">Copiar enlace</button>
  <a class="btn ghost" href="${esc(publicado.url)}" target="_blank" rel="noopener">Abrir</a></div>
  <pre class="salida" id="loaderFinal">${esc(publicado.loader)}</pre>
  <button class="btn ghost" type="button" id="copiarLoader">Copiar cargador</button>
</section>` : ''}`;

  return layout({ title: 'Scripts', active: '/scripts', body, scripts: 'scripts' });
}

module.exports = { page, renderReport };