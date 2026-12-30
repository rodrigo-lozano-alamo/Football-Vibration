/* Pantallas P05 Conectar accesorio, P06 Vibración y narración, P07 Práctica de patrones y P13 Estado del sistema. */
(function (FV) {
  'use strict';
  var ui = FV.ui;

  /* ---------- P05 Conectar accesorio ----------
     Bluetooth REAL (P3, js/bluetooth.js): al pulsar «Buscar dispositivos cercanos» se abre la ventana del sistema
     con los dispositivos que hay alrededor. La palabra «conectado» no aparece hasta que la conexión es real.
     Estados: buscando (inicio) · conectando · prueba · ayuda · conectado · error · bluetooth · permiso · nosoportado. */
  function estadoConexion(estado, p, extra) {
    var params = { estado: estado, volverAlPartido: p.volverAlPartido, elegido: p.elegido };
    if (extra) Object.keys(extra).forEach(function (k) { params[k] = extra[k]; });
    FV.ir('conectar', params, { reemplazar: true });
  }

  /* El dispositivo se ha desconectado solo (apagado, lejos o sin batería): avisa el móvil (R9.5.2). */
  function alDesconectarse() { FV.partido.desconectarAccesorio(); }

  function conectar(p) {
    var s = FV.sesion;
    s.accesorio = 'conectado';
    s.soloMovil = false;
    s.dispositivo = p.elegido;
    FV.prefs.emparejado = p.elegido.nombre;
    FV.prefs.emparejadoId = p.elegido.id;
    FV.guardarPrefs();
    estadoConexion('conectado', p);
    // Confirmación: el usuario nota que responde (en el prototipo vibra el móvil).
    FV.vibrar('confirmacion', 'accesorio');
    FV.sim.actualizar();
  }

  /* Error del Bluetooth → estado de la pantalla con un mensaje sin tecnicismos. */
  function mostrarFallo(e, p) {
    var codigo = e && e.codigo || 'fallo';
    if (codigo === 'apagado') estadoConexion('bluetooth', p);
    else if (codigo === 'permiso') estadoConexion('permiso', p);
    else if (codigo === 'nosoportado') estadoConexion('nosoportado', p);
    else estadoConexion('error', p, { motivo: codigo });
  }

  /* Conecta con el dispositivo elegido. «primeraVez»: hay que confirmar la vibración de prueba (T2). */
  function conectarCon(dispositivo, p, primeraVez) {
    p.elegido = dispositivo;
    estadoConexion('conectando', p);
    FV.bt.conectar(dispositivo, alDesconectarse).then(function () {
      if (FV.actual() !== 'conectar') { FV.bt.desconectar(); return; }   // el usuario canceló mientras tanto
      return FV.bt.leerBateria(dispositivo.id).then(function (nivel) {
        FV.sesion.bateria = nivel;          // null si el dispositivo no informa de su batería
        if (primeraVez) estadoConexion('prueba', p); else conectar(p);
      });
    }, function (e) {
      if (FV.actual() === 'conectar') mostrarFallo(e, p);
    });
  }

  /* Abre la ventana con los dispositivos cercanos. Tiene que llamarse desde un toque (lo exige el navegador). */
  function buscar(p, soloElGuardado) {
    FV.bt.elegir(soloElGuardado ? FV.prefs.emparejado : null).then(function (d) {
      var mismo = d.id === FV.prefs.emparejadoId || (soloElGuardado && d.nombre === FV.prefs.emparejado);
      conectarCon(d, p, !mismo);
    }, function (e) { mostrarFallo(e, p); });
  }

  function textoBateria() {
    var b = FV.sesion.bateria;
    return b == null ? '' : ' Batería al ' + b + ' %.';
  }

  var MOTIVOS = {
    cancelado: 'No has elegido ningún dispositivo. Pulsa «Buscar dispositivos cercanos» y elige el tuyo en la lista.',
    tiempo: 'No he podido conectar: el dispositivo no responde. Comprueba que está encendido y cerca del móvil.',
    elegir: 'Para volver a conectarlo, elígelo otra vez en la lista de dispositivos cercanos.',
    fallo: 'No he podido conectar con ese dispositivo. Comprueba que está encendido, cerca del móvil y que no está conectado a otro teléfono.'
  };

  FV.pantallas.conectar = {
    titulo: 'Conectar accesorio',
    volver: true,
    // El foco va al mensaje del estado, que es lo que ha cambiado.
    foco: '#mensaje',
    html: function (p) {
      var mensaje, botones;
      var guardado = FV.prefs.emparejado;
      var nombre = p.elegido ? FV.escapar(p.elegido.nombre) : '';
      var estado = p.estado;
      if (estado === 'buscando' && !FV.bt.modo) estado = 'nosoportado';
      switch (estado) {
        case 'conectando':
          mensaje = 'Conectando con «' + nombre + '»…';
          botones = '<div class="buscando" aria-hidden="true"><span></span><span></span><span></span></div>' +
            ui.boton('Cancelar', 'cancelar');
          break;
        case 'prueba':
          mensaje = ui.estado(true, 'Conectado con «' + nombre + '».') + ' Te acabo de enviar una vibración de prueba. ¿La has notado?';
          botones = ui.boton('Sí, la he notado', 'notada', 'principal') +
            ui.boton('No la he notado', 'noNotada') + ui.boton('Repetir vibración', 'repetir');
          break;
        case 'ayuda':
          mensaje = 'Sube la intensidad o prueba otra vez. Intensidad actual: ' + FV.prefs.intensidad + ' de 5.';
          botones = ui.boton('Repetir vibración', 'repetir', 'principal') +
            ui.boton('Subir intensidad', 'subir') + ui.boton('Volver', 'volver');
          break;
        case 'conectado':
          mensaje = ui.estado(true, 'Accesorio conectado: «' + FV.escapar(FV.prefs.emparejado) + '».' + textoBateria());
          if (p.volverAlPartido) {
            botones = ui.boton('Volver al partido', 'alPartido', 'principal');
          } else if (!FV.prefs.ultimaPractica) {
            /* Primera vez: se recomienda practicar. Sin práctica no se pueden reconocer
               los eventos por la vibración, que es el canal principal (Iteración 2). */
            mensaje += ' Aún no has practicado los patrones de vibración.';
            botones = ui.boton('Ajustar vibración y narración', 'ajustar') +
              ui.boton('Elegir partido sin practicar', 'partidos') +
              ui.boton('Practicar los patrones (recomendado)', 'practicar', 'principal');
          } else {
            botones = ui.boton('Ajustar vibración y narración', 'ajustar') +
              ui.boton('Usar mis ajustes y elegir partido', 'partidos', 'principal');
          }
          break;
        case 'error':
          // Mensajes sin tecnicismos: dicen qué pasa y qué hacer (perfil de Manuel).
          var puedeReintentar = p.elegido && p.motivo !== 'cancelado' && p.motivo !== 'elegir';
          mensaje = ui.estado(false, MOTIVOS[p.motivo] || MOTIVOS.fallo);
          botones = (puedeReintentar ? ui.boton('Reintentar', 'reintentar', 'principal') : '') +
            ui.boton('Buscar dispositivos cercanos', 'buscar', puedeReintentar ? '' : 'principal') + ui.boton('Volver', 'volver');
          break;
        case 'bluetooth':
          mensaje = ui.estado(false, 'El Bluetooth del móvil está apagado.') +
            (FV.bt.modo === 'nativo' ? ' Pulsa «Activar Bluetooth».' : ' Actívalo en los ajustes del móvil y vuelve a intentarlo.');
          botones = (FV.bt.modo === 'nativo' ? ui.boton('Activar Bluetooth', 'activarBt', 'principal') : ui.boton('Reintentar', 'buscar', 'principal')) +
            ui.boton('Volver', 'volver');
          break;
        case 'permiso':
          mensaje = ui.estado(false, 'La app no tiene permiso para buscar dispositivos cercanos.') +
            ' Dáselo en los ajustes de la app («Dispositivos cercanos» o «Bluetooth») y vuelve a intentarlo.';
          botones = (FV.bt.modo === 'nativo' ? ui.boton('Abrir los ajustes de la app', 'ajustesApp', 'principal') : '') +
            ui.boton('Reintentar', 'buscar') + ui.boton('Volver', 'volver');
          break;
        case 'nosoportado':
          mensaje = ui.estado(false, 'Este navegador no puede usar el Bluetooth.') +
            ' Pasa en iPhone y en algunos navegadores. Usa la app de Android, o Chrome en Android o en el ordenador.';
          botones = ui.boton('Seguir solo con el móvil <span class="etiqueta-beta">Beta</span>', 'soloMovil', 'principal') + ui.boton('Volver', 'volver');
          break;
        default:   // 'buscando': inicio de la conexión. La ventana de dispositivos se abre con un toque del usuario.
          if (guardado) {
            mensaje = 'Tu accesorio es «' + FV.escapar(guardado) + '». Enciéndelo y déjalo cerca del móvil.';
            botones = ui.boton('Buscar otro accesorio', 'buscar') +
              ui.boton('Conectar con «' + FV.escapar(guardado) + '»', 'guardado', 'principal');
          } else {
            mensaje = 'Enciende el accesorio y déjalo cerca del móvil. Al pulsar el botón se abrirá una ventana con los dispositivos Bluetooth cercanos: elige el tuyo.';
            botones = ui.boton('Cancelar', 'volver') + ui.boton('Buscar dispositivos cercanos', 'buscar', 'principal');
          }
      }
      return '<p id="mensaje" tabindex="-1">' + mensaje + '</p><div class="acciones">' + botones + '</div>';
    },
    alEntrar: function (p) {
      if (p.estado === 'prueba') FV.vibrar('prueba', 'movil');   // en el prototipo, la vibración de prueba sale del móvil
    },
    acciones: {
      volver: function () { FV.volver(); },
      cancelar: function (b, p) { FV.bt.desconectar(); estadoConexion('buscando', p); },
      buscar: function (b, p) { buscar(p, false); },
      /* Accesorio de siempre: en la app Android se conecta directamente; en el navegador hay que elegirlo
         otra vez en la ventana (Chrome solo muestra ese dispositivo). */
      guardado: function (b, p) {
        if (FV.bt.modo === 'nativo' && FV.prefs.emparejadoId) conectarCon({ id: FV.prefs.emparejadoId, nombre: FV.prefs.emparejado }, p, false);
        else buscar(p, true);
      },
      reintentar: function (b, p) {
        if (p.elegido) conectarCon(p.elegido, p, p.elegido.id !== FV.prefs.emparejadoId);
        else buscar(p, false);
      },
      activarBt: function (b, p) {
        FV.bt.activar().then(function () { FV.avisar('Bluetooth activado.'); estadoConexion('buscando', p); },
          function () { FV.avisar('El Bluetooth sigue apagado.'); });
      },
      ajustesApp: function () { FV.bt.abrirAjustesApp(); },
      soloMovil: function () {
        FV.sesion.soloMovil = true;
        FV.ir('partidos', {});
        FV.avisar('Sigues solo con el móvil. Función en desarrollo: no hay posición del balón.');
      },
      repetir: function (b, p) {
        if (p.estado === 'prueba') { FV.vibrar('prueba', 'movil'); FV.avisar('Vibración repetida.'); }
        else estadoConexion('prueba', p);
      },
      noNotada: function (b, p) { estadoConexion('ayuda', p); },
      subir: function () {
        var prefs = FV.prefs;
        if (prefs.intensidad < 5) prefs.intensidad += 1;
        FV.repintar('[data-accion="subir"]');
        FV.avisar('Intensidad ' + prefs.intensidad + ' de 5.');
      },
      // Solo tras la confirmación del usuario se da el accesorio por conectado (primera vez).
      notada: function (b, p) { conectar(p); },
      partidos: function () { FV.ir('partidos', {}, { raiz: false }); },
      ajustar: function () { FV.ir('vibracion', {}); },
      practicar: function () { FV.ir('practica', { modo: 'aprender' }); },
      alPartido: function () { FV.ir('partido', {}, { raiz: true }); }
    }
  };

  /* ---------- P06 Vibración y narración ----------
     Botones − y + en lugar de deslizadores: más fáciles con lector de pantalla y con poca precisión (D-10).
     Los cambios se aplican al momento para poder probarlos; «Guardar» los conserva y «Descartar» los deshace. */
  var copiaAjustes = null;
  var CAMPOS = ['intensidad', 'reforzado', 'sonido', 'volumen', 'narracion'];

  function hayCambios() {
    return copiaAjustes && CAMPOS.some(function (c) { return copiaAjustes[c] !== FV.prefs[c]; });
  }

  function ajuste(nombre, campo) {
    var minus = nombre.toLowerCase();
    return '<div role="group" aria-labelledby="g-' + campo + '">' +
      '<h2 id="g-' + campo + '">' + nombre + '</h2>' +
      '<div class="ajuste">' +
      '<button type="button" class="btn" data-accion="menos" data-campo="' + campo + '" aria-label="Bajar ' + minus + '">−</button>' +
      '<p id="v-' + campo + '">' + FV.prefs[campo] + ' de 5</p>' +
      '<button type="button" class="btn" data-accion="mas" data-campo="' + campo + '" aria-label="Subir ' + minus + '">+</button>' +
      '</div></div>';
  }

  function cambiar(boton, paso) {
    var campo = boton.dataset.campo;
    var prefs = FV.prefs;
    var nombre = campo === 'intensidad' ? 'Intensidad' : 'Volumen';
    var nuevo = prefs[campo] + paso;
    if (nuevo < 1 || nuevo > 5) {
      // En el límite también hay respuesta: el usuario sabe que el botón ha funcionado.
      FV.avisar(nombre + (paso > 0 ? ' al máximo: 5 de 5.' : ' al mínimo: 1 de 5.'));
      return;
    }
    prefs[campo] = nuevo;
    document.getElementById('v-' + campo).textContent = nuevo + ' de 5';
    FV.vibrar('confirmacion', 'movil');
    FV.avisar(nombre + ' ' + nuevo + ' de 5.');
  }

  function guardarAjustes(salir) {
    copiaAjustes = null;
    salir();
    FV.guardar('Ajustes guardados.');
  }

  FV.pantallas.vibracion = {
    titulo: 'Vibración y narración',
    volver: true,
    html: function () {
      var prefs = FV.prefs;
      return ajuste('Intensidad', 'intensidad') +
        ui.boton('Probar vibración', 'probar') +
        /* Interruptor: role="switch" + aria-checked. El estado va también escrito en el texto. */
        '<button type="button" class="btn" role="switch" data-accion="reforzado" aria-checked="' + prefs.reforzado + '" aria-describedby="ayuda-reforzado">' +
          /* El estado escrito es solo visual (aria-hidden): el lector ya lo dice con aria-checked.
             Así no se oye dos veces «activado» (Iteración 2). */
          'Pulsos reforzados<span aria-hidden="true">: <span id="t-reforzado">' + (prefs.reforzado ? 'activado' : 'desactivado') + '</span></span></button>' +
        '<p id="ayuda-reforzado">Vibraciones más largas, para notarlas mejor.</p>' +
        /* P3: sonido de los eventos, con el mismo ritmo que la vibración. */
        '<button type="button" class="btn" role="switch" data-accion="sonido" aria-checked="' + prefs.sonido + '" aria-describedby="ayuda-sonido">' +
          'Sonido de los eventos<span aria-hidden="true">: <span id="t-sonido">' + (prefs.sonido ? 'activado' : 'desactivado') + '</span></span></button>' +
        '<p id="ayuda-sonido">Pitidos con el mismo ritmo que la vibración.' + (FV.vibracionDisponible ? '' : ' Este móvil no vibra desde la app: actívalo para notar los eventos.') + '</p>' +
        ajuste('Volumen', 'volumen') +
        ui.grupo({ nombre: 'narracion', leyenda: 'Nivel de narración', valor: prefs.narracion, cambio: 'narracion',
          opciones: [['minima', 'Mínima: solo los eventos'], ['normal', 'Normal'], ['detallada', 'Detallada']] }) +
        '<div class="acciones">' +
        ui.boton('Practicar patrones', 'practica') +
        ui.boton('Guardar ajustes', 'guardar', 'principal') +
        '</div>';
    },
    alEntrar: function () {
      // Al volver de la práctica se conserva la copia original para poder descartar.
      if (!copiaAjustes) {
        copiaAjustes = {};
        CAMPOS.forEach(function (c) { copiaAjustes[c] = FV.prefs[c]; });
      }
    },
    /* Salir sin guardar: se pregunta antes de perder los cambios (T3). */
    antesDeVolver: function (p, salir) {
      if (!hayCambios()) { copiaAjustes = null; return true; }
      FV.dialogo('Tienes cambios sin guardar', '¿Qué quieres hacer con los cambios?', [
        { texto: 'Guardar', principal: true, accion: function () { guardarAjustes(salir); } },
        { texto: 'Descartar', accion: function () {
          CAMPOS.forEach(function (c) { FV.prefs[c] = copiaAjustes[c]; });
          copiaAjustes = null;
          salir();
          FV.avisar('Cambios descartados.');
        } },
        { texto: 'Seguir editando' }
      ]);
      return false;
    },
    acciones: {
      menos: function (b) { cambiar(b, -1); },
      mas: function (b) { cambiar(b, 1); },
      probar: function () {
        FV.vibrar('prueba', 'auto');
        FV.avisar('Vibración de prueba, intensidad ' + FV.prefs.intensidad + ' de 5.');
      },
      reforzado: function (b) {
        var prefs = FV.prefs;
        prefs.reforzado = !prefs.reforzado;
        b.setAttribute('aria-checked', String(prefs.reforzado));
        document.getElementById('t-reforzado').textContent = prefs.reforzado ? 'activado' : 'desactivado';
        FV.vibrar('confirmacion', 'movil');
        FV.avisar('Pulsos reforzados ' + (prefs.reforzado ? 'activados.' : 'desactivados.'));
      },
      sonido: function (b) {
        var prefs = FV.prefs;
        prefs.sonido = !prefs.sonido;
        b.setAttribute('aria-checked', String(prefs.sonido));
        document.getElementById('t-sonido').textContent = prefs.sonido ? 'activado' : 'desactivado';
        if (prefs.sonido) FV.sonarPatron(FV.patronMs('falta'));   // muestra de cómo suena
        FV.avisar('Sonido de los eventos ' + (prefs.sonido ? 'activado.' : 'desactivado.'));
      },
      narracion: function (campo) {
        FV.prefs.narracion = campo.value;
        FV.avisar('Nivel de narración: ' + campo.value.replace('minima', 'mínima') + '.');
      },
      practica: function () { FV.ir('practica', { modo: 'aprender' }); },
      guardar: function () { guardarAjustes(FV.volver); }
    }
  };

  /* ---------- P07 Práctica de patrones (R9.3.3) ----------
     Tres modos: aprender (notar cada patrón), test (adivinar) y resultado. */
  var practica = { orden: [], i: 0, fallos: [], respuesta: null, notado: false };

  function barajar(lista) {
    var copia = lista.slice();
    for (var i = copia.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = copia[i]; copia[i] = copia[j]; copia[j] = t;
    }
    return copia;
  }

  function empezarTest(claves) {
    practica = { orden: barajar(claves), i: 0, fallos: [], respuesta: null, notado: false };
    FV.ir('practica', { modo: 'test' }, { reemplazar: true });
  }

  function nombre(clave) { return FV.PATRONES[clave].nombre; }

  FV.pantallas.practica = {
    titulo: function (p) {
      if (p.modo === 'test') return 'Práctica: patrón ' + (practica.i + 1) + ' de ' + practica.orden.length;
      if (p.modo === 'resultado') {
        var total = practica.orden.length;
        return 'Resultado: ' + (total - practica.fallos.length) + ' de ' + total + ' aciertos';
      }
      return 'Practicar patrones';
    },
    volver: true,
    html: function (p) {
      if (p.modo === 'test') {
        var respuestas = FV.EVENTOS_DEPORTIVOS.map(function (clave) {
          return ui.boton(nombre(clave), 'responder', '', 'data-clave="' + clave + '"');
        }).join('');
        return ui.boton('Reproducir patrón', 'reproducir', 'principal grande') +
          '<h2 id="pregunta">¿Qué evento es?</h2>' +
          '<div class="pila" role="group" aria-labelledby="pregunta">' + respuestas + '</div>' +
          '<p id="correccion" tabindex="-1" hidden></p>' +
          '<div class="acciones" id="zona-siguiente" hidden>' + ui.boton('Siguiente', 'siguiente', 'principal') + '</div>';
      }
      if (p.modo === 'resultado') {
        var fallos = practica.fallos;
        var texto = fallos.length
          ? 'Has fallado: ' + fallos.map(nombre).join(', ').toLowerCase() + '.' +
            (FV.prefs.reforzado ? '' : ' Si te cuesta notarlos, activa «Pulsos reforzados» en Vibración y narración.')
          : 'Has reconocido todos los patrones.';
        return '<p>' + texto + '</p><div class="acciones">' +
          (fallos.length ? ui.boton('Repetir los fallados', 'fallados') : '') +
          ui.boton('Notar todos los patrones', 'aprender') +
          ui.boton('Terminar', 'terminar', 'principal') + '</div>';
      }
      var lista = FV.EVENTOS_DEPORTIVOS.map(function (clave) {
        return ui.boton('Notar el patrón de ' + nombre(clave).toLowerCase() +
          '<small>' + FV.PATRONES[clave].ritmo + '</small>', 'notar', '', 'data-clave="' + clave + '"');
      }).join('');
      return '<p>Pulsa cada evento para notar su vibración. Cuando los distingas, empieza la práctica.</p>' +
        '<div class="pila">' + lista + '</div>' +
        '<div class="acciones">' + ui.boton('Empezar la práctica', 'empezar', 'principal') + '</div>';
    },
    acciones: {
      // «practica»: vibra aunque las vibraciones del partido estén en pausa.
      notar: function (b) { FV.vibrar(b.dataset.clave, 'practica'); },
      empezar: function () { empezarTest(FV.EVENTOS_DEPORTIVOS); },
      reproducir: function () { practica.notado = true; FV.vibrar(practica.orden[practica.i], 'practica'); },
      responder: function (b) {
        if (practica.respuesta) return;             // ya respondido: se espera a «Siguiente»
        // No se puede responder sin haber notado el patrón: evita fallos por despiste (Iteración 2).
        if (!practica.notado) { FV.avisar('Primero pulsa «Reproducir patrón».'); return; }
        var correcta = practica.orden[practica.i];
        var acierto = b.dataset.clave === correcta;
        practica.respuesta = b.dataset.clave;
        if (!acierto) practica.fallos.push(correcta);
        // Registro de la prueba de usabilidad (P3): aciertos por patrón, para el criterio del 95 %.
        if (FV.traza) FV.traza.anotar('practica', { correcta: correcta, elegida: b.dataset.clave, acierto: acierto });
        // Corrección con texto e icono; recibe el foco para que el lector la lea.
        var p = document.getElementById('correccion');
        p.innerHTML = acierto
          ? ui.estado(true, 'Correcto: era ' + nombre(correcta).toLowerCase() + '.')
          : ui.estado(false, 'Era ' + nombre(correcta).toLowerCase() + '. Has elegido ' + nombre(b.dataset.clave).toLowerCase() + '.');
        p.hidden = false;
        document.getElementById('zona-siguiente').hidden = false;
        p.focus();
      },
      siguiente: function () {
        practica.i += 1;
        practica.respuesta = null;
        practica.notado = false;
        if (practica.i < practica.orden.length) { FV.ir('practica', { modo: 'test' }, { reemplazar: true }); return; }
        var total = practica.orden.length;
        var resultado = (total - practica.fallos.length) + ' de ' + total;
        FV.prefs.ultimaPractica = resultado;
        FV.guardarPrefs();
        FV.ir('practica', { modo: 'resultado' }, { reemplazar: true });
        // El resultado se anuncia en voz y texto (T3).
        FV.avisar(resultado + ' aciertos.');
      },
      fallados: function () { empezarTest(practica.fallos); },
      aprender: function () { FV.ir('practica', { modo: 'aprender' }, { reemplazar: true }); },
      terminar: function () { FV.volver(); }
    }
  };

  /* ---------- P13 Estado del sistema (R9.5.1) ----------
     Accesible desde cualquier pantalla con el botón fijo «Estado». No interrumpe el seguimiento. */
  FV.pantallas.estado = {
    titulo: 'Estado del sistema',
    volver: true, estado: false,
    html: function () {
      var s = FV.sesion;
      var e = FV.partido.e;
      var conectado = s.accesorio === 'conectado';
      var filas = [];

      filas.push('Accesorio: ' + (conectado ? ui.estado(true, 'conectado') + (s.dispositivo ? ' (' + FV.escapar(s.dispositivo.nombre) + ')' : '') :
        s.soloMovil ? 'no se usa (modo solo móvil, beta)' : ui.estado(false, 'sin conectar')));
      if (conectado) {
        filas.push('Batería del accesorio: ' + (s.bateria == null ? 'el dispositivo no informa de su batería' : s.bateria < 20 ? ui.estado(false, 'baja, ' + s.bateria + ' %') : s.bateria + ' %'));
      }
      filas.push('Vibraciones: ' + (s.vibracionesPausa ? '<span aria-hidden="true">⏸</span> en pausa' : 'activas'));
      filas.push('Narración: ' + (s.narracionPausa ? '<span aria-hidden="true">⏸</span> en pausa' : 'activa'));
      if (!e) filas.push('Datos del partido: no hay ningún partido en seguimiento');
      else if (e.finalizado) filas.push('Datos del partido: partido terminado');
      else if (e.internet) filas.push('Datos del partido: ' + ui.estado(true, 'en directo, minuto ' + FV.partido.minutoTexto()));
      else filas.push('Datos del partido: ' + ui.estado(false, 'sin actualizar desde el minuto ' + e.sinActualizarDesde));

      var botones = '';
      if (e && !e.internet) botones += ui.boton('Reintentar conexión', 'reintentar', 'principal');
      if (!conectado && !s.soloMovil) botones += ui.boton('Conectar accesorio', 'conectar', 'principal');

      return '<ul class="lista-estado"><li>' + filas.join('</li><li>') + '</li></ul>' +
        (botones ? '<div class="acciones">' + botones + '</div>' : '');
    },
    acciones: {
      reintentar: function () { FV.partido.reintentar(); },
      conectar: function () {
        var enPartido = !!(FV.partido.e && !FV.partido.e.finalizado);
        FV.cerrarAviso();
        FV.ir('conectar', { estado: 'buscando', volverAlPartido: enPartido }, { reemplazar: true });
      }
    }
  };
})(window.FV);
