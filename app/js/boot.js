// Classic (non-module) script: if the app cannot start, explain why instead of showing "Cargando…" forever.
(function () {
  function show(html) {
    var boot = document.getElementById('boot');
    if (boot) boot.innerHTML = html;
  }
  if (location.protocol === 'file:') {
    show(
      '<strong>La app no se abre con doble clic.</strong><br><br>' +
        'Los navegadores bloquean la app cuando se abre desde una carpeta del computador. ' +
        'Ábrela desde su dirección publicada (por ejemplo, la de Cloudflare Pages) o desde la vista previa.',
    );
    return;
  }
  setTimeout(function () {
    if (window.__marielisaStarted) return;
    show(
      '<strong>La app está tardando en abrir.</strong><br><br>' +
        'Revisa tu conexión y recarga la página. Si usas un navegador antiguo, actualízalo (Chrome, Safari o Edge recientes).<br><br>' +
        '<button type="button" id="boot-reload" style="padding:10px 18px;border-radius:10px;border:1px solid #8b3a62;background:#8b3a62;color:#fff">Recargar</button>',
    );
    var btn = document.getElementById('boot-reload');
    if (btn) btn.addEventListener('click', function () { location.reload(); });
  }, 8000);
})();
