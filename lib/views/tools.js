'use strict';
const { layout, esc } = require('./layout');
const { SNIPPETS } = require('../lua/snippets');

const HERRAMIENTAS = [
  { id: 'ofuscar', title: 'Ofuscar', desc: 'Cifra el cuerpo entero y lo mete en un loadstring anidado. Lo visible solo son numeros.', label: 'Ofuscar', archivo: true, salida: 'ofuscado.lua' },
  { id: 'desofuscar', title: 'Desofuscar', desc: 'Descifra el cuerpo, quita el prefijo y devuelve el codigo indentado con cadenas legibles.', label: 'Desofuscar', archivo: true, salida: 'desofuscado.lua' },
  { id: 'menu', title: 'Generador de menu', desc: 'Crea un ScreenGui correcto, arrastrable, con toggle y limpieza.', label: 'Generar', archivo: false, salida: 'menu.lua' },
  { id: 'marca', title: 'Marca de autoria', desc: 'Inyecta cabecera con tu nombre y Discord para que sepan de quien es.', label: 'Marcar', archivo: true, salida: 'marcado.lua' }
];

function salida(out, nombre) {
  if (!out) return '';
  return `<div class="panel salida-panel">
    <div class="panel-head">
      <div><p class="kicker">Salida</p><h2>Resultado</h2></div>
      <div class="row-tight">
        <button class="btn ghost small" type="button" id="copiarSalida">Copiar</button>
        <button class="btn primary small" type="button" id="descargarSalida" data-nombre="${esc(nombre || 'script.lua')}">Descargar</button>
      </div>
    </div>
    <pre class="salida" id="salida">${esc(out)}</pre>
  </div>`;
}

function page({ activa, code, out, error }) {
  const activaInfo = HERRAMIENTAS.find(h => h.id === activa);

  const cards = HERRAMIENTAS.map(h => `<form class="panel tool${activa === h.id ? ' on' : ''}" method="post" action="/herramientas/${h.id}" enctype="application/x-www-form-urlencoded">
    <div class="panel-head"><div><p class="kicker">Herramienta</p><h2>${h.title}</h2></div></div>
    <p class="hint">${h.desc}</p>
    ${h.id === 'menu' ? '<label class="campo"><span>Titulo del menu</span><input name="titulo" maxlength="48" placeholder="Darknes Hub"></label>' : ''}
    ${h.archivo ? `<label class="mini-drop" for="archivo-${h.id}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4m0 0L7 9m5-5 5 5"/><path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/></svg>
      <b>Subir archivo</b>
      <span>o pega abajo</span>
      <input type="file" id="archivo-${h.id}" accept=".lua,.txt" hidden>
    </label>` : ''}
    ${h.archivo ? `<textarea class="mini" name="codigo" id="codigo-${h.id}" spellcheck="false" placeholder="Pega el codigo aqui">${esc(activa === h.id ? code || '' : '')}</textarea>` : ''}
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
  <p class="hint">Sube el archivo o pegalo, procesa y descarga el resultado sin copiar nada a mano.</p>
  ${error ? '<p class="alerta">' + esc(error) + '</p>' : ''}
</section>

${salida(out, activaInfo ? activaInfo.salida : 'script.lua')}

<div class="tools">${cards}</div>

<section class="panel">
  <p class="kicker">Fragmentos</p>
  <h2>Codigo listo para pegar</h2>
  <div class="snippets">${snippets}</div>
</section>`;

  return layout({ title: 'Herramientas', active: '/herramientas', body, scripts: 'tools' });
}

module.exports = { page };