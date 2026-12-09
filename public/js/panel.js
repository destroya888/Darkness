(function () {
  'use strict';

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
})();