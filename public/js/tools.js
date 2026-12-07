'use strict';

const boton = document.getElementById('copiarSalida');
const salida = document.getElementById('salida');
if (boton && salida) {
  boton.addEventListener('click', () => {
    navigator.clipboard.writeText(salida.textContent).then(
      () => { boton.textContent = 'Copiado'; setTimeout(() => { boton.textContent = 'Copiar'; }, 1500); },
      () => {}
    );
  });
}