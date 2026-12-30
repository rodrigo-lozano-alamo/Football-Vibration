/* Motor del partido (P3: solo partidos REALES).
   No hay temporizador: directo.js consulta la API cada pocos segundos y entrega cada jugada nueva
   a P.procesar(). Esta parte decide qué hacer con cada evento (vibrar, narrar, avisar). */
(function (FV) {
  'use strict';

  var P = FV.partido = { e: null };   // e = estado del partido en curso (null si no hay)

  function minuscula(texto) { return texto.charAt(0).toLowerCase() + texto.slice(1); }

  P.buscar = function (id) { return FV.directo.buscar(id); };

  P.marcadorTexto = function (marcador) {
    var e = P.e;
    return e.p.local + ' ' + marcador[0] + ', ' + e.p.visitante + ' ' + marcador[1];
  };

  /* Minuto con el añadido: «90+4». Sin él, el descuento parecía un reloj parado en el 45 o en el 90. */
  function minuto(min, anadido) { return anadido ? min + '+' + anadido : String(min); }
  P.minutoTexto = function () { return minuto(P.e.minMostrado, P.e.anadidoMostrado); };
  P.minutoDe = function (ev) { return minuto(ev.min, ev.anadido); };

  /* Hacia qué lado ataca cada equipo: la API no lo indica, así que la app no lo dice
     (mejor callar que dar una indicación que puede ser falsa). Se deja el gancho por si una fuente futura lo da. */
  P.textoAtaque = function () { return ''; };

  /* ---------- Ciclo de vida ----------
     Devuelve una promesa que se resuelve cuando ha llegado el primer detalle del partido. */
  P.iniciar = function (id) {
    var p = P.buscar(id);
    var min = p.minutoInicial || 0;
    var marcador = p.marcadorInicial.slice();
    p.eventos = [];
    P.e = {
      p: p,
      min: min,                       // minuto real del partido
      anadido: p.anadidoInicial || 0, // minutos de descuento jugados (el 4 de «90+4»)
      descuento: null,                // { parte, minutos } anunciado por el árbitro
      marcador: marcador,             // marcador real
      minMostrado: min,               // lo que ve el usuario (se congela sin internet)
      anadidoMostrado: p.anadidoInicial || 0,
      marcadorMostrado: marcador.slice(),
      parte: min >= 46 ? 2 : 1,
      enDescanso: false,
      internet: true,
      sinActualizarDesde: null,
      ultimo: null,                   // último evento, para «Repetir último evento»
      finalizado: false,
      balon: [50, 50],
      sinEmpezar: p.estado === 'pre'
    };
    // App Android: la pantalla no se apaga durante el partido (si se apagara, el sistema podría parar la app).
    if (FV.nativo) FV.nativo.pantallaEncendida(true);
    return FV.directo.seguir();
  };

  P.detener = function () {
    if (FV.directo) FV.directo.detener();
    if (FV.nativo) FV.nativo.pantallaEncendida(false);
    FV.vaciarVibraciones();
    P.e = null;
  };

  /* Pide el partido ya, sin esperar a la siguiente consulta (botón de las herramientas de prueba). */
  P.saltar = function () {
    if (P.e && !P.e.finalizado) FV.directo.consultarYa();
  };

  /* ---------- Eventos ---------- */
  function procesar(ev) {
    var e = P.e;
    if (ev.marcador) e.marcador = ev.marcador.slice();
    if (ev.tipo === 'conexion-perdida') { P.cortarInternet(); return; }
    if (ev.tipo === 'conexion-recuperada') { P.recuperarInternet(); return; }

    if (ev.tipo === 'final') {
      if (!e.internet) P.recuperarInternet();
      e.finalizado = true;
      if (FV.directo) FV.directo.detener();
      e.minMostrado = e.min;
      e.anadidoMostrado = e.anadido;
      e.marcadorMostrado = e.marcador.slice();
      FV.detenerLectura(true);
      // El final se anuncia por voz y texto, sin patrón de vibración.
      FV.ir('final', {}, { raiz: true });
      FV.narrar('Final del partido. ' + P.marcadorTexto(e.marcador) + '.');
      return;
    }

    /* Sin internet los eventos no llegan: no vibran ni se narran.
       Al recuperar la conexión NO se reproducen (R9.5.3); solo se anuncia el marcador actual (D-07). */
    if (!e.internet) return;

    if (ev.balon) e.balon = ev.balon;

    if (FV.EVENTOS_DEPORTIVOS.indexOf(ev.tipo) !== -1) { P.emitir(ev); return; }

    if (ev.tipo === 'comentario') {
      // Los comentarios solo se narran en el nivel «Detallada» (R9.4.1, R9.6.1).
      if (FV.prefs.narracion === 'detallada' && !FV.lecturaActiva()) FV.narrar(ev.largo);
    } else if (ev.tipo === 'inicio') {
      e.sinEmpezar = false;
      e.ultimo = { texto: ('Empieza el partido. ' + P.textoAtaque()).trim(), min: minuto(e.min, e.anadido) };
      FV.vibrar('confirmacion', 'movil');
      FV.narrar(e.ultimo.texto);
    } else if (ev.tipo === 'descanso') {
      e.enDescanso = true;
      e.ultimo = { texto: 'Descanso. ' + P.marcadorTexto(e.marcador) + '.', min: minuto(e.min, e.anadido) };
      FV.narrar(e.ultimo.texto);
    } else if (ev.tipo === 'segunda-parte') {
      // Aviso de cambio de campo: evita que el usuario siga el balón con el mapa mental al revés (T5).
      e.enDescanso = false;
      e.parte = 2;
      e.ultimo = { texto: ('Empieza la segunda parte. ' + P.textoAtaque()).trim(), min: minuto(e.min, e.anadido) };
      FV.vibrar('confirmacion', 'movil');
      FV.narrar(e.ultimo.texto);
    } else if (ev.tipo === 'descuento') {
      // Se dice en todos los niveles: saber cuánto queda es básico para seguir el final de cada parte.
      FV.narrar('Descuento: ' + (ev.minutos === 1 ? '1 minuto añadido.' : ev.minutos + ' minutos añadidos.'));
    } else if (ev.tipo === 'autor-gol') {
      // El gol ya vibró: solo se completa el texto, sin repetir el patrón.
      if (e.ultimo && e.ultimo.id === ev.id) e.ultimo.texto = ev.texto;
      FV.narrar(ev.texto);
    }
  }

  P.procesar = procesar;

  /* Emite un evento deportivo: primero el patrón (canal principal) y después la narración (complemento). */
  P.emitir = function (ev) {
    var e = P.e;
    var texto = FV.prefs.narracion === 'minima' ? ev.corto : ev.largo;
    FV.vibrar(ev.tipo, 'accesorio');
    e.ultimo = { id: ev.id, tipo: ev.tipo, texto: texto, min: ev.min == null ? minuto(e.min, e.anadido) : P.minutoDe(ev) };

    var dicho = texto;
    // Si las vibraciones están en pausa, se recuerda en cada evento (T7).
    if (FV.sesion.vibracionesPausa) dicho += ' Vibraciones en pausa.';
    // Un evento interrumpe el resumen y se distingue de él con «En directo» (T8).
    if (FV.detenerLectura()) dicho = 'En directo: ' + minuscula(dicho);
    FV.narrar(dicho);
  };

  /* Evento lanzado a mano desde el simulador. */
  P.eventoManual = function (tipo) {
    var nombre = FV.PATRONES[tipo].nombre;
    if (!P.e || !P.e.internet || P.e.finalizado) {
      FV.vibrar(tipo, 'auto');
      return;
    }
    var texto = nombre + ' (lanzado desde el simulador).';
    P.emitir({ tipo: tipo, corto: texto, largo: texto });
    FV.alCambiarPartido();
  };

  /* Repite el último evento: patrón + narración, que empieza siempre por «Repetición:» (D-08). */
  P.repetir = function () {
    var e = P.e;
    if (!e || !e.ultimo) { FV.avisar('Aún no hay ningún evento.'); return; }
    if (e.ultimo.tipo) FV.vibrar(e.ultimo.tipo, 'accesorio', true);
    FV.narrar('Repetición: ' + minuscula(e.ultimo.texto));
  };

  /* Frases del resumen. Empieza siempre por «Resumen» y nunca vibra. */
  P.frasesResumen = function () {
    var e = P.e;
    var frases = ['Resumen.'];
    e.p.eventos.forEach(function (ev) {
      if (ev.min <= e.minMostrado && ['gol', 'golAnulado', 'penalti'].indexOf(ev.tipo) !== -1) {
        frases.push('Minuto ' + P.minutoDe(ev) + ': ' + minuscula(ev.largo));
      }
    });
    if (frases.length === 1) frases.push('Todavía no ha habido goles ni penaltis.');
    frases.push((e.finalizado ? 'Resultado final: ' : 'Marcador actual: ') + P.marcadorTexto(e.marcadorMostrado) + '.');
    return frases;
  };

  /* ---------- Conexión a internet ---------- */
  P.cortarInternet = function () {
    var e = P.e;
    if (!e || !e.internet || e.finalizado) return;
    e.internet = false;
    e.sinActualizarDesde = P.minutoTexto();
    FV.detenerLectura();

    /* El aviso sale SIEMPRE del móvil: vibración + voz + texto (R9.5.2).
       El accesorio solo repite el aviso si sigue conectado. */
    FV.vibrar('tecnico', 'movil');
    var conectado = FV.sesion.accesorio === 'conectado';
    if (conectado) FV.vibrar('tecnico', 'accesorio');

    FV.mostrarAviso(
      'Sin conexión a internet: el partido no se actualiza. Comprueba que tienes wifi o datos móviles y que el modo avión está apagado. Sigo intentando reconectar.' +
        (conectado ? ' El accesorio sigue conectado.' : ''),
      [
        { texto: 'Reintentar', principal: true, accion: P.reintentar },
        { texto: 'Finalizar sesión', accion: FV.pedirFinalizar }
      ],
      'fallo'
    );
    FV.alCambiarPartido();
  };

  P.reintentar = function () {
    // Se vuelve a pedir el partido al momento.
    if (P.e) FV.directo.consultarYa();
    if (P.e && !P.e.internet) FV.avisar('Todavía sin conexión. Comprueba el wifi o los datos móviles. Sigo intentándolo; te avisaré cuando vuelva.');
  };

  P.recuperarInternet = function () {
    var e = P.e;
    if (!e || e.internet) return;
    e.internet = true;
    e.sinActualizarDesde = null;
    e.minMostrado = e.min;
    e.anadidoMostrado = e.anadido;
    e.marcadorMostrado = e.marcador.slice();
    // Sin patrones atrasados: una sola confirmación y el estado actual.
    FV.vibrar('confirmacion', 'movil');
    FV.mostrarAviso(
      'Conexión recuperada. Marcador: ' + P.marcadorTexto(e.marcador) + ', minuto ' + P.minutoTexto() + '.',
      [{ texto: 'Cerrar aviso', accion: FV.cerrarAviso }],
      'recuperado'
    );
    FV.sim.actualizar();
    FV.alCambiarPartido();
  };

  /* ---------- Batería del accesorio (R9.3.5, R9.5.1) ----------
     El aviso es proactivo y sale del móvil: el usuario no tiene que abrir «Estado» para enterarse. */
  P.gastarBateria = function (cantidad) {
    var s = FV.sesion;
    var antes = s.bateria == null ? 100 : s.bateria;    // batería desconocida: se parte del 100 % (solo para probar el aviso)
    s.bateria = Math.max(1, antes - cantidad);
    if (antes >= 20 && s.bateria < 20) {
      FV.vibrar('tecnico', 'movil');
      FV.mostrarAviso('Batería del accesorio baja: ' + s.bateria + ' %. Puede apagarse antes de que acabe el partido.',
        [{ texto: 'Cerrar aviso', accion: FV.cerrarAviso }], 'fallo');
    }
  };

  /* ---------- Accesorio ---------- */
  P.desconectarAccesorio = function () {
    var s = FV.sesion;
    if (s.accesorio !== 'conectado') return;
    s.accesorio = 'desconectado';
    s.dispositivo = null;
    FV.bt.desconectar();          // si la desconexión es simulada, se corta también el enlace real
    // El accesorio desconectado no puede avisar: lo hace el móvil.
    FV.vibrar('tecnico', 'movil');
    var enPartido = P.e && !P.e.finalizado;
    var botones = [{
      texto: 'Volver a conectar el accesorio', principal: true,
      accion: function () { FV.cerrarAviso(); FV.ir('conectar', { estado: 'buscando', volverAlPartido: enPartido }); }
    }];
    if (enPartido) {
      botones.push({
        texto: 'Seguir solo con el móvil (beta)',
        accion: function () {
          s.soloMovil = true;
          FV.cerrarAviso();
          FV.avisar('Sigues solo con el móvil. Función en desarrollo: no hay posición del balón.');
          FV.sim.actualizar();
          FV.alCambiarPartido();
        }
      });
      botones.push({ texto: 'Finalizar sesión', accion: FV.pedirFinalizar });
    } else {
      botones.push({ texto: 'Cerrar aviso', accion: FV.cerrarAviso });
    }
    FV.mostrarAviso(
      'El accesorio se ha desconectado. Comprueba que está encendido, con batería y cerca del móvil, y vuelve a conectarlo.' + (enPartido ? ' Seguirás oyendo la narración.' : ''),
      botones, 'fallo'
    );
    FV.sim.actualizar();
    if (FV.actual() === 'inicio' || FV.actual() === 'estado') FV.repintar();
    FV.alCambiarPartido();
  };
})(window.FV);
