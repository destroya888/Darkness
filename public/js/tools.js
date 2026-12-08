'use strict';

const boton = document.getElementById('copiarSalida');
const salida = document.getElementById('salida');

function aviso(texto) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = texto;
  t.classList.add('on');
  setTimeout(() => t.classList.remove('on'), 2200);
}

function cargarEn(textarea, file) {
  if (!file || !textarea) return;
  if (file.size > 200 * 1024) {
    aviso('Archivo mayor a 200 KB');
    return;
  }
  const lector = new FileReader();
  lector.onload = () => {
    textarea.value = String(lector.result || '');
    textarea.dispatchEvent(new Event('input'));
    aviso('Archivo cargado: ' + file.name);
  };
  lector.onerror = () => aviso('No se pudo leer el archivo');
  lector.readAsText(file);
}

document.querySelectorAll('form.tool').forEach(form => {
  const input = form.querySelector('input[type="file"]');
  const area = form.querySelector('textarea[name="codigo"]');
  const drop = form.querySelector('.mini-drop');
  if (!input || !area || !drop) return;
  drop.addEventListener('click', e => {
    e.preventDefault();
    input.click();
  });
  input.addEventListener('change', () => {
    if (input.files && input.files[0]) cargarEn(area, input.files[0]);
    input.value = '';
  });
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('on'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('on'); }));
  drop.addEventListener('drop', e => {
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) cargarEn(area, file);
  });
});

if (boton && salida) {
  boton.addEventListener('click', () => {
    navigator.clipboard.writeText(salida.textContent).then(
      () => { boton.textContent = 'Copiado'; setTimeout(() => { boton.textContent = 'Copiar'; }, 1500); },
      () => {}
    );
  });
}

const descargar = document.getElementById('descargarSalida');
if (descargar && salida) {
  descargar.addEventListener('click', () => {
    const blob = new Blob([salida.textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = descargar.dataset.nombre || 'script.lua';
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    aviso('Descargando ' + enlace.download);
  });
}