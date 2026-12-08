'use strict';

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

module.exports = function steal(ctx) {
  const invite = esc(ctx.invite || 'https://discord.gg/ykHwgmQnD');
  const nombre = esc(ctx.nombre || 'Script protegido');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#05040a">
<meta name="robots" content="noindex">
<title>${nombre} · Darknes Hub</title>
<style>
  *{margin:0;padding:0;box-sizing:border-box}
  html,body{min-height:100%}
  body{
    background:#05040a;color:#f2eeff;overflow-x:hidden;
    font-family:"Segoe UI",system-ui,-apple-system,sans-serif;
    display:flex;align-items:center;justify-content:center;
    min-height:100vh;min-height:100dvh;padding:26px 18px;
  }
  #capa1,#capa2{position:fixed;inset:0;background-size:cover;background-position:center;z-index:0}
  #capa1{filter:saturate(1.2) contrast(1.08) brightness(.52);transform:scale(1.12);animation:zoom 26s ease-in-out infinite alternate}
  #capa2{filter:blur(46px) saturate(1.5) brightness(.7);opacity:.55;mix-blend-mode:screen;animation:deriva 30s linear infinite alternate}
  @keyframes zoom{from{transform:scale(1.12) translate3d(0,0,0)}to{transform:scale(1.26) translate3d(-2%,-2%,0)}}
  @keyframes deriva{from{transform:translate3d(-3%,2%,0)}to{transform:translate3d(3%,-3%,0)}}

  .velo{position:fixed;inset:0;z-index:1;pointer-events:none;
    background:
      radial-gradient(70% 55% at 50% 0%,rgba(124,58,237,.35),transparent 68%),
      radial-gradient(80% 60% at 50% 115%,rgba(34,211,238,.2),transparent 70%),
      linear-gradient(180deg,rgba(4,3,9,.35) 0%,rgba(4,3,9,.82) 55%,rgba(3,2,7,.97) 100%);
  }
  .niebla{position:fixed;inset:-35%;z-index:1;pointer-events:none;opacity:.3;
    background:
      radial-gradient(closest-side,rgba(200,180,255,.3),transparent 70%) 10% 20%/55% 55% no-repeat,
      radial-gradient(closest-side,rgba(150,110,255,.24),transparent 70%) 80% 35%/50% 50% no-repeat,
      radial-gradient(closest-side,rgba(90,200,255,.2),transparent 70%) 35% 85%/60% 60% no-repeat;
    animation:deriva 24s linear infinite alternate;
  }
  .grano{position:fixed;inset:0;z-index:2;pointer-events:none;opacity:.075;mix-blend-mode:overlay;
    background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
  }

  .carta{position:relative;z-index:3;width:100%;max-width:430px;text-align:center;
    padding:30px 22px 24px;border-radius:24px;
    background:linear-gradient(180deg,rgba(18,14,30,.82),rgba(8,6,16,.9));
    border:1px solid rgba(170,140,255,.28);
    backdrop-filter:blur(18px);-webkit-backdrop-filter:blur(18px);
    box-shadow:0 40px 90px rgba(0,0,0,.75),0 0 60px rgba(124,58,237,.22),0 0 0 1px rgba(255,255,255,.04) inset;
    overflow:hidden;animation:entra .7s cubic-bezier(.2,.9,.25,1) both;
  }
  @keyframes entra{from{opacity:0;transform:translateY(22px) scale(.97)}to{opacity:1;transform:none}}
  .carta::before{content:"";position:absolute;inset:-2px;border-radius:26px;padding:1px;pointer-events:none;
    background:linear-gradient(140deg,rgba(170,120,255,.7),rgba(34,211,238,.35),transparent 60%);
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
    -webkit-mask-composite:xor;mask-composite:exclude;
  }
  .carta::after{content:"";position:absolute;top:-40%;left:-60%;width:60%;height:180%;pointer-events:none;
    background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);
    transform:rotate(12deg);animation:brillo 5.5s ease-in-out infinite;
  }
  @keyframes brillo{0%,70%{left:-60%}100%{left:130%}}

  .sello{width:76px;height:76px;margin:0 auto 16px;display:grid;place-items:center;border-radius:22px;
    background:linear-gradient(150deg,#8b5cf6,#22d3ee);
    box-shadow:0 18px 45px rgba(139,92,246,.55),0 0 0 6px rgba(139,92,246,.12);
    animation:flota 4.5s ease-in-out infinite;
  }
  @keyframes flota{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
  .sello svg{width:36px;height:36px;fill:#fff}

  .marca{font-size:.66rem;letter-spacing:5px;text-transform:uppercase;color:#b39cff;font-weight:800;margin-bottom:8px}
  h1{font-size:1.5rem;line-height:1.15;letter-spacing:-.4px;
    background:linear-gradient(180deg,#fff,#b9a4ff);-webkit-background-clip:text;background-clip:text;color:transparent}
  p.txt{font-size:.88rem;color:#b3aecb;line-height:1.55;margin:12px 0 20px}
  p.txt b{color:#f2eeff}

  .sellos{display:flex;gap:7px;justify-content:center;flex-wrap:wrap;margin-bottom:20px}
  .sellos span{font-size:.62rem;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;
    padding:6px 10px;border-radius:999px;color:#cdbfff;
    border:1px solid rgba(170,140,255,.3);background:rgba(124,58,237,.14)}

  .btn{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;
    padding:17px;border-radius:16px;border:0;cursor:pointer;text-decoration:none;
    font-size:1rem;font-weight:800;letter-spacing:.2px;color:#fff;
    background:linear-gradient(135deg,#5865f2,#7c3aed);
    box-shadow:0 18px 40px rgba(88,101,242,.45),0 0 0 1px rgba(255,255,255,.12) inset;
    transition:transform .16s ease,box-shadow .25s ease;position:relative;overflow:hidden;
    animation:pulso 2.8s ease-in-out infinite;
  }
  @keyframes pulso{0%,100%{box-shadow:0 18px 40px rgba(88,101,242,.4),0 0 0 1px rgba(255,255,255,.12) inset}50%{box-shadow:0 18px 60px rgba(139,92,246,.7),0 0 0 1px rgba(255,255,255,.2) inset}}
  .btn:active{transform:scale(.975)}
  .btn svg{width:21px;height:21px;fill:#fff}

  .nota{font-size:.68rem;color:#7d7796;margin-top:14px;line-height:1.6}
  .nota b{color:#b39cff}
  .pie{margin-top:16px;font-size:.62rem;letter-spacing:1.5px;text-transform:uppercase;color:#5c5674}
</style>
</head>
<body>
<div id="capa1"></div>
<div id="capa2"></div>
<div class="niebla"></div>
<div class="velo"></div>
<div class="grano"></div>

<div class="carta">
  <div class="sello">
    <svg viewBox="0 0 24 24"><path d="M12 2 4 5v6c0 5 3.4 9.3 8 11 4.6-1.7 8-6 8-11V5l-8-3zm0 5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm0 13c-2 0-3.8-.9-5-2.3.6-1.6 2.7-2.6 5-2.6s4.4 1 5 2.6A6.4 6.4 0 0 1 12 20z"/></svg>
  </div>

  <div class="marca">Darknes Hub</div>
  <h1>${nombre}</h1>
  <p class="txt">El código no está aquí. Se entrega <b>solo por Discord</b>, con un invite de un solo uso que se gasta cuando entras.</p>

  <div class="sellos">
    <span>Sin lecturas</span>
    <span>Un solo uso</span>
    <span>Expira en 1 h</span>
  </div>

  <a class="btn" id="entrar" href="${invite}" target="_blank" rel="noopener">
    <svg viewBox="0 0 24 24"><path d="M20.3 4.5A17 17 0 0 0 16 3l-.4.8a12 12 0 0 1 3.6 1.7 12.4 12.4 0 0 0-14.4 0A12 12 0 0 1 8.4 3.8L8 3a17 17 0 0 0-4.3 1.5C1 8.6.3 12.6.7 16.5A17 17 0 0 0 6 19l.7-1.1a11 11 0 0 1-1.7-.8l.4-.3a12 12 0 0 0 13.2 0l.4.3c-.5.3-1.1.6-1.7.8L18 19a17 17 0 0 0 5.3-2.5c.5-4.5-.6-8.5-3-12zM8.7 14.3c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2zm6.6 0c-1 0-1.8-.9-1.8-2s.8-2 1.8-2 1.8.9 1.8 2-.8 2-1.8 2z"/></svg>
    Entrar al Discord
  </a>

  <p class="nota">Al entrar pides el script en el canal de <b>#entregas</b>. Si el bot está caído el botón usa el invite fijo.</p>
  <div class="pie">darkness.fadehost.app</div>
</div>

<script>
(function () {
  var fuentes = [
    'https://nekos.life/api/v2/img/nsfw_neko',
    'https://api.waifu.pics/nsfw/neko',
    'https://nekobot.xyz/api/image?type=hentai',
    'https://api.waifu.pics/nsfw/hentai'
  ];
  var capas = [document.getElementById('capa1'), document.getElementById('capa2')];
  var usadas = {};

  function pedir(indice, capa) {
    if (indice >= fuentes.length) return;
    fetch(fuentes[indice], { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var u = d && (d.url || d.message || (d.results && d.results[0] && d.results[0].url));
        if (typeof u !== 'string' || u.indexOf('http') !== 0 || usadas[u]) return pedir(indice + 1, capa);
        usadas[u] = 1;
        var img = new Image();
        img.onload = function () { capa.style.backgroundImage = 'url("' + u + '")'; };
        img.onerror = function () { pedir(indice + 1, capa); };
        img.src = u;
      })
      .catch(function () { pedir(indice + 1, capa); });
  }

  pedir(0, capas[0]);
  pedir(1, capas[1]);

  var b = document.getElementById('entrar');
  b.addEventListener('click', function () {
    b.style.transform = 'scale(.97)';
    setTimeout(function () { b.style.transform = ''; }, 160);
  });
})();
</script>
</body>
</html>`;
};