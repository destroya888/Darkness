'use strict';
const { layout, esc } = require('./layout');
const { SNIPPETS } = require('../lua/snippets');

const HERRAMIENTAS = [
  { id: 'ofuscar', title: 'Ofuscador', desc: 'Minifica y codifica cada cadena en bytes. El resultado solo corre, no se lee.', label: 'Ofuscar', max: 200 },
  { id: 'desofuscar', title: 'Desofuscador', desc: 'Reindenta, decodifica escapes y reconstruye cadenas codificadas.', label: 'Desofuscar', max: 200 },
  { id: 'menu', title: 'Generador de menu', desc: 'Crea un ScreenGui correcto, arrastrable, con toggle y limpieza.', label: 'Generar', max: 0 },
  { id: 'marca', title: 'Marca de autoria', desc: 'Inyecta cabecera con tu nombre y Discord para que sepan de quien es.', label: 'Marcar', max: 200 }
];

function salida(out) {
  if (!out) return '';
  return `<div class="panel salida-panel">
    <div class="panel-head"><div><p class="kicker">Salida</p><h2>Resultado</h2></div>
    <button class="btn ghost small" type="button" id="copiarSalida">Copiar</button></div>
    <pre class="salida" id="salida">${esc(out)}</pre>
  </div>`;
}

function page({ activa, code, out, error }) {
  const cards = HERRAMIENTAS.map(h => `<form class="panel tool${activa === h.id ? ' on' : ''}" method="post" action="/herramientas/${h.id}">
    <div class="panel-head"><div><p class="kicker">Herramienta</p><h2>${h.title}</h2></div></div>
    <p class="hint">${h.desc}</p>
    ${h.id === 'menu' ? '<label class="campo"><span>Titulo del menu</span><input name="titulo" maxlength="48" placeholder="Darknes Hub"></label>' : ''}
    ${h.max ? `<textarea class="mini" name="codigo" spellcheck="false" placeholder="Pega el codigo aqui">${esc(activa === h.id ? code || '' : '')}</textarea>` : ''}
    <button class="btn primary" type="submit">${h.label}</button>
  </form>`).join('');

  const snippets = SNIPPETS.map(s => `<details class="snippet">
    <summary>${esc(s.title)}</summary>
    <p>${esc(s.desc)}</p>
    <pre>${esc(s.code)}</pre>
    <button class="btn ghost small" type="button" data-snippet="${esc(s.code)}">Copiar</button>
  </details>`).join('');

  const body = `
<section class="panel">
  <p class="kicker">Caja de herramientas</p>
  <h1 class="h2">Todo lo que un creador necesita</h1>
  <p class="hint">Ofusca, desofusca, genera menus correctos y saca fragmentos listos. Nada de esto sale de tu navegador hasta que pulsas un boton.</p>
  ${error ? '<p class="alerta">' + esc(error) + '</p>' : ''}
</section>

${salida(out)}

<div class="tools">${cards}</div>

<section class="panel">
  <p class="kicker">Fragmentos</p>
  <h2>Codigo listo para pegar</h2>
  <div class="snippets">${snippets}</div>
</section>`;

  return layout({ title: 'Herramientas', active: '/herramientas', body, scripts: 'tools' });
}

module.exports = { page };