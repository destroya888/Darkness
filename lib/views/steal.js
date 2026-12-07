'use strict';
const { esc } = require('./layout');

const HERO = 'https://images6.alphacoders.com/805/thumb-350-805843.webp';

const TITLES = {
  locked: 'Script bloqueado',
  expired: 'Enlace caducado',
  missing: 'No encontrado',
  invalid: 'Firma invalida'
};

const NOTES = {
  locked: 'El codigo esta oculto. Entra al Discord para pedir el script completo o copia el cargador de abajo en Delta.',
  expired: 'Este enlace ya no sirve. Pide uno nuevo en el Discord.',
  missing: 'El archivo no existe o fue borrado. Buscalo en el Discord.',
  invalid: 'El token no coincide. Copia el cargador tal cual, sin recortarlo.'
};

function censurar(code) {
  const limpio = String(code || '').replace(/--\[\[[^\]]*\]\]/, '').trim();
  return limpio.slice(0, 420);
}

function page(opts) {
  const mode = opts.mode || 'locked';
  const name = esc(opts.name || 'script.lua');
  const loader = opts.loader ? esc(opts.loader) : '';
  const link = opts.link ? esc(opts.link) : '';
  const discord = esc(opts.discord || 'https://discord.gg/ykHwgmQnD');
  const muestra = opts.code && mode === 'locked' ? esc(censurar(opts.code)) : '';
  const meta = opts.lines ? opts.lines + ' lineas · ' + Math.max(1, Math.round((opts.size || 0) / 1024)) + ' KB' : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${esc(TITLES[mode])} · ${name}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:#040308;--vio:#a97bff;--rojo:#e33b57;--tinta:#efe9ff;--gris:#9a92b3}
body{min-height:100vh;background:var(--bg);color:var(--tinta);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px;overflow-x:hidden}
.gif{position:fixed;inset:0;z-index:-3;background:url("https://c.tenor.com/rGmJK9hPI9IAAAAd/tenor.gif") center/cover;opacity:.5;filter:saturate(.8)}
.velo{position:fixed;inset:0;z-index:-2;background:radial-gradient(120% 80% at 50% 0,rgba(169,123,255,.22),transparent 60%),linear-gradient(180deg,rgba(4,3,8,.5),rgba(4,3,8,.97))}
.niebla{position:fixed;inset:-20%;z-index:-1;background:radial-gradient(closest-side,rgba(169,123,255,.2),transparent 70%);animation:flotar 16s ease-in-out infinite alternate}
@keyframes flotar{from{transform:translate3d(-6%,0,0) scale(1)}to{transform:translate3d(6%,-4%,0) scale(1.15)}}
.card{width:100%;max-width:440px;border:1px solid rgba(169,123,255,.22);border-radius:22px;background:rgba(10,8,16,.78);backdrop-filter:blur(16px);box-shadow:0 40px 90px rgba(0,0,0,.7);overflow:hidden;animation:subir .6s cubic-bezier(.2,.8,.2,1) both}
@keyframes subir{from{opacity:0;transform:translateY(20px) scale(.98)}to{opacity:1;transform:none}}
.arte{position:relative;aspect-ratio:16/10;background:#0b0912}
.arte img{width:100%;height:100%;object-fit:cover;object-position:center 30%;filter:saturate(.85) contrast(1.1)}
.arte::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(4,3,8,.1),rgba(10,8,16,.97))}
.sello{position:absolute;left:14px;top:14px;z-index:2;font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;font-weight:800;padding:7px 12px;border-radius:999px;background:rgba(227,59,87,.18);border:1px solid rgba(227,59,87,.55);color:#ffbfca}
.cuerpo{padding:20px 18px 24px}
h1{font-size:22px;line-height:1.15;letter-spacing:-.02em}
h1 span{color:var(--vio)}
.archivo{margin-top:8px;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;color:var(--gris);word-break:break-all}
.archivo b{color:var(--tinta)}
.meta{margin-top:4px;font-size:11px;color:rgba(154,146,179,.7)}
.nota{margin-top:15px;padding:13px 14px;border-radius:14px;background:rgba(169,123,255,.09);border:1px solid rgba(169,123,255,.25);font-size:13.5px;line-height:1.5;color:#e6ddff}
.cta{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:15px;min-height:52px;border-radius:14px;background:linear-gradient(135deg,#5865f2,#4752c4);color:#fff;font-weight:700;font-size:15px;text-decoration:none;box-shadow:0 14px 30px rgba(88,101,242,.32);transition:transform .16s}
.cta:active{transform:scale(.975)}
.cta svg{width:20px;height:20px;fill:#fff}
.bloque{margin-top:14px;border:1px solid rgba(169,123,255,.16);border-radius:14px;background:rgba(4,3,8,.7);overflow:hidden}
.bloque header{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--gris);border-bottom:1px solid rgba(169,123,255,.1)}
.bloque button{border:0;background:rgba(169,123,255,.16);color:#d9c8ff;font:inherit;font-size:11px;letter-spacing:.05em;padding:5px 10px;border-radius:8px}
pre{margin:0;padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.6;color:#cfc4ee;white-space:pre-wrap;word-break:break-all;max-height:190px;overflow:auto}
.muestra{position:relative}
.muestra pre{filter:blur(2.4px);opacity:.75;user-select:none}
.muestra::after{content:"CODIGO OCULTO";position:absolute;inset:0;display:grid;place-items:center;font-size:10px;letter-spacing:.28em;font-weight:800;color:#d9c8ff;text-shadow:0 2px 12px #000}
footer{margin-top:16px;font-size:11px;color:rgba(154,146,179,.6);text-align:center;line-height:1.6}
footer b{color:var(--vio)}
</style>
</head>
<body>
<div class="gif"></div><div class="velo"></div><div class="niebla"></div>
<main class="card">
  <div class="arte">
    <span class="sello">${esc(TITLES[mode])}</span>
    <img src="${HERO}" alt="Script protegido">
  </div>
  <div class="cuerpo">
    <h1>Este codigo no es <span>para cualquiera</span>.</h1>
    <p class="archivo">Archivo: <b>${name}</b></p>
    ${meta ? `<p class="meta">${esc(meta)}</p>` : ''}
    <p class="nota">${esc(NOTES[mode])}</p>
    <a class="cta" href="${discord}" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24"><path d="M20.3 4.5A17 17 0 0 0 16 3.2l-.3.7a13 13 0 0 0-3.4 0L12 3.2a17 17 0 0 0-4.3 1.3C4.9 8.8 4.2 13 4.5 17.2A17 17 0 0 0 9.7 20l.7-1.2a11 11 0 0 1-1.9-.9l.5-.4a12 12 0 0 0 10 0l.5.4c-.6.4-1.2.7-1.9.9L18.3 20a17 17 0 0 0 5.2-2.8c.4-4.9-.6-9-3.2-12.7ZM9.7 14.7c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Zm4.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Z"/></svg>
      Entrar al Discord
    </a>
    ${muestra ? `<div class="bloque muestra"><pre>${muestra}</pre></div>` : ''}
    ${loader ? `<div class="bloque"><header><span>Cargador para Delta</span><button id="cp">Copiar</button></header><pre id="ld">${loader}</pre></div>` : ''}
    ${link ? `<div class="bloque"><header><span>Enlace de esta pagina</span><button id="cl">Copiar</button></header><pre id="lk">${link}</pre></div>` : ''}
    <footer>Delta recibe el .lua real.<br><b>Los navegadores solo ven este muro.</b></footer>
  </div>
</main>
<script>
function copiar(texto, boton) {
  var fin = function () { boton.textContent = "Copiado"; setTimeout(function () { boton.textContent = "Copiar"; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(texto).then(fin, fin); return; }
  var t = document.createElement("textarea");
  t.value = texto; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); fin();
}
var cp = document.getElementById("cp"), ld = document.getElementById("ld");
if (cp && ld) cp.addEventListener("click", function () { copiar(ld.textContent.trim(), cp); });
var cl = document.getElementById("cl"), lk = document.getElementById("lk");
if (cl && lk) cl.addEventListener("click", function () { copiar(lk.textContent.trim(), cl); });
</script>
</body>
</html>`;
}

module.exports = { page };