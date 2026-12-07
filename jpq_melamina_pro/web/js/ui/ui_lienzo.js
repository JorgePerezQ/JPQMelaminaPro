/**
 * ==============================================================================
 * Archivo: jpq_melamina_pro/web/js/ui/ui_lienzo.js
 * Descripción: Punto de arranque de la capa de interfaz moderna de JPQMelaminaPro.
 *              Inicializa en orden los módulos de UI (eventos, chips, dock,
 *              inspector contextual, manijas de cotas, paleta de comandos, modo
 *              guiado y gestor de modos) y arranca el sincronizador de estado.
 *
 *              Capa 100% ADITIVA: se carga DESPUÉS de app.js y solo consume su
 *              estado (AppState), sus handlers y el motor real Preview3D.
 *              Si app.js no está disponible, la capa se desactiva sin errores.
 * ==============================================================================
 */
(function () {
  'use strict';

  var NS = window.JPQ_UI;

  /**
   * Inicializa todos los módulos de la interfaz moderna.
   * Se ejecuta después del DOMContentLoaded de app.js (registrado antes).
   */
  function iniciar() {
    if (!NS || !NS.estado || !NS.estado()) return;

    NS.Eventos.init();
    NS.Chips.init();
    NS.Dock.init();
    NS.Inspector.init();
    NS.Manija.init();
    NS.Comandos.init();
    NS.Guiado.init();

    /* El gestor de modos se inicializa al final: aplica el modo persistido
       y notifica a todos los módulos ya suscritos. */
    NS.Modos.init();

    /* Sincronizador de estado: mantiene la UI alineada con AppState. */
    window.setInterval(function () {
      NS.emitir();
    }, NS.CONST.INTERVALO_SYNC_MS);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', iniciar);
  } else {
    iniciar();
  }
})();
