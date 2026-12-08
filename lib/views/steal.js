'use strict';

const { esc } = require('./layout');

const FALLBACK = 'https://images6.alphacoders.com/805/thumb-350-805843.webp';
const FUENTES = [
  'https://nekobot.xyz/api/image?type=hentai',
  'https://api.waifu.pics/nsfw/waifu',
  'https://api.waifu.pics/nsfw/neko'
];

const TITULOS = { locked: 'Codigo bloqueado', expired: 'Enlace caducado', missing: 'No encontrado', invalid: 'Firma invalida' };
const NOTAS = {
  locked: 'Este enlace solo entrega el .lua a ejecutores. Entra al Discord para el script completo o copia el cargador en Delta.',
  expired: 'El enlace ya no sirve. Pide uno nuevo en el Discord.',
  missing: 'El archivo no existe. Buscalo en el Discord.',
  invalid: 'El token no coincide. Copia el cargador tal cual.'
};

function page(opts) {
  const modo = opts.mode || 'locked';
  const nombre = esc(opts.name || 'script.lua');
  const loader = opts.loader ? esc(opts.loader) : '';
  const enlace = opts.link ? esc(opts.link) : '';
  const discord = esc(opts.discord || 'https://discord.gg/ykHwgmQnD');
  const meta = opts.lines ? opts.lines + ' lineas · ' + Math.max(1, Math.round((opts.size || 0) / 1024)) + ' KB' : '';

  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<title>${esc(TITULOS[modo])} · ${nombre}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
:root{--bg:#05040a;--vio:#b487ff;--rojo:#e33b57;--tinta:#f1ecff;--gris:#9b93b4}
body{min-height:100vh;background:var(--bg);color:var(--tinta);font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;display:flex;align-items:center;justify-content:center;padding:20px;overflow-x:hidden}
#fondo{position:fixed;inset:0;z-index:-4;background:url("${FALLBACK}") center/cover no-repeat;filter:saturate(.85);transition:opacity .8s;opacity:.9}
#fondo::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(5,4,10,.55),rgba(5,4,10,.96))}
.velo{position:fixed;inset:0;z-index:-3;background:radial-gradient(120% 80% at 50% 0,rgba(180,135,255,.24),transparent 62%)}
.niebla{position:fixed;inset:-25%;z-index:-2;background:radial-gradient(closest-side,rgba(180,135,255,.18),transparent 70%);animation:flotar 18s ease-in-out infinite alternate}
@keyframes flotar{from{transform:translate3d(-6%,0,0) scale(1)}to{transform:translate3d(6%,-5%,0) scale(1.2)}}
.card{width:100%;max-width:430px;border:1px solid rgba(180,135,255,.24);border-radius:22px;background:rgba(10,8,17,.8);backdrop-filter:blur(16px);box-shadow:0 40px 90px rgba(0,0,0,.72);padding:22px 18px;animation:subir .55s cubic-bezier(.2,.8,.2,1) both}
@keyframes subir{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
.sello{display:inline-block;font-size:10.5px;letter-spacing:.2em;text-transform:uppercase;font-weight:800;padding:7px 12px;border-radius:999px;background:rgba(227,59,87,.18);border:1px solid rgba(227,59,87,.55);color:#ffc0cb}
h1{margin-top:14px;font-size:24px;line-height:1.12;letter-spacing:-.02em}
h1 span{color:var(--vio)}
.archivo{margin-top:8px;font-family:ui-monospace,Menlo,monospace;font-size:12.5px;color:var(--gris);word-break:break-all}
.archivo b{color:var(--tinta)}
.meta{margin-top:4px;font-size:11px;color:rgba(155,147,180,.7)}
.nota{margin-top:15px;padding:13px 14px;border-radius:14px;background:rgba(180,135,255,.09);border:1px solid rgba(180,135,255,.26);font-size:13.5px;line-height:1.5;color:#e8e0ff}
.cta{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:15px;min-height:52px;border-radius:14px;background:linear-gradient(135deg,#5865f2,#4752c4);color:#fff;font-weight:700;font-size:15px;text-decoration:none;box-shadow:0 14px 30px rgba(88,101,242,.32);transition:transform .16s}
.cta:active{transform:scale(.975)}
.cta svg{width:20px;height:20px;fill:#fff}
.bloque{margin-top:14px;border:1px solid rgba(180,135,255,.16);border-radius:14px;background:rgba(4,3,8,.72);overflow:hidden}
.bloque header{display:flex;justify-content:space-between;align-items:center;padding:9px 12px;font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--gris);border-bottom:1px solid rgba(180,135,255,.1)}
.bloque button{border:0;background:rgba(180,135,255,.16);color:#dcc9ff;font:inherit;font-size:11px;padding:5px 10px;border-radius:8px}
pre{margin:0;padding:12px;font-family:ui-monospace,Menlo,monospace;font-size:11.5px;line-height:1.6;color:#d3c6f0;white-space:pre-wrap;word-break:break-all;max-height:170px;overflow:auto}
footer{margin-top:16px;font-size:11px;color:rgba(155,147,180,.6);text-align:center;line-height:1.6}
footer b{color:var(--vio)}
</style>
</head>
<body>
<div id="fondo"></div><div class="velo"></div><div class="niebla"></div>
<main class="card">
  <span class="sello">${esc(TITULOS[modo])}</span>
  <h1>El codigo esta <span>detras del muro</span>.</h1>
  <p class="archivo">Archivo: <b>${nombre}</b></p>
  ${meta ? `<p class="meta">${esc(meta)}</p>` : ''}
  <p class="nota">${esc(NOTAS[modo])}</p>
  <a class="cta" href="${discord}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24"><path d="M20.3 4.5A17 17 0 0 0 16 3.2l-.3.7a13 13 0 0 0-3.4 0L12 3.2a17 17 0 0 0-4.3 1.3C4.9 8.8 4.2 13 4.5 17.2A17 17 0 0 0 9.7 20l.7-1.2a11 11 0 0 1-1.9-.9l.5-.4a12 12 0 0 0 10 0l.5.4c-.6.4-1.2.7-1.9.9L18.3 20a17 17 0 0 0 5.2-2.8c.4-4.9-.6-9-3.2-12.7ZM9.7 14.7c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Zm4.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.9.9 1.8 2c0 1.1-.8 2-1.8 2Z"/></svg>
    Entrar al Discord
  </a>
  ${loader ? `<div class="bloque"><header><span>Cargador para Delta</span><button id="cp">Copiar</button></header><pre id="ld">${loader}</pre></div>` : ''}
  ${enlace ? `<div class="bloque"><header><span>Enlace directo</span><button id="cl">Copiar</button></header><pre id="lk">${enlace}</pre></div>` : ''}
  <footer>Delta recibe el .lua cifrado.<br><b>El navegador solo ve este muro.</b></footer>
</main>
<script>
var fuentes = ${JSON.stringify(FUENTES)};
var fondo = document.getElementById("fondo");
var i = 0;
function intentar() {
  if (i >= fuentes.length) return;
  var f = fuentes[i++];
  fetch(f, { cache: "no-store" }).then(function (r) { return r.json(); }).then(function (d) {
    var url = d && (d.message || d.url || (d.data && d.data.url));
    if (typeof url !== "string" || url.indexOf("http") !== 0) return intentar();
    var img = new Image();
    img.onload = function () { fondo.style.backgroundImage = "url('" + url + "')"; };
    img.onerror = intentar;
    img.src = url;
  }).catch(intentar);
}
intentar();
function copiar(t, b) {
  var fin = function () { b.textContent = "Copiado"; setTimeout(function () { b.textContent = "Copiar"; }, 1500); };
  if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(fin, fin); return; }
  var a = document.createElement("textarea"); a.value = t; document.body.appendChild(a); a.select(); document.execCommand("copy"); a.remove(); fin();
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