/* Sistema de patrones de vibración.
   Valores en ms para navigator.vibrate(): vibra, pausa, vibra…
   Los patrones se distinguen por RITMO y DURACIÓN, no por intensidad, y ninguno es el principio de otro. */
(function (FV) {
  'use strict';

  FV.PATRONES = {
    gol:          { nombre: 'Gol',          ms: [600, 150, 600, 150, 600],        ritmo: 'largo, largo, largo',       deportivo: true },
    golAnulado:   { nombre: 'Gol anulado',  ms: [1200, 200, 150, 100, 150],       ritmo: 'muy largo, corto, corto',   deportivo: true },
    falta:        { nombre: 'Falta',        ms: [150, 100, 150],                  ritmo: 'corto, corto',              deportivo: true },
    corner:       { nombre: 'Córner',       ms: [150, 100, 500],                  ritmo: 'corto, largo',              deportivo: true },
    penalti:      { nombre: 'Penalti',      ms: [500, 150, 150, 150, 500],        ritmo: 'largo, corto, largo',       deportivo: true },
    tecnico:      { nombre: 'Aviso técnico', ms: [80, 80, 80, 80, 80, 80, 80],    ritmo: 'cuatro pulsos rápidos' },
    confirmacion: { nombre: 'Confirmación', ms: [60],                             ritmo: 'un toque' },
    prueba:       { nombre: 'Vibración de prueba', ms: [400],                     ritmo: 'un pulso' }
  };
  FV.EVENTOS_DEPORTIVOS = ['gol', 'golAnulado', 'falta', 'corner', 'penalti'];

  /* Comprobación de compatibilidad: en iOS (Safari) navigator.vibrate no existe. */
  FV.vibracionDisponible = (FV.nativo && FV.nativo.disponible) ||
    (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function');

  /* ---------- Sonido de los eventos (opción del usuario, P3) ----------
     Pitidos con el MISMO ritmo que la vibración. Sirve en iPhone (la web no puede vibrar), a quien nota poco
     la vibración y como refuerzo en casa. En el estadio no se recomienda: el ruido lo tapa (P1, contexto de uso).
     El navegador solo deja crear el audio después de un toque del usuario: se prepara en el primer toque. */
  var audio = null;
  function prepararAudio() {
    if (!audio) {
      var Contexto = window.AudioContext || window.webkitAudioContext;
      if (Contexto) { try { audio = new Contexto(); } catch (e) { audio = null; } }
    }
    if (audio && audio.state === 'suspended') audio.resume();
  }
  document.addEventListener('click', function () { if (FV.prefs.sonido) prepararAudio(); }, true);

  FV.sonarPatron = function (ms) {
    prepararAudio();
    if (!audio) return false;
    var t = audio.currentTime + 0.02;
    ms.forEach(function (duracion, i) {
      if (i % 2 === 0) {
        var oscilador = audio.createOscillator();
        var volumen = audio.createGain();
        oscilador.type = 'triangle';
        oscilador.frequency.value = 440;
        volumen.gain.value = 0.15 + 0.1 * (FV.prefs.volumen || 3);
        oscilador.connect(volumen);
        volumen.connect(audio.destination);
        oscilador.start(t);
        oscilador.stop(t + duracion / 1000);
      }
      t += duracion / 1000;
    });
    return true;
  };

  /* «Pulsos reforzados»: los pulsos (posiciones pares) duran x1,5; las pausas no cambian.
     Sirve a quien tiene menos sensibilidad táctil, como Manuel. */
  FV.patronMs = function (clave) {
    var ms = FV.PATRONES[clave].ms;
    if (!FV.prefs.reforzado) return ms.slice();
    if (clave === 'confirmacion') return [100];
    return ms.map(function (valor, i) { return i % 2 === 0 ? Math.round(valor * 1.5) : valor; });
  };

  /* ---------- Cola de patrones ----------
     El motor de vibración solo reproduce un patrón a la vez: el nuevo corta al anterior. Si en la misma consulta
     llegaban dos jugadas (o el usuario tocaba un botón), el primer patrón quedaba a medias y no se reconocía.
     Ahora los eventos esperan su turno, con una pausa que los separa (evaluación de expertos, Práctica 3). */
  var PAUSA_ENTRE_PATRONES = 500;
  var cola = [];
  var temporizador = null;
  var ocupadoHasta = 0;
  var enCurso = null;

  function ocupado() { return Date.now() < ocupadoHasta; }

  function programarCola() {
    window.clearTimeout(temporizador);
    if (!cola.length) return;
    temporizador = window.setTimeout(function () {
      if (ocupado()) { programarCola(); return; }
      var sig = cola.shift();
      // Se vuelve a comprobar todo: mientras esperaba, el usuario puede haber pausado las vibraciones.
      emitir(sig.clave, sig.origen);
      programarCola();
    }, Math.max(0, ocupadoHasta - Date.now()));
  }

  /* Olvida los patrones que esperan (al terminar o cerrar el partido). */
  FV.vaciarVibraciones = function () { window.clearTimeout(temporizador); cola = []; };

  /* Emite un patrón, o lo pone a la cola si hay otro sonando.
     inmediata: lo ha pedido el usuario («Repetir último evento»), así que no espera. */
  FV.vibrar = function (clave, origen, inmediata) {
    var esEvento = (FV.PATRONES[clave].deportivo && origen !== 'practica') || clave === 'tecnico';
    if (ocupado() && !inmediata) {
      // Un toque de confirmación no puede cortar un evento: la acción ya se confirma con voz y texto.
      if (clave === 'confirmacion') return false;
      // El aviso técnico sale a la vez del móvil y del accesorio: es un único aviso, no dos seguidos.
      if (clave === 'tecnico' && enCurso === 'tecnico') return true;
      if (esEvento) {
        if (!puedeEmitir(clave, origen)) return false;
        cola.push({ clave: clave, origen: origen });
        programarCola();
        return true;
      }
    }
    return emitir(clave, origen);
  };

  function puedeEmitir(clave, origen) {
    var s = FV.sesion;
    if (origen === 'accesorio' && !s.soloMovil && s.accesorio !== 'conectado') return false;
    return !(FV.PATRONES[clave].deportivo && s.vibracionesPausa && origen !== 'practica');
  }

  /* Emite un patrón al momento.
     origen: 'accesorio' | 'movil' | 'auto' (accesorio si está conectado; si no, móvil).
     Devuelve true si se ha emitido.
     En el prototipo el móvil reproduce también los patrones del accesorio, porque no hay hardware. */
  function emitir(clave, origen) {
    var patron = FV.PATRONES[clave];
    var s = FV.sesion;
    var conectado = s.accesorio === 'conectado';

    if (origen === 'auto') origen = conectado ? 'accesorio' : 'movil';
    if (origen === 'accesorio') {
      if (s.soloMovil) origen = 'movil';          // modo beta: los eventos vibran en el móvil
      else if (!conectado) return false;          // un accesorio desconectado no puede vibrar (R9.5.2)
    }
    if (patron.deportivo && s.vibracionesPausa && origen !== 'practica') {
      FV.sim.registrar(origen, patron.nombre, null, 'no emitido: vibraciones en pausa');
      return false;
    }
    if (origen === 'practica') origen = conectado ? 'accesorio' : 'movil';

    var ms = FV.patronMs(clave);
    enCurso = clave;
    ocupadoHasta = Date.now() + ms.reduce(function (a, b) { return a + b; }, 0) + (clave === 'confirmacion' ? 0 : PAUSA_ENTRE_PATRONES);
    var nota = null;
    if (FV.nativo && FV.nativo.disponible) {
      /* App Android: vibración nativa con intensidad real. Los eventos usan la intensidad elegida por el usuario
         (en el producto final la aplicaría el accesorio); los toques de confirmación van suaves. */
      var amplitud = patron.deportivo || clave === 'prueba' ? FV.nativo.amplitud(FV.prefs.intensidad) : 120;
      if (clave === 'tecnico') amplitud = 255;
      FV.nativo.vibrar(ms, amplitud).catch(function () { FV.sim.registrar(origen, patron.nombre, ms, 'la vibración nativa ha fallado'); });
      nota = 'nativa, intensidad ' + amplitud + '/255';
    } else if (FV.vibracionDisponible) {
      /* navigator.vibrate devuelve false cuando el navegador rechaza la vibración
         (página sin ningún toque previo, dentro de un marco ajeno o en segundo plano).
         Se anota en el registro para poder diagnosticarlo desde el propio móvil. */
      var aceptada = false;
      try { aceptada = navigator.vibrate(ms); } catch (e) { aceptada = false; }
      if (!aceptada) nota = 'el navegador ha rechazado la vibración';
    }
    // Sonido de los eventos (opción del usuario). Los toques de confirmación no suenan, para no molestar.
    var conSonido = FV.prefs.sonido && clave !== 'confirmacion' && FV.sonarPatron(ms);
    if (conSonido) nota = (nota ? nota + ', ' : '') + 'con sonido';
    FV.sim.registrar(origen, patron.nombre, ms, nota);
    if (!conSonido) FV.sim.sonar(ms);   // apoyo sonoro opcional de las herramientas de prueba
    return true;
  }
})(window.FV);
