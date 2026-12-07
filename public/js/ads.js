const FUENTES = [
  'https://nekobot.xyz/api/image?type=hentai',
  'https://api.waifu.pics/nsfw/waifu',
  'https://api.waifu.pics/nsfw/neko'
];

const slot = document.getElementById('ad-slot');
let cerrado = false;
let indice = 0;

function extraer(data) {
  if (!data) return null;
  if (typeof data.message === 'string' && data.message.startsWith('http')) return data.message;
  if (typeof data.url === 'string') return data.url;
  if (data.data && typeof data.data.url === 'string') return data.data.url;
  return null;
}

async function pedir() {
  for (let i = 0; i < FUENTES.length; i++) {
    const url = FUENTES[(indice + i) % FUENTES.length];
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) continue;
      const img = extraer(await res.json());
      if (img) {
        indice = (indice + i + 1) % FUENTES.length;
        return img;
      }
    } catch (e) {}
  }
  return null;
}

function pintar(src) {
  if (!slot || cerrado) return;
  slot.innerHTML = '';
  const img = document.createElement('img');
  img.src = src;
  img.alt = 'Anuncio';
  img.loading = 'lazy';
  img.addEventListener('error', () => { slot.hidden = true; });
  const bar = document.createElement('div');
  bar.className = 'ad-bar';
  const tag = document.createElement('span');
  tag.textContent = 'pausa';
  const x = document.createElement('button');
  x.type = 'button';
  x.textContent = '×';
  x.setAttribute('aria-label', 'Cerrar anuncio');
  x.addEventListener('click', () => { cerrado = true; slot.hidden = true; });
  bar.append(tag, x);
  slot.append(img, bar);
  slot.hidden = false;
}

async function ciclo() {
  if (cerrado) return;
  const src = await pedir();
  if (src) pintar(src);
}

setTimeout(() => {
  ciclo();
  setInterval(ciclo, 180000);
}, 12000);