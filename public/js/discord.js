'use strict';

const invite = document.getElementById('invite');
const copiar = document.getElementById('copiarInvite');
const entrar = document.getElementById('entrar');

if (copiar && invite) {
  copiar.addEventListener('click', () => {
    navigator.clipboard.writeText(invite.textContent.trim()).then(
      () => { copiar.textContent = 'Copiado'; setTimeout(() => { copiar.textContent = 'Copiar'; }, 1500); },
      () => {}
    );
  });
}

if (entrar) {
  entrar.addEventListener('click', async e => {
    e.preventDefault();
    const res = await fetch('/discord', { headers: { accept: 'text/html' } });
    const html = await res.text();
    const match = html.match(/id="invite">([^<]+)</);
    if (match) {
      const url = match[1];
      invite.textContent = url;
      window.open(url, '_blank', 'noopener');
    } else {
      window.open(entrar.getAttribute('href'), '_blank', 'noopener');
    }
  });
}