/* Puente con la app Android (APK hecha con Capacitor). En el navegador no hace nada.
   Dentro de la APK, el plugin nativo «FootballVibration» (Java) da lo que la web no puede:
   - Vibración con INTENSIDAD real (amplitud 1–255), no solo duración (resuelve la limitación de navigator.vibrate).
   - Voz nativa de Android (TextToSpeech), porque el WebView de Android no siempre trae speechSynthesis.
   - Mantener la pantalla encendida durante el partido.
   Ver app-android/README.md. */
(function (FV) {
  'use strict';

  var cap = window.Capacitor;
  var N = FV.nativo = {
    disponible: !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform()),
    vozLista: false
  };

  /* Llama a un método del plugin. Devuelve siempre una promesa, aunque no estemos en la APK. */
  function llamar(metodo, opciones) {
    if (!N.disponible) return Promise.reject(new Error('no es la app nativa'));
    try {
      var plugin = cap.Plugins && cap.Plugins.FootballVibration;
      if (plugin && typeof plugin[metodo] === 'function') return plugin[metodo](opciones || {});
      if (typeof cap.nativePromise === 'function') return cap.nativePromise('FootballVibration', metodo, opciones || {});
    } catch (e) { return Promise.reject(e); }
    return Promise.reject(new Error('plugin no disponible'));
  }

  /* ms: patrón [vibra, pausa, vibra…]. amplitud: 1–255. */
  N.vibrar = function (ms, amplitud) { return llamar('vibrar', { ms: ms, amplitud: amplitud || 255 }); };
  N.hablar = function (texto, volumen) { return llamar('hablar', { texto: texto, volumen: volumen }); };
  N.callar = function () { return llamar('callar').catch(function () {}); };
  N.pantallaEncendida = function (activa) { return llamar('pantallaEncendida', { activa: !!activa }).catch(function () {}); };

  /* Intensidad de 1 a 5 (ajuste del usuario) → amplitud del motor de vibración. */
  N.amplitud = function (intensidad) { return Math.max(1, Math.min(255, Math.round(intensidad / 5 * 255))); };

  if (N.disponible) {
    llamar('info').then(function (info) {
      N.vozLista = !!info.voz;
      N.controlIntensidad = !!info.intensidad;
    }).catch(function () {});
  }
})(window.FV);
