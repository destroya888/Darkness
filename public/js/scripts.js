(function () {
  'use strict';

  var form = document.getElementById('forma');
  var codigo = document.getElementById('codigo');
  if (!form || !codigo) return;

  var archivo = document.getElementById('archivo');
  var kb = document.getElementById('kb');
  var gutter = document.getElementById('gutter');
  var nombre = document.getElementById('nombre');
  var botonAnalizar = form.querySelector('button[type=submit]:not([formaction])');
  var botonPublicar = form.querySelector('button[formaction]');

  var LIMITE = 200 * 1024;
  var caja = document.getElementById('resultado');

  if (!caja) {
    caja = document.createElement('div');
    caja.id = 'resultado';
    caja.className = 'salida';
    form.parentNode.insertBefore(caja, form.nextSibling);
  }

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function bytes(s) { return new Blob([s]).size; }

  function pintar(html, clase) {
    caja.className = 'salida ' + (clase || '');
    caja.innerHTML = html;
  }

  function aviso(texto) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = texto;
    t.classList.add('on');
    setTimeout(function () { t.classList.remove('on'); }, 2000);
  }

  function medir() {
    var n = bytes(codigo.value);
    if (kb) {
      kb.textContent = (n / 1024).toFixed(1) + ' / 200 KB';
      kb.classList.toggle('over', n > LIMITE);
    }
    if (gutter) {
      var lineas = codigo.value.split('\n').length;
      var tope = Math.min(lineas, 900);
      var nums = '';
      for (var i = 1; i <= tope; i++) nums += i + '\n';
      gutter.textContent = nums;
    }
  }

  function post(ruta, datos) {
    return fetch(ruta, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(datos)
    }).then(function (r) {
      return r.json().then(function (j) {
        if (!r.ok || !j.ok) throw new Error(j.error || 'Fallo del servidor');
        return j;
      });
    });
  }

  function textoReporte(r) {
    return (r.groups || []).map(function (g) {
      return g.code + ' (x' + (g.count || 1) + ') linea ' + (g.lines || []).join(', ') + ': ' + g.message;
    }).join('\n');
  }

  function reporte(r) {
    var gs = r.groups || [];
    var errs = 0, warns = 0, infos = 0;
    gs.forEach(function (g) {
      if (g.severity === 'error') errs++;
      else if (g.severity === 'warn') warns++;
      else infos++;
    });

    var chips = [];
    if (errs) chips.push('<span class="chip error">' + errs + ' tipos de error</span>');
    if (warns) chips.push('<span class="chip warn">' + warns + ' tipos de aviso</span>');
    if (infos) chips.push('<span class="chip info">' + infos + ' mejoras</span>');
    if (!errs && !warns) chips.push('<span class="chip ok">sin bloqueos</span>');

    var items = gs.map(function (g) {
      return '<article class="item ' + esc(g.severity) + '">' +
        '<div class="item-top"><span class="code">' + esc(g.code) + '</span>' +
        (g.count > 1 ? '<span class="veces">x' + g.count + '</span>' : '') +
        '<span>linea ' + esc((g.lines || []).join(', ')) + '</span></div>' +
        '<p>' + esc(g.message) + '</p>' +
        (g.fix ? '<pre>' + esc(g.fix) + '</pre>' : '') +
        '</article>';
    }).join('');

    var buenas = (r.good || []).map(function (g) { return '<p class="buena">' + esc(g) + '</p>'; }).join('');
    var stats = r.stats || {};

    pintar(
      '<section class="panel report">' +
        '<div class="panel-head"><div><p class="kicker">Resultado</p><h2>Revisor</h2></div>' +
        '<button class="btn ghost small" type="button" id="copiarErrores">Copiar todo</button></div>' +
        '<div class="score-row"><div class="ring" style="--p:' + (r.score || 0) + '"><span>' + (r.score || 0) + '</span></div>' +
        '<div><b>' + esc(r.verdict || '') + '</b>' +
        '<p>Proposito: ' + esc((r.purpose && r.purpose.label) || 'desconocido') + '</p>' +
        '<p class="meta">' + (stats.lines || 0) + ' lineas · ' + (stats.kb || 0) + ' KB · ' + (stats.functions || 0) + ' funciones</p></div></div>' +
        '<div class="chips">' + chips.join('') + '</div>' +
        '<div class="items">' + (items || '<p class="vacio">Sin hallazgos.</p>') + '</div>' +
        (buenas ? '<div class="buenas">' + buenas + '</div>' : '') +
      '</section>',
      errs ? 'malo' : 'bueno'
    );

    caja.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function analizar() {
    if (!codigo.value.trim()) return pintar('<p class="error">Pega un script primero.</p>', 'malo');
    if (bytes(codigo.value) > LIMITE) return pintar('<p class="error">El limite es 200 KB.</p>', 'malo');

    if (botonAnalizar) botonAnalizar.disabled = true;
    pintar('<p class="nota">Analizando...</p>', '');

    post('/api/analyze', { code: codigo.value })
      .then(reporte)
      .catch(function (e) { pintar('<p class="error">' + esc(e.message) + '</p>', 'malo'); })
      .then(function () { if (botonAnalizar) botonAnalizar.disabled = false; });
  }

  function publicar() {
    if (!codigo.value.trim()) return pintar('<p class="error">Pega un script primero.</p>', 'malo');
    if (bytes(codigo.value) > LIMITE) return pintar('<p class="error">El limite es 200 KB.</p>', 'malo');

    var usos = form.querySelector('[name=usos]');
    var dias = form.querySelector('[name=dias]');
    var datos = {
      code: codigo.value,
      nombre: nombre ? nombre.value : '',
      dias: dias ? dias.value : 0,
      max: usos ? usos.value : 0
    };

    if (botonPublicar) botonPublicar.disabled = true;
    pintar('<p class="nota">Ofuscando y firmando enlace...</p>', '');

    post('/api/publicar', datos)
      .then(function (j) {
        pintar(
          '<div class="exito">' +
            '<p class="nota">Listo. Pega esto en Delta:</p>' +
            '<pre><code>' + esc(j.loader) + '</code></pre>' +
            '<div class="acciones">' +
              '<button type="button" class="btn" data-copiar="' + esc(j.loader) + '">Copiar loader</button>' +
              '<button type="button" class="btn suave" data-copiar="' + esc(j.url) + '">Copiar enlace</button>' +
              '<a class="btn suave" href="' + esc(j.url) + '" target="_blank" rel="noopener">Abrir</a>' +
            '</div>' +
            '<p class="nota chico">En navegador se ve el muro; en Delta corre el script.</p>' +
          '</div>',
          'bueno'
        );
        caja.scrollIntoView({ behavior: 'smooth', block: 'start' });
      })
      .catch(function (e) { pintar('<p class="error">' + esc(e.message) + '</p>', 'malo'); })
      .then(function () { if (botonPublicar) botonPublicar.disabled = false; });
  }

  form.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var b = ev.submitter;
    if (b && b.hasAttribute('formaction')) publicar();
    else analizar();
  });

  if (botonPublicar) {
    botonPublicar.addEventListener('click', function (ev) {
      ev.preventDefault();
      publicar();
    });
  }

  if (archivo) {
    archivo.addEventListener('change', function () {
      var f = archivo.files && archivo.files[0];
      if (!f) return;
      if (f.size > LIMITE) { pintar('<p class="error">El archivo pasa de 200 KB.</p>', 'malo'); return; }
      var fr = new FileReader();
      fr.onload = function () {
        codigo.value = String(fr.result || '');
        if (nombre && !nombre.value) nombre.value = f.name.replace(/\.lua$/i, '').slice(0, 60);
        medir();
        aviso('Archivo cargado');
      };
      fr.readAsText(f);
    });
  }

  var ejemplo = document.getElementById('ejemplo');
  if (ejemplo) {
    ejemplo.addEventListener('click', function () {
      codigo.value = [
        'local Players = game:GetService("Players")',
        'local gui = Instance.new("ScreenGui")',
        'gui.ResetOnSpawn = false',
        'gui.Parent = Players.LocalPlayer.PlayerGui',
        '',
        'local marco = Instance.new("Frame")',
        'marco.Parent = gui',
        'marco.AnchorPoint = Vector2.new(0, 0)',
        '',
        'while true do',
        '  print("latido")',
        'end',
        '',
        'game:GetService("RunService").Heartbeat:Connect(function()',
        '  if gui.Parent then print("sigue") end',
        'end)'
      ].join('\n');
      medir();
      aviso('Ejemplo cargado');
    });
  }

  var limpiar = document.getElementById('limpiar');
  if (limpiar) {
    limpiar.addEventListener('click', function () {
      codigo.value = '';
      pintar('', '');
      medir();
      codigo.focus();
    });
  }

  codigo.addEventListener('input', medir);

  caja.addEventListener('click', function (ev) {
    var c = ev.target.closest('#copiarErrores');
    if (c) {
      var txt = caja.querySelectorAll('.item');
      var lineas = [];
      caja.querySelectorAll('.item').forEach(function (it) {
        var cod = it.querySelector('.code');
        var p = it.querySelector('p');
        lineas.push((cod ? cod.textContent : '') + ': ' + (p ? p.textContent : ''));
      });
      if (window.copy) window.copy(lineas.join('\n'), 'Reporte copiado');
      else if (navigator.clipboard) navigator.clipboard.writeText(lineas.join('\n'));
      return;
    }

    var b = ev.target.closest('[data-copiar]');
    if (b) {
      var t = b.getAttribute('data-copiar');
      if (window.copy) window.copy(t, 'Copiado');
      else if (navigator.clipboard) navigator.clipboard.writeText(t);
      aviso('Copiado');
    }
  });

  medir();
})();