(function () {
  'use strict';

  var archivo = document.querySelector('[data-archivo], #archivo, #file, input[type=file]');
  var codigo = document.querySelector('[data-codigo], #codigo, textarea[name=codigo]');
  var form = codigo ? codigo.closest('form') : null;
  var resultado = document.querySelector('[data-resultado], #resultado, #salida');
  var analizar = document.querySelector('[data-analizar], #analizar');
  var contador = document.querySelector('[data-contador], #contador');

  var LIMITE = 200 * 1024;

  function bytes(s) {
    return new Blob([s]).size;
  }

  function pintar(html, clase) {
    if (!resultado) return;
    resultado.className = 'salida ' + (clase || '');
    resultado.innerHTML = html;
    resultado.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function medir() {
    if (!codigo || !contador) return;
    var n = bytes(codigo.value);
    contador.textContent = (n / 1024).toFixed(1) + ' KB / 200 KB';
    contador.classList.toggle('pasado', n > LIMITE);
  }

  if (archivo) {
    archivo.addEventListener('change', function () {
      var f = archivo.files && archivo.files[0];
      if (!f) return;
      if (f.size > LIMITE) {
        pintar('<p class="error">El archivo pasa de 200 KB.</p>', 'malo');
        return;
      }
      var fr = new FileReader();
      fr.onload = function () {
        if (codigo) codigo.value = String(fr.result || '');
        if (form) {
          var nom = form.querySelector('[name=nombre]');
          if (nom && !nom.value) nom.value = f.name.replace(/\.lua$/i, '').slice(0, 60);
        }
        medir();
      };
      fr.readAsText(f);
    });
  }

  if (codigo) codigo.addEventListener('input', medir);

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

  if (analizar) {
    analizar.addEventListener('click', function () {
      if (!codigo || !codigo.value.trim()) return pintar('<p class="error">Pega un script primero.</p>', 'malo');
      if (bytes(codigo.value) > LIMITE) return pintar('<p class="error">El limite es 200 KB.</p>', 'malo');

      analizar.disabled = true;
      pintar('<p class="nota">Analizando...</p>', '');

      post('/api/analyze', { code: codigo.value })
        .then(function (j) {
          var total = (j.errors || []).reduce(function (a, e) { return a + (e.veces || 1); }, 0);
          var cabecera =
            '<p class="nota">' +
            (total === 0 ? 'Sin problemas detectados.' : total + ' aviso(s) en ' + (j.errors || []).length + ' grupo(s).') +
            '</p>';
          var lista = (j.errors || [])
            .map(function (e) {
              return (
                '<li><code>' + e.codigo + '</code> ' +
                '<strong>' + e.mensaje + '</strong>' +
                (e.veces > 1 ? ' <b class="x">x' + e.veces + '</b>' : '') +
                (e.lineas && e.lineas.length ? '<br><small>Lineas: ' + e.lineas.join(', ') + '</small>' : '') +
                '</li>'
              );
            })
            .join('');
          pintar(cabecera + (lista ? '<ul class="lista-errores">' + lista + '</ul>' : ''), total ? 'malo' : 'bueno');
        })
        .catch(function (e) { pintar('<p class="error">' + e.message + '</p>', 'malo'); })
        .then(function () { analizar.disabled = false; });
    });
  }

  if (form && codigo) {
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!codigo.value.trim()) return pintar('<p class="error">Pega un script primero.</p>', 'malo');
      if (bytes(codigo.value) > LIMITE) return pintar('<p class="error">El limite es 200 KB.</p>', 'malo');

      var datos = { code: codigo.value };
      var nom = form.querySelector('[name=nombre]');
      var dias = form.querySelector('[name=dias]');
      var max = form.querySelector('[name=max]');
      if (nom) datos.nombre = nom.value;
      if (dias) datos.dias = dias.value;
      if (max) datos.max = max.value;

      var boton = form.querySelector('[type=submit]');
      if (boton) boton.disabled = true;
      pintar('<p class="nota">Ofuscando y firmando enlace...</p>', '');

      post('/api/publicar', datos)
        .then(function (j) {
          pintar(
            '<div class="exito">' +
              '<p class="nota">Listo. Pega esto en Delta:</p>' +
              '<pre><code>' + j.loader + '</code></pre>' +
              '<div class="acciones">' +
                '<button type="button" class="btn" data-copiar="' + j.loader + '">Copiar loader</button>' +
                '<a class="btn suave" href="' + j.url + '" target="_blank" rel="noopener">Abrir enlace</a>' +
              '</div>' +
              '<p class="nota chico">El enlace esta firmado: si lo abren en navegador veran el muro, si lo abren en Delta reciben el codigo.</p>' +
            '</div>',
            'bueno'
          );
        })
        .catch(function (e) { pintar('<p class="error">' + e.message + '</p>', 'malo'); })
        .then(function () { if (boton) boton.disabled = false; });
    });
  }

  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-copiar]');
    if (!b) return;
    var t = b.getAttribute('data-copiar');
    var fin = function () {
      var o = b.textContent;
      b.textContent = 'Copiado';
      setTimeout(function () { b.textContent = o; }, 1400);
    };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(fin, fin);
    else {
      var ta = document.createElement('textarea');
      ta.value = t;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      fin();
    }
  });

  medir();
})();