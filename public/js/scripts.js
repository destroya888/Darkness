'use strict';

const codigo = document.getElementById('codigo');
const gutter = document.getElementById('gutter');
const kb = document.getElementById('kb');
const archivo = document.getElementById('archivo');
const TOOPE = 200;

function lineas() {
  return codigo.value.replace(/\r\n?/g, '\n').split('\n');
}

function refrescar() {
  const total = lineas().length;
  const nums = [];
  for (let i = 1; i <= total; i++) nums.push(i);
  gutter.textContent = nums.join('\n');
  gutter.scrollTop = codigo.scrollTop;
  const peso = new Blob([codigo.value]).size / 1024;
  kb.textContent = Math.round(peso) + ' / ' + TOOPE + ' KB';
  kb.classList.toggle('over', peso > TOOPE);
}

codigo.addEventListener('input', refrescar);
codigo.addEventListener('scroll', () => { gutter.scrollTop = codigo.scrollTop; });
codigo.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return;
  e.preventDefault();
  const s = codigo.selectionStart;
  const t = codigo.selectionEnd;
  codigo.value = codigo.value.slice(0, s) + '    ' + codigo.value.slice(t);
  codigo.selectionStart = codigo.selectionEnd = s + 4;
  refrescar();
});

archivo.addEventListener('change', e => {
  const file = e.target.files[0];
  if (!file) return;
  const lector = new FileReader();
  lector.onload = () => {
    codigo.value = String(lector.result || '');
    const nombre = document.getElementById('nombre');
    if (nombre && !nombre.value) nombre.value = file.name.replace(/\.[^.]+$/, '') + '.lua';
    refrescar();
  };
  lector.readAsText(file);
});

const drop = document.querySelector('.drop');
['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('on'); }));
['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('on'); }));
drop.addEventListener('drop', e => {
  const file = e.dataTransfer.files[0];
  if (!file) return;
  const lector = new FileReader();
  lector.onload = () => { codigo.value = String(lector.result || ''); refrescar(); };
  lector.readAsText(file);
});

document.getElementById('limpiar').addEventListener('click', () => {
  codigo.value = '';
  refrescar();
});

const EJEMPLO = [
  'local Players = game.Players',
  'local plr = Players.LocalPlayer',
  '',
  'local gui = Instance.new("ScreenGui")',
  'gui.Name = "MenuRoto"',
  '',
  'local frame = Instance.new("Frame")',
  'frame.Size = UDim2.new(0, 320, 0, 260)',
  'frame.Position = UDim2.new(0, 40, 0, 40)',
  'frame.Parent = gui',
  '',
  'local boton = Instance.new("TextButton")',
  'boton.Text = "Activar"',
  'boton.Parent = frame',
  'boton.MouseButton1Click',
  '',
  'local activo = false',
  '',
  'function toggle()',
  '    activo = true',
  'end',
  '',
  'spawn(function()',
  '    while true do',
  '        if activo then',
  '            plr.Character.Humanoid.WalkSpeed = 60',
  '        end',
  '    end',
  'end)',
  '',
  'local ok, res = pcall(function()',
  '    return game:HttpGet("http://miapi.com/config")',
  'end)',
  '',
  'wait(2)',
  'print("cargado")'
].join('\n');

document.getElementById('ejemplo').addEventListener('click', () => {
  codigo.value = EJEMPLO;
  refrescar();
});

const copiarErrores = document.getElementById('copiarErrores');
if (copiarErrores) {
  copiarErrores.addEventListener('click', () => {
    const filas = [];
    document.querySelectorAll('.item').forEach(item => {
      const code = item.querySelector('.code');
      const veces = item.querySelector('.veces');
      const donde = item.querySelector('.donde');
      const msg = item.querySelector('p');
      const fix = item.querySelector('pre');
      filas.push('[' + (code ? code.textContent : '') + '] ' + (veces ? veces.textContent + ' ' : '') + (donde ? donde.textContent : '') + ': ' + (msg ? msg.textContent : ''));
      if (fix) filas.push('    arreglo: ' + fix.textContent.replace(/\n/g, '\n             '));
    });
    navigator.clipboard.writeText(filas.join('\n')).then(
      () => { copiarErrores.textContent = 'Copiado'; setTimeout(() => { copiarErrores.textContent = 'Copiar todo'; }, 1500); },
      () => {}
    );
  });
}

const ce = document.getElementById('copiarEnlace');
if (ce) ce.addEventListener('click', () => navigator.clipboard.writeText(document.getElementById('enlaceFinal').textContent));
const cl = document.getElementById('copiarLoader');
if (cl) cl.addEventListener('click', () => navigator.clipboard.writeText(document.getElementById('loaderFinal').textContent));

refrescar();