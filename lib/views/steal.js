'use strict';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

const FALLBACK = 'https://images.alphacoders.com/805/805843.jpg';

module.exports = function steal(ctx) {
  const loader = esc(ctx.loader || '');
  const invite = esc(ctx.invite || 'https://discord.gg/ykHwgmQnD');
  const nombre = esc(ctx.nombre || 'Script protegido');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#07070b">
<title>${nombre} · Darknes Hub</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{height:100%}
  body{
    background:#07070b;color:#eaeaf2;
    font-family:"Segoe UI",system-ui,-apple-system,sans-serif;
    display:flex;align-items:center;justify-content:center;
    padding:22px;overflow:hidden;position:relative;
  }
  #fondo{
    position:fixed;inset:-6%;z-index:0;
    background-image:url("${FALLBACK}");
    background-size:cover;background-position:center;
    filter:blur(3px) saturate(.9) brightness(.42);
    transform:scale(1.06);transition:background-image .8s ease;
  }
  .aura{
    position:fixed;inset:0;z-index:1;pointer-events:none;
    background:
      radial-gradient(60% 50% at 50% 0%,rgba(124,58,237,.34),transparent 70%),
      radial-gradient(70% 60% at 50% 110%,rgba(34,211,238,.18),transparent 70%),
      linear-gradient(180deg,rgba(4,4,8,.55),rgba(4,4,8,.92));
  }
  .niebla{
    position:fixed;inset:-40%;z-index:1;pointer-events:none;opacity:.28;
    background:
      radial-gradient(closest-side,rgba(190,190,255,.28),transparent 70%) 0 0/60% 60% no-repeat,
      radial-gradient(closest-side,rgba(150,120,255,.22),transparent 70%) 70% 40%/55% 55% no-repeat,
      radial-gradient(closest-side,rgba(120,200,255,.2),transparent 70%) 30% 80%/65% 65% no-repeat;
    animation:deriva 26s linear infinite alternate;
  }
  @keyframes deriva{
    0%{transform:translate3d(-4%,-2%,0) rotate(0deg)}
    50%{transform:translate3d(3%,3%,0) rotate(4deg)}
    100%{transform:translate3d(-2%,5%,0) rotate(-3deg)}
  }
  .carta{
    position:relative;z-index:2;width:100%;max-width:440px;
    background:rgba(12,12,20,.62);
    border:1px solid rgba(150,140,255,.22);
    border-radius:20px;padding:26px 20px 22px;
    backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);
    box-shadow:0 24px 70px rgba(0,0,0,.65),0 0 0 1px rgba(255,255,255,.03) inset;
    text-align:center;
  }
  .escudo{
    width:62px;height:62px;margin:0 auto 14px;
    display:grid;place-items:center;border-radius:18px;
    background:linear-gradient(150deg,rgba(124,58,237,.9),rgba(34,211,238,.75));
    box-shadow:0 10px 30px rgba(124,58,237,.45);
  }
  .escudo svg{width:30px;height:30px;fill:#fff}
  h1{font-size:1.18rem;letter-spacing:.5px;line-height:1.3}
  h1 span{display:block;font-size:.72rem;letter-spacing:3px;color:#9d8bff;margin-bottom:6px;text-transform:uppercase}
  p.txt{font-size:.86rem;color:#a9a9bd;margin:12px 0 18px;line-height:1.5}
  .codigo{
    background:#05050a;border:1px solid rgba(150,140,255,.2);
    border-radius:12px;padding:12px;font-family:ui-monospace,Menlo,monospace;
    font-size:.7rem;color:#9ef0c8;text-align:left;
    overflow-x:auto;white-space:nowrap;margin-bottom:16px;
  }
  .btn{
    display:flex;align-items:center;justify-content:center;gap:8px;
    width:100%;padding:13px;border-radius:12px;border:0;cursor:pointer;
    font-size:.88rem;font-weight:600;text-decoration:none;
    transition:transform .15s ease,filter .15s ease;
  }
  .btn:active{transform:scale(.97)}
  .btn.discord{background:#5865f2;color:#fff;box-shadow:0 8px 24px rgba(88,101,242,.4);margin-bottom:10px}
  .btn.copiar{background:rgba(255,255,255,.07);color:#e8e8f4;border:1px solid rgba(255,255,255,.12)}
  .pie{font-size:.66rem;color:#6d6d85;margin-top:16px;letter-spacing:.4px}
</style>
</head>
<body>
<div id="fondo"></div>
<div class="niebla"></div>
<div class="aura"></div>

<div class="carta">
  <div class="escudo">
    <svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 13c-2 0-3.8-.9-5-2.3.6-1.6 2.7-2.6 5-2.6s4.4 1 5 2.6A6.4 6.4 0 0 1 12 20z"/></svg>
  </div>
  <h1><span>Darknes Hub</span>Script protegido</h1>
  <p class="txt">Este enlace solo entrega el código si lo abres desde <strong>Delta Executor</strong>. Copia el loader y pégalo en la consola.</p>

  <div class="codigo" id="loader">${loader}</div>

  <a class="btn discord" href="${invite}" target="_blank" rel="noopener">
    Entrar al Discord
  </a>
  <button class="btn copiar" data-copiar="${loader}">Copiar loader</button>

  <div class="pie">darkness.fadehost.app</div>
</div>

<script>
(function(){
  var fondos = [
    'https://nekobot.xyz/api/image?type=hentai',
    'https://api.waifu.pics/nsfw/hentai'
  ];
  var el = document.getElementById('fondo');
  var i = 0;
  function pedir(){
    if (i >= fondos.length) return;
    fetch(fondos[i++], { cache: 'no-store' })
      .then(function(r){ return r.json(); })
      .then(function(d){
        var u = d && (d.message || d.url);
        if (typeof u === 'string' && u.indexOf('http') === 0) {
          var img = new Image();
          img.onload = function(){ el.style.backgroundImage = 'url("' + u + '")'; };
          img.src = u;
        } else { pedir(); }
      })
      .catch(pedir);
  }
  pedir();

  document.querySelectorAll('[data-copiar]').forEach(function(b){
    b.addEventListener('click', function(){
      var t = b.getAttribute('data-copiar');
      var fin = function(){ var o = b.textContent; b.textContent = 'Copiado'; setTimeout(function(){ b.textContent = o; }, 1400); };
      if (navigator.clipboard) navigator.clipboard.writeText(t).then(fin, fin);
      else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); document.execCommand('copy'); a.remove(); fin(); }
    });
  });
})();
</script>
</body>
</html>`;
};