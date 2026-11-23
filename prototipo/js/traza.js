/* Registro de la prueba de usabilidad (Práctica 3). HERRAMIENTA DE EVALUACIÓN: no forma parte del producto.
   Solo registra cuando el modo prueba está activado (desde las herramientas de prueba o con «?prueba» en la dirección).
   Guarda, con la hora, qué pantallas se visitan, qué botones se pulsan, los errores de validación,
   los diálogos, los patrones emitidos y las respuestas de la práctica. Así el moderador puede comprobar
   después los tiempos y errores que anotó a mano.
   Los datos se quedan en este navegador (localStorage) y no incluyen datos personales: solo un código (U1, U2…). */
(function (FV) {
  'use strict';

  var CLAVE = 'football-vibration-traza';
  var MAXIMO = 3000;              // límite de entradas para no llenar el almacenamiento
  var T = FV.traza = { activa: false, participante: '', inicio: null, entradas: [] };

  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify({ activa: T.activa, participante: T.participante, inicio: T.inicio, entradas: T.entradas })); }
    catch (e) { /* sin almacenamiento: el registro solo vive mientras la página esté abierta */ }
  }

  function cargar() {
    try {
      var datos = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (datos) { T.activa = !!datos.activa; T.participante = datos.participante || ''; T.inicio = datos.inicio; T.entradas = datos.entradas || []; }
    } catch (e) { /* datos corruptos o sin almacenamiento: se empieza de cero */ }
  }

  /* Añade una entrada: tipo y detalle. «t» son los milisegundos desde el inicio de la prueba. */
  T.anotar = function (tipo, detalle) {
    if (!T.activa) return;
    if (T.entradas.length >= MAXIMO) return;
    var ahora = Date.now();
    if (!T.inicio) T.inicio = ahora;
    T.entradas.push({ t: ahora - T.inicio, tipo: tipo, pantalla: FV.actual ? FV.actual() : null, detalle: detalle || null });
    guardar();
  };

  T.empezar = function (participante) {
    T.activa = true;
    T.participante = participante || '';
    T.inicio = Date.now();
    T.entradas = [];
    T.anotar('inicio-prueba', { participante: T.participante });
  };

  T.parar = function () { T.anotar('fin-prueba'); T.activa = false; guardar(); };

  T.borrar = function () {
    T.activa = false; T.participante = ''; T.inicio = null; T.entradas = [];
    try { localStorage.removeItem(CLAVE); } catch (e) { /* nada que borrar */ }
  };

  /* Marca manual del moderador: «empieza la tarea A», «termina la tarea A»… */
  T.marcar = function (texto) { T.anotar('marca', { texto: texto }); };

  /* ---------- Resumen automático ----------
     Calcula los datos que se pueden medir sin observador:
     - Puesta en marcha: desde el primer toque hasta llegar a Partido (o Ponerse al día).
     - Errores de validación, «Volver», reintentos y avisos de «Primero pulsa Reproducir patrón».
     - Aciertos de la práctica por patrón.
     - Tiempo de reacción: desde un evento del partido hasta el siguiente control rápido pulsado. */
  T.resumen = function () {
    var e = T.entradas;
    var r = { participante: T.participante, entradas: e.length, puestaEnMarcha: null, erroresValidacion: 0, volver: 0,
      reintentos: 0, dialogos: 0, practica: {}, reacciones: [], pantallas: [], tareas: {} };
    var primerToque = null;
    var ultimoEvento = null;
    e.forEach(function (x) {
      if (x.tipo === 'toque' && primerToque === null) primerToque = x.t;
      // Si el moderador marca el inicio de la tarea, se cuenta desde esa marca (más fiel al cronómetro).
      if (x.tipo === 'marca' && /^Inicio/.test(x.detalle.texto) && r.puestaEnMarcha === null) primerToque = x.t;
      if (x.tipo === 'pantalla') {
        r.pantallas.push(x.detalle.nombre);
        if (r.puestaEnMarcha === null && primerToque !== null && (x.detalle.nombre === 'partido' || x.detalle.nombre === 'aldia')) {
          r.puestaEnMarcha = Math.round((x.t - primerToque) / 100) / 10;
        }
      }
      // Duración de cada tarea marcada por el moderador (Inicio de tarea n → Fin de tarea n).
      if (x.tipo === 'marca') {
        var m = x.detalle.texto.match(/^(Inicio|Fin) de tarea (\d+)/);
        if (m && m[1] === 'Inicio') r.tareas[m[2]] = { inicio: x.t, segundos: null };
        if (m && m[1] === 'Fin' && r.tareas[m[2]]) r.tareas[m[2]].segundos = Math.round((x.t - r.tareas[m[2]].inicio) / 100) / 10;
      }
      if (x.tipo === 'error-validacion') r.erroresValidacion += 1;
      if (x.tipo === 'volver') r.volver += 1;
      if (x.tipo === 'dialogo') r.dialogos += 1;
      if (x.tipo === 'toque' && /reintent/i.test(x.detalle.accion + ' ' + x.detalle.texto)) r.reintentos += 1;
      if (x.tipo === 'practica') {
        var p = r.practica[x.detalle.correcta] = r.practica[x.detalle.correcta] || { intentos: 0, aciertos: 0, confundidoCon: [] };
        p.intentos += 1;
        if (x.detalle.acierto) p.aciertos += 1; else p.confundidoCon.push(x.detalle.elegida);
      }
      if (x.tipo === 'evento-partido') ultimoEvento = x;
      if (x.tipo === 'toque' && ultimoEvento && x.pantalla === 'partido' &&
          ['repetir', 'vibraciones', 'narracion', 'volMenos', 'volMas', 'nivel'].indexOf(x.detalle.accion) !== -1) {
        r.reacciones.push({ evento: ultimoEvento.detalle.tipo, control: x.detalle.accion, segundos: Math.round((x.t - ultimoEvento.t) / 100) / 10 });
        ultimoEvento = null;
      }
    });
    return r;
  };

  T.exportar = function () {
    return JSON.stringify({ tipo: 'traza-football-vibration', version: 3, participante: T.participante,
      fecha: T.inicio ? new Date(T.inicio).toISOString() : null, resumen: T.resumen(), entradas: T.entradas }, null, 1);
  };

  /* ---------- Enganches ----------
     Se envuelven las funciones de app.js sin cambiar su comportamiento. */
  cargar();
  if (/[?&]prueba\b/.test(window.location.search) && !T.activa) {
    var m = window.location.search.match(/[?&]prueba=([A-Za-z0-9_-]{1,12})/);
    T.empezar(m ? m[1] : '');
  }

  var ir = FV.ir;
  FV.ir = function (nombre, params) {
    ir.apply(FV, arguments);
    var titulo = document.getElementById('titulo');
    T.anotar('pantalla', { nombre: nombre, titulo: titulo ? titulo.textContent : '', estado: params && params.estado || null });
  };

  var volver = FV.volver;
  FV.volver = function () {
    T.anotar('volver');
    volver.apply(FV, arguments);
    T.anotar('pantalla', { nombre: FV.actual(), titulo: (document.getElementById('titulo') || {}).textContent || '' });
  };

  var validar = FV.validar;
  FV.validar = function (formulario) {
    var valido = validar.apply(FV, arguments);
    if (!valido) T.anotar('error-validacion', { formulario: formulario.dataset.form || '' });
    return valido;
  };

  var dialogo = FV.dialogo;
  FV.dialogo = function (titulo) {
    T.anotar('dialogo', { titulo: titulo });
    dialogo.apply(FV, arguments);
  };

  var avisar = FV.avisar;
  FV.avisar = function (texto) {
    T.anotar('aviso', { texto: texto });
    avisar.apply(FV, arguments);
  };

  var vibrar = FV.vibrar;
  FV.vibrar = function (clave, origen) {
    var emitido = vibrar.apply(FV, arguments);
    var patron = FV.PATRONES[clave];
    if (patron && patron.deportivo && origen !== 'practica') T.anotar('evento-partido', { tipo: clave, emitido: emitido });
    return emitido;
  };

  /* Toques en cualquier botón de la app (no en las herramientas de prueba). */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('button');
    if (!b || b.closest('.simulador')) return;
    T.anotar('toque', { accion: b.dataset.accion || b.id || 'boton', texto: b.textContent.trim().slice(0, 60) });
  }, true);
})(window.FV);
