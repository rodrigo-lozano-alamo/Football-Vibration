/* Panel de evaluación de usabilidad (Práctica 3). Herramienta del moderador, no del usuario final.
   Recoge: participantes, observación de tareas (tiempo, éxito, errores, comentarios), cuestionario
   (SUS + preguntas generales + preguntas de nuestras tareas + preguntas abiertas) y la evaluación
   heurística de los expertos. Calcula los resultados y los exporta en Markdown para la memoria.
   No inventa datos: todo lo que aparece en Resultados sale de lo que se ha registrado aquí. */
(function () {
  'use strict';

  var CLAVE = 'football-vibration-evaluacion';
  var VACIO = { version: 1, participantes: [], tareas: [], encuestas: [], expertos: [], heuristica: [], trazas: [] };
  var D = copia(VACIO);

  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function el(id) { return document.getElementById(id); }
  function esc(t) {
    return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function md(t) { return String(t == null ? '' : t).replace(/\|/g, '\\|').replace(/\r?\n/g, ' '); }
  function codigo(t) { return String(t || '').trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 12); }

  /* ---------- Contenido de la evaluación ---------- */

  /* Escenarios de prueba con usuarios (dos tareas críticas) y una tarea complementaria. */
  var TAREAS = {
    A: { nombre: 'A · Puesta en marcha (T2 + T4)', corto: 'Puesta en marcha', objetivo: 120,
      // [PARTIDO] y [EQUIPO]: el moderador los sustituye por un partido real de ese día (en juego o a punto de empezar).
      escenario: 'Acabas de llegar a tu asiento del estadio para ver el [PARTIDO]. Tu accesorio ya está emparejado de otra vez. Prepara la app para seguir el partido desde el estadio, apoyando al [EQUIPO]. Avísame cuando creas que ya está siguiendo el partido.' },
    B: { nombre: 'B · Identificar un evento y ajuste rápido (T6 + T7)', corto: 'Evento y ajuste rápido', objetivo: 30,
      escenario: 'Estás siguiendo el partido. En cuanto notes un aviso, dime qué ha pasado; si no estás seguro, puedes pedir que se repita. Después, imagina que un amigo empieza a hablarte: haz que la app deje de hablar sin que dejen de llegar las vibraciones.' },
    C: { nombre: 'C · Práctica de patrones (T3, complementaria)', corto: 'Práctica de patrones', objetivo: 300,
      escenario: 'Antes del partido quieres aprender las vibraciones. Entra en la práctica de patrones, nótalos y haz la prueba de los cinco.' }
  };

  var LIKERT = ['Totalmente en desacuerdo', 'En desacuerdo', 'Neutral', 'De acuerdo', 'Totalmente de acuerdo'];

  /* 25 afirmaciones Likert: 10 del SUS, 10 generales del modelo de la asignatura y 5 de nuestras tareas. */
  var PREGUNTAS = [
    'Creo que usaría esta aplicación con frecuencia.',
    'Considero que la aplicación es innecesariamente compleja.',
    'Me pareció fácil de usar.',
    'Creo que necesitaría ayuda técnica para poder usar la aplicación.',
    'Las funciones de la aplicación están bien integradas.',
    'Encontré demasiada inconsistencia en la aplicación.',
    'Imagino que la mayoría de las personas aprenderían a usar la aplicación rápidamente.',
    'Considero que la aplicación es muy engorrosa de usar.',
    'Me sentí seguro al usar la aplicación.',
    'Necesité aprender muchas cosas nuevas antes de poder usar la aplicación.',
    'Pude identificar fácilmente dónde estaba en la aplicación en todo momento.',
    'Los iconos y etiquetas fueron claros y fáciles de interpretar.',
    'Pude completar las tareas sin perderme en la navegación.',
    'El sistema me informó claramente de los errores cometidos.',
    'El feedback tras completar una acción fue suficiente y comprensible.',
    'Los tiempos de respuesta (carga, confirmación) me parecieron adecuados.',
    'El contraste, tamaño de letra y botones me permitieron interactuar cómodamente.',
    'La aplicación puede usarse fácilmente en diferentes dispositivos (móvil, tablet, PC).',
    'Pude realizar las acciones incluso en condiciones de distracción o presión.',
    'Estoy satisfecho con la experiencia general de uso del prototipo.',
    'Supe en todo momento si el accesorio estaba conectado o no.',
    'Cuando algo fallaba (accesorio no encontrado, sin conexión), el mensaje me dijo qué tenía que hacer.',
    'Pude distinguir qué evento había ocurrido solo por la vibración, sin necesitar el audio.',
    'Encontré el botón «Repetir último evento» sin tener que buscarlo.',
    'Pude pausar la narración o cambiar el volumen sin perder el hilo del partido.'
  ];
  var BLOQUES = [
    [0, 10, 'Sección 1 · Escala SUS (obligatoria)'],
    [10, 13, 'A · Claridad y navegación'],
    [13, 16, 'B · Feedback y respuesta del sistema'],
    [16, 19, 'C · Accesibilidad y comodidad'],
    [19, 20, 'D · Satisfacción global'],
    [20, 25, 'E · Preguntas sobre nuestras tareas']
  ];
  var ABIERTAS = [
    '¿Qué fue lo que más te gustó del prototipo?',
    '¿Qué fue lo que menos te gustó o encontraste más difícil?',
    'Si pudieras mejorar un aspecto de la aplicación, ¿cuál sería y por qué?',
    'Describe un momento concreto en el que sentiste frustración o confusión.',
    '¿Qué función o característica te hubiera resultado útil y no estaba presente?'
  ];

  var HEURISTICAS = [
    'N1 Visibilidad del estado del sistema', 'N2 Relación entre el sistema y el mundo real',
    'N3 Control y libertad del usuario', 'N4 Consistencia y estándares', 'N5 Prevención de errores',
    'N6 Reconocer antes que recordar', 'N7 Flexibilidad y eficiencia de uso', 'N8 Diseño estético y minimalista',
    'N9 Ayudar a reconocer, diagnosticar y recuperarse de errores', 'N10 Ayuda y documentación',
    'DU1 Uso equitativo', 'DU2 Flexibilidad en el uso', 'DU3 Uso simple e intuitivo', 'DU4 Información perceptible',
    'DU5 Tolerancia al error', 'DU6 Bajo esfuerzo físico', 'DU7 Tamaño y espacio para el uso'
  ];
  var PANTALLAS = ['General', 'P01 Bienvenida', 'P02 Cuestionario', 'P03 Perfil propuesto', 'P04 Inicio', 'P05 Conectar accesorio',
    'P06 Vibración y narración', 'P07 Práctica', 'P08 Elegir partido', 'P09 Entorno y canales', 'P10 Ponerse al día',
    'P11 Partido', 'P12 Ajustes del partido', 'P13 Estado del sistema', 'P14 Aviso de conexión', 'P15 Final del partido',
    'P16 Sesión finalizada', 'P17 Configuración'];
  var SEVERIDAD = ['0 · No es un problema', '1 · Cosmético', '2 · Menor', '3 · Mayor', '4 · Catástrofe'];
  var PERFILES = ['Ceguera total', 'Baja visión', 'Persona mayor con pérdida de visión', 'Sin discapacidad visual (perfil simulado)'];
  var RESULTADOS = { exito: 'Éxito', ayuda: 'Éxito con ayuda', fracaso: 'Fracaso' };

  /* ---------- Almacenamiento ---------- */
  function cargar() {
    try {
      var t = localStorage.getItem(CLAVE);
      if (t) D = Object.assign(copia(VACIO), JSON.parse(t));
    } catch (e) { D = copia(VACIO); }
  }
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(D)); return true; }
    catch (e) { avisar('No se ha podido guardar en este navegador. Exporta los datos para no perderlos.'); return false; }
  }

  function avisar(texto) {
    var r = el('panel-avisos');
    r.textContent = '';
    window.setTimeout(function () { r.textContent = texto; }, 60);
  }

  /* ---------- Estadística ---------- */
  function media(v) { return v.length ? v.reduce(function (a, b) { return a + b; }, 0) / v.length : null; }
  function desviacion(v) {
    if (v.length < 2) return null;
    var m = media(v);
    return Math.sqrt(v.reduce(function (a, x) { return a + (x - m) * (x - m); }, 0) / (v.length - 1));
  }
  function mediana(v) {
    if (!v.length) return null;
    var s = v.slice().sort(function (a, b) { return a - b; });
    var m = Math.floor(s.length / 2);
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function num(x, dec) { return x == null || isNaN(x) ? '—' : Number(x).toFixed(dec == null ? 1 : dec).replace('.', ','); }

  /* SUS: ítems impares (x − 1), pares (5 − x); suma × 2,5. Necesita los 10 ítems. */
  function sus(r) {
    var suma = 0;
    for (var i = 0; i < 10; i++) {
      var x = r[i];
      if (!x) return null;
      suma += i % 2 === 0 ? x - 1 : 5 - x;
    }
    return suma * 2.5;
  }
  /* Interpretación habitual (Bangor, Kortum y Miller, 2009; Sauro y Lewis): 68 es la media. */
  function interpretarSus(v) {
    if (v == null) return '—';
    if (v >= 80.3) return 'Excelente';
    if (v >= 68) return 'Bueno (por encima de la media)';
    if (v >= 51) return 'Aceptable / marginal';
    return 'Pobre';
  }

  /* ---------- Piezas de interfaz ---------- */
  function opciones(lista, elegido, conValor) {
    return lista.map(function (o, i) {
      var valor = conValor ? i : o;
      return '<option value="' + esc(valor) + '"' + (String(valor) === String(elegido) ? ' selected' : '') + '>' + esc(o) + '</option>';
    }).join('');
  }
  function selectParticipante(id, elegido) {
    if (!D.participantes.length) return '<p class="estado mal"><span aria-hidden="true">⚠</span> Primero da de alta a un participante en la sección 1.</p>';
    return '<label for="' + id + '">Participante</label><select id="' + id + '" required>' +
      D.participantes.map(function (p) {
        return '<option value="' + esc(p.codigo) + '"' + (p.codigo === elegido ? ' selected' : '') + '>' + esc(p.codigo) + ' · ' + esc(p.perfil) + '</option>';
      }).join('') + '</select>';
  }
  function campoError(id) { return '<p class="error" id="' + id + '" hidden></p>'; }
  function mostrarError(idError, campo, texto) {
    var e = el(idError);
    e.textContent = texto; e.hidden = false;
    if (campo) { campo.setAttribute('aria-invalid', 'true'); campo.setAttribute('aria-describedby', idError); campo.focus(); }
  }
  function limpiarErrores(zona) {
    zona.querySelectorAll('.error').forEach(function (e) { e.hidden = true; e.textContent = ''; });
    zona.querySelectorAll('[aria-invalid]').forEach(function (c) { c.removeAttribute('aria-invalid'); });
  }
  function borrarBoton(tipo, i, texto) {
    return '<button type="button" class="btn btn-pequeno" data-borrar="' + tipo + '" data-i="' + i + '">Borrar<span class="solo-lector"> ' + esc(texto) + '</span></button>';
  }

  /* ---------- 1. Participantes ---------- */
  function pintarParticipantes() {
    var filas = D.participantes.map(function (p, i) {
      return '<tr><th scope="row">' + esc(p.codigo) + '</th><td>' + esc(p.perfil) + '</td><td>' + esc(p.edad) + '</td><td>' +
        esc(p.lector) + '</td><td>' + esc(p.dispositivo) + '</td><td>' + esc(p.experiencia) + '</td><td>' + esc(p.simulacion) + '</td><td>' +
        borrarBoton('participantes', i, p.codigo) + '</td></tr>';
    }).join('');
    el('participantes').innerHTML =
      '<h2 id="t-participantes">1. Participantes</h2>' +
      '<p>Mínimo 5 usuarios. Si no hay personas con discapacidad visual disponibles, indica cómo se simula el perfil (antifaz, gafas de simulación, lector de pantalla con la pantalla apagada…).</p>' +
      '<form id="f-participante" class="tarjeta" novalidate>' +
        '<h3>Alta de participante</h3>' +
        '<div class="rejilla">' +
          '<div><label for="p-codigo">Código</label><input id="p-codigo" required maxlength="12" placeholder="U' + (D.participantes.length + 1) + '" value="U' + (D.participantes.length + 1) + '">' + campoError('e-codigo') + '</div>' +
          '<div><label for="p-perfil">Perfil</label><select id="p-perfil">' + opciones(PERFILES) + '</select></div>' +
          '<div><label for="p-edad">Edad</label><select id="p-edad">' + opciones(['18–30', '31–50', '51–65', 'Más de 65']) + '</select></div>' +
          '<div><label for="p-lector">Lector de pantalla</label><select id="p-lector">' + opciones(['Ninguno', 'TalkBack', 'VoiceOver', 'Otro']) + '</select></div>' +
          '<div><label for="p-dispositivo">Dispositivo y navegador</label><input id="p-dispositivo" placeholder="Android · Chrome"></div>' +
          '<div><label for="p-experiencia">Experiencia con apps</label><select id="p-experiencia">' + opciones(['Baja', 'Media', 'Alta']) + '</select></div>' +
          '<div class="ancho"><label for="p-simulacion">Cómo se simula el perfil (si aplica)</label><input id="p-simulacion" placeholder="Por ejemplo: antifaz y TalkBack activado"></div>' +
        '</div>' +
        '<label class="casilla"><input type="checkbox" id="p-consentimiento"> Ha leído y aceptado el consentimiento informado (anexo de la memoria).</label>' + campoError('e-consentimiento') +
        '<button type="submit" class="btn principal">Guardar participante</button>' +
      '</form>' +
      '<h3>Participantes registrados (' + D.participantes.length + ')</h3>' +
      (filas ? '<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla de participantes"><table><thead><tr><th scope="col">Código</th><th scope="col">Perfil</th><th scope="col">Edad</th><th scope="col">Lector</th><th scope="col">Dispositivo</th><th scope="col">Experiencia</th><th scope="col">Simulación</th><th scope="col"><span class="solo-lector">Acciones</span></th></tr></thead><tbody>' + filas + '</tbody></table></div>'
        : '<p>Todavía no hay participantes.</p>');

    el('f-participante').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = ev.target;
      limpiarErrores(f);
      var c = codigo(el('p-codigo').value);
      if (!c) return mostrarError('e-codigo', el('p-codigo'), 'Escribe un código, por ejemplo U1.');
      if (D.participantes.some(function (p) { return p.codigo === c; })) return mostrarError('e-codigo', el('p-codigo'), 'Ya existe un participante con el código ' + c + '.');
      if (!el('p-consentimiento').checked) return mostrarError('e-consentimiento', el('p-consentimiento'), 'Sin consentimiento no se puede registrar al participante.');
      D.participantes.push({ codigo: c, perfil: el('p-perfil').value, edad: el('p-edad').value, lector: el('p-lector').value,
        dispositivo: el('p-dispositivo').value.trim(), experiencia: el('p-experiencia').value, simulacion: el('p-simulacion').value.trim(),
        consentimiento: true, fecha: new Date().toISOString().slice(0, 10) });
      guardar();
      pintarParticipantes();
      el('p-codigo').focus();
      avisar('Participante ' + c + ' guardado.');
    });
  }

  /* ---------- 2. Tareas: observación con cronómetro ---------- */
  var crono = { inicio: null, acumulado: 0, intervalo: null };

  function segundosCrono() { return Math.round((crono.acumulado + (crono.inicio ? Date.now() - crono.inicio : 0)) / 1000); }
  function formatoTiempo(s) { return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function pintarTareas() {
    var filas = D.tareas.map(function (t, i) {
      return '<tr><th scope="row">' + esc(t.participante) + '</th><td>' + esc(TAREAS[t.tarea].corto) + '</td><td>' + t.tiempo + '</td><td>' +
        esc(RESULTADOS[t.resultado]) + '</td><td>' + t.errores + (t.tiposError ? ' (' + esc(t.tiposError) + ')' : '') + '</td><td>' +
        (t.aciertos != null && t.aciertos !== '' ? esc(t.aciertos) + ' de 5' : '—') + '</td><td>' + esc(t.comentarios) + '</td><td>' + borrarBoton('tareas', i, t.participante + ' ' + t.tarea) + '</td></tr>';
    }).join('');
    var escenarios = Object.keys(TAREAS).map(function (k) {
      return '<details class="tarjeta"><summary><strong>' + esc(TAREAS[k].nombre) + '</strong> · objetivo: ' + formatoTiempo(TAREAS[k].objetivo) + '</summary>' +
        '<p class="cita">«' + esc(TAREAS[k].escenario) + '»</p></details>';
    }).join('');

    el('tareas').innerHTML =
      '<h2 id="t-tareas">2. Observación de tareas</h2>' +
      '<p>Lee el escenario tal cual, sin dar pistas. Pulsa «Empezar» cuando termines de leerlo y «Parar» cuando el participante diga que ha terminado o abandone. Anota cada error al momento.</p>' +
      '<h3>Escenarios (para leer al participante)</h3>' + escenarios +
      '<form id="f-tarea" class="tarjeta" novalidate>' +
        '<h3>Registrar una tarea</h3>' +
        '<div class="rejilla">' +
          '<div>' + selectParticipante('t-participante') + '</div>' +
          '<div><label for="t-tarea">Tarea</label><select id="t-tarea">' + Object.keys(TAREAS).map(function (k) { return '<option value="' + k + '">' + esc(TAREAS[k].nombre) + '</option>'; }).join('') + '</select></div>' +
        '</div>' +
        '<div class="cronometro">' +
          '<p class="crono-tiempo" id="t-crono" aria-hidden="true">' + formatoTiempo(segundosCrono()) + '</p>' +
          '<div class="fila">' +
            '<button type="button" class="btn principal" id="t-empezar">' + (crono.inicio ? 'Parar' : (crono.acumulado ? 'Continuar' : 'Empezar')) + '</button>' +
            '<button type="button" class="btn" id="t-reiniciar">Poner a cero</button>' +
          '</div>' +
        '</div>' +
        '<div class="rejilla">' +
          '<div><label for="t-tiempo">Tiempo (segundos)</label><input id="t-tiempo" type="number" min="0" max="3600" inputmode="numeric" value="' + (segundosCrono() || '') + '">' + campoError('e-tiempo') + '</div>' +
          '<div><label for="t-errores">Errores</label><div class="ajuste"><button type="button" class="btn" id="t-menos" aria-label="Restar un error">−</button>' +
            '<input id="t-errores" type="number" min="0" max="50" value="0" inputmode="numeric"><button type="button" class="btn" id="t-mas" aria-label="Sumar un error">+</button></div></div>' +
          '<div class="ancho"><label for="t-tipos">Qué errores (breve)</label><input id="t-tipos" placeholder="Por ejemplo: tocó Casa en vez de Estadio"></div>' +
          '<div id="t-zona-aciertos"><label for="t-aciertos">Aciertos en la práctica (de 5)</label><input id="t-aciertos" type="number" min="0" max="5" inputmode="numeric"></div>' +
        '</div>' +
        '<fieldset><legend>Resultado</legend>' +
          Object.keys(RESULTADOS).map(function (k) { return '<label class="opcion"><input type="radio" name="t-resultado" value="' + k + '" aria-describedby="e-resultado"><span>' + RESULTADOS[k] + '</span></label>'; }).join('') +
          campoError('e-resultado') + '</fieldset>' +
        '<label for="t-comentarios">Comentarios del participante (cita literal) y observaciones</label><textarea id="t-comentarios" rows="3"></textarea>' +
        '<button type="submit" class="btn principal">Guardar tarea</button>' +
      '</form>' +
      '<h3>Tareas registradas (' + D.tareas.length + ')</h3>' +
      (filas ? '<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla de tareas registradas"><table><thead><tr><th scope="col">Usuario</th><th scope="col">Tarea</th><th scope="col">Tiempo (s)</th><th scope="col">Resultado</th><th scope="col">Errores</th><th scope="col">Patrones</th><th scope="col">Comentarios</th><th scope="col"><span class="solo-lector">Acciones</span></th></tr></thead><tbody>' + filas + '</tbody></table></div>'
        : '<p>Todavía no hay tareas registradas.</p>');

    if (!D.participantes.length) return;
    function zonaAciertos() { el('t-zona-aciertos').hidden = el('t-tarea').value !== 'C'; }
    zonaAciertos();
    el('t-tarea').addEventListener('change', zonaAciertos);
    el('t-empezar').addEventListener('click', function () {
      var b = el('t-empezar');
      if (crono.inicio) {
        crono.acumulado += Date.now() - crono.inicio; crono.inicio = null;
        window.clearInterval(crono.intervalo);
        b.textContent = 'Continuar';
        el('t-tiempo').value = segundosCrono();
        avisar('Cronómetro parado en ' + segundosCrono() + ' segundos.');
      } else {
        crono.inicio = Date.now();
        crono.intervalo = window.setInterval(function () { el('t-crono').textContent = formatoTiempo(segundosCrono()); }, 250);
        b.textContent = 'Parar';
        avisar('Cronómetro en marcha.');
      }
    });
    el('t-reiniciar').addEventListener('click', function () {
      window.clearInterval(crono.intervalo);
      crono = { inicio: null, acumulado: 0, intervalo: null };
      el('t-crono').textContent = '0:00'; el('t-tiempo').value = ''; el('t-empezar').textContent = 'Empezar';
      avisar('Cronómetro a cero.');
    });
    function sumar(n) {
      var c = el('t-errores');
      c.value = Math.max(0, (parseInt(c.value, 10) || 0) + n);
      avisar('Errores: ' + c.value + '.');
    }
    el('t-menos').addEventListener('click', function () { sumar(-1); });
    el('t-mas').addEventListener('click', function () { sumar(1); });

    el('f-tarea').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = ev.target;
      limpiarErrores(f);
      var tiempo = parseInt(el('t-tiempo').value, 10);
      if (isNaN(tiempo) || tiempo < 0) return mostrarError('e-tiempo', el('t-tiempo'), 'Indica el tiempo en segundos (usa el cronómetro o escríbelo).');
      var marcado = f.querySelector('input[name="t-resultado"]:checked');
      if (!marcado) return mostrarError('e-resultado', f.querySelector('input[name="t-resultado"]'), 'Elige el resultado de la tarea.');
      var tarea = el('t-tarea').value;
      var aciertos = tarea === 'C' && el('t-aciertos').value !== '' ? Math.min(5, Math.max(0, parseInt(el('t-aciertos').value, 10))) : null;
      D.tareas.push({ participante: el('t-participante').value, tarea: tarea, tiempo: tiempo, resultado: marcado.value,
        errores: Math.max(0, parseInt(el('t-errores').value, 10) || 0), tiposError: el('t-tipos').value.trim(),
        aciertos: aciertos, comentarios: el('t-comentarios').value.trim() });
      guardar();
      window.clearInterval(crono.intervalo);
      crono = { inicio: null, acumulado: 0, intervalo: null };
      var participante = el('t-participante').value;
      pintarTareas();
      el('t-participante').value = participante;
      el('t-participante').focus();
      avisar('Tarea ' + tarea + ' de ' + participante + ' guardada.');
    });
  }

  /* ---------- 3. Cuestionario ---------- */
  function pintarCuestionario(elegido) {
    if (!D.participantes.length) {
      el('cuestionario').innerHTML = '<h2 id="t-cuestionario">3. Cuestionario</h2>' + selectParticipante('c-participante');
      return;
    }
    elegido = elegido || D.participantes[0].codigo;
    var previa = D.encuestas.filter(function (e) { return e.participante === elegido; })[0];
    var r = previa ? previa.respuestas : [];
    var a = previa ? previa.abiertas : [];

    var bloques = BLOQUES.map(function (b) {
      var items = '';
      for (var i = b[0]; i < b[1]; i++) {
        items += '<fieldset class="likert"' + (i < 10 ? ' data-obligatorio' : '') + ' aria-describedby="e-q' + i + '"><legend>' + (i + 1) + '. ' + esc(PREGUNTAS[i]) + '</legend><div class="likert-opciones">' +
          LIKERT.map(function (txt, v) {
            return '<label class="opcion"><input type="radio" name="q' + i + '" value="' + (v + 1) + '"' + (r[i] === v + 1 ? ' checked' : '') + '><span>' + (v + 1) + ' · ' + txt + '</span></label>';
          }).join('') + '</div>' + campoError('e-q' + i) + '</fieldset>';
      }
      return '<h3>' + esc(b[2]) + '</h3>' + items;
    }).join('');
    var abiertas = ABIERTAS.map(function (q, i) {
      return '<label for="a' + i + '">' + (26 + i) + '. ' + esc(q) + '</label><textarea id="a' + i + '" rows="2">' + esc(a[i] || '') + '</textarea>';
    }).join('');

    el('cuestionario').innerHTML =
      '<h2 id="t-cuestionario">3. Cuestionario de usabilidad</h2>' +
      '<p>Se rellena al terminar las tareas. 1 = Totalmente en desacuerdo, 5 = Totalmente de acuerdo. Si el participante no ve la pantalla, el moderador lee cada afirmación y marca la respuesta. Los 10 ítems del SUS son obligatorios; el resto se puede dejar en blanco.</p>' +
      '<form id="f-cuestionario" class="tarjeta" novalidate>' +
        selectParticipante('c-participante', elegido) +
        (previa ? '<p class="estado ok"><span aria-hidden="true">✓</span> Este participante ya tiene cuestionario: al guardar se sustituye.</p>' : '') +
        bloques +
        '<h3>Sección 3 · Preguntas abiertas</h3>' + abiertas +
        '<p id="c-sus" role="status"></p>' +
        '<button type="submit" class="btn principal">Guardar cuestionario</button>' +
      '</form>';

    el('c-participante').addEventListener('change', function (ev) { pintarCuestionario(ev.target.value); el('c-participante').focus(); });
    el('f-cuestionario').addEventListener('submit', function (ev) {
      ev.preventDefault();
      var f = ev.target;
      limpiarErrores(f);
      var respuestas = [];
      var primero = null;
      for (var i = 0; i < PREGUNTAS.length; i++) {
        var m = f.querySelector('input[name="q' + i + '"]:checked');
        respuestas.push(m ? parseInt(m.value, 10) : null);
        if (!m && i < 10) {
          var e = el('e-q' + i); e.textContent = 'Falta la respuesta: el SUS necesita los 10 ítems.'; e.hidden = false;
          if (!primero) primero = f.querySelector('input[name="q' + i + '"]');
        }
      }
      if (primero) { primero.focus(); avisar('Faltan respuestas del SUS.'); return; }
      var abiertasR = ABIERTAS.map(function (q, i) { return el('a' + i).value.trim(); });
      var cod = el('c-participante').value;
      D.encuestas = D.encuestas.filter(function (x) { return x.participante !== cod; });
      D.encuestas.push({ participante: cod, respuestas: respuestas, abiertas: abiertasR });
      guardar();
      var v = sus(respuestas);
      avisar('Cuestionario de ' + cod + ' guardado. SUS: ' + num(v) + ' (' + interpretarSus(v) + ').');
      pintarCuestionario(cod);
      el('c-sus').textContent = 'SUS de ' + cod + ': ' + num(v) + ' · ' + interpretarSus(v) + '.';
      el('c-participante').focus();
    });
  }

  /* ---------- 4. Evaluación heurística (3 expertos) ---------- */
  function pintarHeuristica() {
    var filas = D.heuristica.map(function (h, i) {
      return '<tr><th scope="row">' + esc(h.experto) + '</th><td>' + esc(h.heuristica) + '</td><td>' + esc(h.pantalla) + '</td><td>' + esc(h.problema) +
        '</td><td>' + h.severidad + '</td><td>' + esc(h.propuesta) + '</td><td>' + borrarBoton('heuristica', i, h.experto + ' ' + h.heuristica) + '</td></tr>';
    }).join('');
    var expertos = D.expertos.map(function (x, i) {
      return '<li>' + esc(x.codigo) + ' · ' + esc(x.perfil) + ' ' + borrarBoton('expertos', i, x.codigo) + '</li>';
    }).join('');
    el('heuristica').innerHTML =
      '<h2 id="t-heuristica">4. Evaluación heurística por expertos</h2>' +
      '<p>Cada experto revisa el prototipo <strong>por separado</strong> recorriendo las tareas T1–T10 con las 10 heurísticas de Nielsen y los 7 principios del Diseño Universal. Después se juntan los hallazgos (sección Resultados). Severidad de 0 a 4 (escala de Nielsen).</p>' +
      '<form id="f-experto" class="tarjeta" novalidate><h3>Expertos (' + D.expertos.length + ' de 3 como mínimo)</h3>' +
        '<div class="rejilla"><div><label for="x-codigo">Código</label><input id="x-codigo" value="E' + (D.expertos.length + 1) + '" maxlength="12">' + campoError('e-xcodigo') + '</div>' +
        '<div class="ancho"><label for="x-perfil">Perfil (sin nombre)</label><input id="x-perfil" placeholder="Por ejemplo: alumno de IPO de otro grupo, usuario experto de TalkBack"></div></div>' +
        '<button type="submit" class="btn">Añadir experto</button>' +
        (expertos ? '<ul class="lista-simple">' + expertos + '</ul>' : '') + '</form>' +
      (D.expertos.length ? '<form id="f-heuristica" class="tarjeta" novalidate><h3>Nuevo hallazgo</h3>' +
        '<div class="rejilla">' +
          '<div><label for="h-experto">Experto</label><select id="h-experto">' + opciones(D.expertos.map(function (x) { return x.codigo; })) + '</select></div>' +
          '<div><label for="h-heuristica">Heurística o principio</label><select id="h-heuristica">' + opciones(HEURISTICAS) + '</select></div>' +
          '<div><label for="h-pantalla">Pantalla</label><select id="h-pantalla">' + opciones(PANTALLAS) + '</select></div>' +
          '<div><label for="h-severidad">Severidad</label><select id="h-severidad">' + opciones(SEVERIDAD, 2, true) + '</select></div>' +
        '</div>' +
        '<label for="h-problema">Problema observado</label><textarea id="h-problema" rows="2"></textarea>' + campoError('e-problema') +
        '<label for="h-propuesta">Propuesta de mejora</label><textarea id="h-propuesta" rows="2"></textarea>' +
        '<button type="submit" class="btn principal">Guardar hallazgo</button></form>' : '') +
      '<h3>Hallazgos registrados (' + D.heuristica.length + ')</h3>' +
      (filas ? '<div class="tabla-scroll" tabindex="0" role="region" aria-label="Tabla de hallazgos heurísticos"><table><thead><tr><th scope="col">Experto</th><th scope="col">Heurística</th><th scope="col">Pantalla</th><th scope="col">Problema</th><th scope="col">Severidad</th><th scope="col">Propuesta</th><th scope="col"><span class="solo-lector">Acciones</span></th></tr></thead><tbody>' + filas + '</tbody></table></div>'
        : '<p>Todavía no hay hallazgos.</p>');

    el('f-experto').addEventListener('submit', function (ev) {
      ev.preventDefault();
      limpiarErrores(ev.target);
      var c = codigo(el('x-codigo').value);
      if (!c) return mostrarError('e-xcodigo', el('x-codigo'), 'Escribe un código, por ejemplo E1.');
      if (D.expertos.some(function (x) { return x.codigo === c; })) return mostrarError('e-xcodigo', el('x-codigo'), 'Ya existe el experto ' + c + '.');
      D.expertos.push({ codigo: c, perfil: el('x-perfil').value.trim() });
      guardar(); pintarHeuristica(); el('x-codigo').focus();
      avisar('Experto ' + c + ' añadido.');
    });
    var fh = el('f-heuristica');
    if (fh) fh.addEventListener('submit', function (ev) {
      ev.preventDefault();
      limpiarErrores(fh);
      var problema = el('h-problema').value.trim();
      if (!problema) return mostrarError('e-problema', el('h-problema'), 'Describe el problema.');
      var experto = el('h-experto').value;
      D.heuristica.push({ experto: experto, heuristica: el('h-heuristica').value, pantalla: el('h-pantalla').value,
        severidad: parseInt(el('h-severidad').value, 10), problema: problema, propuesta: el('h-propuesta').value.trim() });
      guardar(); pintarHeuristica(); el('h-experto').value = experto; el('h-problema').focus();
      avisar('Hallazgo guardado.');
    });
  }

  /* ---------- 5. Resultados ---------- */
  function resumenTareas() {
    return Object.keys(TAREAS).map(function (k) {
      var lista = D.tareas.filter(function (t) { return t.tarea === k; });
      var tiempos = lista.map(function (t) { return t.tiempo; });
      var exitos = lista.filter(function (t) { return t.resultado === 'exito'; }).length;
      var conAyuda = lista.filter(function (t) { return t.resultado === 'ayuda'; }).length;
      var aciertos = lista.filter(function (t) { return t.aciertos != null; }).map(function (t) { return t.aciertos; });
      return { clave: k, n: lista.length, exitos: exitos, ayuda: conAyuda,
        tasa: lista.length ? exitos / lista.length * 100 : null,
        tiempoMedio: media(tiempos), tiempoDE: desviacion(tiempos), mediana: mediana(tiempos),
        min: tiempos.length ? Math.min.apply(null, tiempos) : null, max: tiempos.length ? Math.max.apply(null, tiempos) : null,
        dentroObjetivo: lista.filter(function (t) { return t.resultado !== 'fracaso' && t.tiempo <= TAREAS[k].objetivo; }).length,
        errores: media(lista.map(function (t) { return t.errores; })),
        aciertosPct: aciertos.length ? media(aciertos) / 5 * 100 : null };
    });
  }
  function resumenSus() {
    var filas = D.encuestas.map(function (e) { return { participante: e.participante, sus: sus(e.respuestas) }; })
      .filter(function (x) { return x.sus != null; });
    var valores = filas.map(function (x) { return x.sus; });
    return { filas: filas, media: media(valores), de: desviacion(valores), min: valores.length ? Math.min.apply(null, valores) : null, max: valores.length ? Math.max.apply(null, valores) : null };
  }
  function mediasItems() {
    return PREGUNTAS.map(function (q, i) {
      var v = D.encuestas.map(function (e) { return e.respuestas[i]; }).filter(function (x) { return x; });
      return { n: v.length, media: media(v), de: desviacion(v) };
    });
  }
  function prioridad(sev) { return sev >= 3 ? 'Alta' : sev === 2 ? 'Media' : 'Baja'; }
  /* Agrupa los hallazgos iguales de varios expertos (misma heurística y pantalla) y ordena por severidad media. */
  function consolidarHeuristica() {
    var grupos = {};
    D.heuristica.forEach(function (h) {
      var k = h.heuristica + '|' + h.pantalla;
      var g = grupos[k] = grupos[k] || { heuristica: h.heuristica, pantalla: h.pantalla, expertos: [], severidades: [], problemas: [], propuestas: [] };
      if (g.expertos.indexOf(h.experto) === -1) g.expertos.push(h.experto);
      g.severidades.push(h.severidad);
      g.problemas.push(h.experto + ': ' + h.problema);
      if (h.propuesta) g.propuestas.push(h.propuesta);
    });
    return Object.keys(grupos).map(function (k) { var g = grupos[k]; g.media = media(g.severidades); return g; })
      .sort(function (a, b) { return b.media - a.media || b.expertos.length - a.expertos.length; });
  }

  /* Gráfico de barras de una sola serie, en SVG. El color es el primario del tema; la línea de referencia es discontinua.
     Va acompañado siempre de una tabla con los mismos datos (el gráfico no es la única forma de leerlos).
     Cada barra lleva <title>: al pasar el ratón se ve el valor exacto. */
  function grafico(id, titulo, datos, maximo, referencia, etiquetaRef) {
    if (!datos.length) return '';
    var ancho = 640, alto = 240, izq = 40, abajo = 34, arriba = 12;
    var paso = (ancho - izq - 8) / datos.length;
    var barra = Math.min(36, paso * 0.6);
    var y = function (v) { return arriba + (alto - arriba - abajo) * (1 - v / maximo); };
    var marcas = [0, maximo / 2, maximo].map(function (v) {
      return '<line class="g-rejilla" x1="' + izq + '" x2="' + ancho + '" y1="' + y(v) + '" y2="' + y(v) + '"/>' +
        '<text class="g-texto" x="' + (izq - 6) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + num(v, maximo >= 10 ? 0 : 1) + '</text>';
    }).join('');
    var barras = datos.map(function (d, i) {
      var x = izq + paso * i + (paso - barra) / 2;
      var v = d.valor == null ? 0 : d.valor;
      var h = Math.max(0, y(0) - y(v));
      return '<g class="g-barra"><title>' + esc(d.etiqueta + ': ' + num(d.valor)) + '</title>' +
        '<rect x="' + (x - 4) + '" y="' + arriba + '" width="' + (barra + 8) + '" height="' + (alto - arriba - abajo) + '" fill="transparent"/>' +
        /* Barra anclada a la base con el extremo de datos redondeado (4 px). */
        (h >= 4 ? '<path d="M' + x + ',' + y(0) + 'V' + (y(v) + 4) + 'q0,-4 4,-4h' + (barra - 8) + 'q4,0 4,4V' + y(0) + 'z" class="g-relleno"/>'
          : h > 0 ? '<rect x="' + x + '" y="' + y(v) + '" width="' + barra + '" height="' + h + '" class="g-relleno"/>' : '') +
        '<text class="g-texto" x="' + (x + barra / 2) + '" y="' + (alto - abajo + 16) + '" text-anchor="middle">' + esc(d.corto || d.etiqueta) + '</text></g>';
    }).join('');
    var ref = referencia == null ? '' : '<line class="g-ref" x1="' + izq + '" x2="' + ancho + '" y1="' + y(referencia) + '" y2="' + y(referencia) + '"/>' +
      '<text class="g-texto g-ref-texto" x="' + ancho + '" y="' + (y(referencia) - 5) + '" text-anchor="end">' + esc(etiquetaRef) + '</text>';
    return '<figure class="grafico"><figcaption id="' + id + '">' + esc(titulo) + '</figcaption>' +
      '<svg viewBox="0 0 ' + ancho + ' ' + alto + '" role="img" aria-labelledby="' + id + '" focusable="false">' + marcas + barras + ref +
      '<line class="g-eje" x1="' + izq + '" x2="' + ancho + '" y1="' + y(0) + '" y2="' + y(0) + '"/></svg></figure>';
  }

  function tabla(etiqueta, cabeceras, filas) {
    if (!filas.length) return '<p>Sin datos todavía.</p>';
    return '<div class="tabla-scroll" tabindex="0" role="region" aria-label="' + esc(etiqueta) + '"><table><thead><tr>' +
      cabeceras.map(function (c) { return '<th scope="col">' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' +
      filas.map(function (f) { return '<tr><th scope="row">' + esc(f[0]) + '</th>' + f.slice(1).map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; }).join('') +
      '</tbody></table></div>';
  }

  function pintarResultados() {
    var rt = resumenTareas();
    var rs = resumenSus();
    var items = mediasItems();
    var cons = consolidarHeuristica();
    var avisoMuestra = D.participantes.length < 5 ? '<p class="estado mal"><span aria-hidden="true">⚠</span> Hay ' + D.participantes.length + ' participantes: el enunciado pide al menos 5.</p>' : '';
    var avisoExpertos = D.expertos.length < 3 ? '<p class="estado mal"><span aria-hidden="true">⚠</span> Hay ' + D.expertos.length + ' expertos: el enunciado pide al menos 3.</p>' : '';

    var html = '<h2 id="t-resultados">5. Resultados</h2>' + avisoMuestra + avisoExpertos +
      '<h3>Resumen por tarea</h3>' +
      tabla('Resumen por tarea', ['Tarea', 'N', 'Tasa de éxito', 'Éxitos con ayuda', 'Dentro del objetivo', 'Tiempo medio (s)', 'DE', 'Mediana', 'Mín–Máx', 'Errores medios', 'Aciertos patrones'],
        rt.filter(function (r) { return r.n; }).map(function (r) {
          return [TAREAS[r.clave].corto, r.n, num(r.tasa, 0) + ' %', r.ayuda, r.dentroObjetivo + ' de ' + r.n + ' (≤ ' + TAREAS[r.clave].objetivo + ' s)',
            num(r.tiempoMedio), num(r.tiempoDE), num(r.mediana), num(r.min, 0) + '–' + num(r.max, 0), num(r.errores, 2), r.aciertosPct == null ? '—' : num(r.aciertosPct, 0) + ' %'];
        })) +
      grafico('g-exito', 'Tasa de éxito sin ayuda por tarea (%). Línea: objetivo del 90 %', rt.filter(function (r) { return r.n; }).map(function (r) {
        return { etiqueta: TAREAS[r.clave].corto, corto: 'Tarea ' + r.clave, valor: r.tasa };
      }), 100, 90, 'Objetivo 90 %');

    Object.keys(TAREAS).forEach(function (k) {
      var lista = D.tareas.filter(function (t) { return t.tarea === k; });
      if (!lista.length) return;
      html += grafico('g-tiempo-' + k, 'Tiempo por participante en la tarea ' + TAREAS[k].corto + ' (segundos). Línea: objetivo de ' + TAREAS[k].objetivo + ' s',
        lista.map(function (t) { return { etiqueta: t.participante + ' (' + RESULTADOS[t.resultado] + ')', corto: t.participante, valor: t.tiempo }; }),
        Math.max(TAREAS[k].objetivo * 1.25, Math.max.apply(null, lista.map(function (t) { return t.tiempo; }))), TAREAS[k].objetivo, 'Objetivo ' + TAREAS[k].objetivo + ' s');
    });

    html += '<h3>System Usability Scale (SUS)</h3>' +
      (rs.filas.length ? '<p class="cifra">SUS medio: <strong>' + num(rs.media) + '</strong> sobre 100 · ' + esc(interpretarSus(rs.media)) +
        ' · DE ' + num(rs.de) + ' · rango ' + num(rs.min) + '–' + num(rs.max) + ' · n = ' + rs.filas.length + '</p>' : '') +
      tabla('Puntuación SUS por participante', ['Participante', 'SUS', 'Interpretación'], rs.filas.map(function (f) { return [f.participante, num(f.sus), interpretarSus(f.sus)]; })) +
      grafico('g-sus', 'Puntuación SUS por participante (0–100). Línea: media de referencia 68', rs.filas.map(function (f) { return { etiqueta: f.participante, valor: f.sus }; }), 100, 68, 'Referencia 68') +
      '<h3>Media por ítem del cuestionario (1–5)</h3>' +
      '<p>Atención: los ítems 2, 4, 6, 8 y 10 están redactados en negativo; en ellos una media baja es buena.</p>' +
      grafico('g-items', 'Media de respuesta por ítem (1–5). Línea: punto neutro 3', items.map(function (it, i) { return { etiqueta: 'Q' + (i + 1) + ' ' + PREGUNTAS[i], corto: String(i + 1), valor: it.media }; })
        .filter(function (d) { return d.valor != null; }), 5, 3, 'Neutro 3') +
      tabla('Media por ítem', ['Ítem', 'Afirmación', 'n', 'Media', 'DE'], items.filter(function (it) { return it.n; }).map(function (it) {
        var i = items.indexOf(it); return ['Q' + (i + 1), PREGUNTAS[i], it.n, num(it.media, 2), num(it.de, 2)];
      }));

    html += '<h3>Respuestas abiertas</h3>' + ABIERTAS.map(function (q, i) {
      var r = D.encuestas.filter(function (e) { return e.abiertas[i]; });
      return '<h4>' + esc(q) + '</h4>' + (r.length ? '<ul>' + r.map(function (e) { return '<li><strong>' + esc(e.participante) + ':</strong> «' + esc(e.abiertas[i]) + '»</li>'; }).join('') + '</ul>' : '<p>Sin respuestas.</p>');
    }).join('');

    html += '<h3>Evaluación heurística consolidada</h3>' +
      tabla('Hallazgos heurísticos consolidados', ['Heurística', 'Pantalla', 'Expertos', 'Severidad media', 'Prioridad', 'Problemas'], cons.map(function (g) {
        return [g.heuristica, g.pantalla, g.expertos.join(', '), num(g.media), prioridad(Math.round(g.media)), g.problemas.join(' / ')];
      }));

    if (D.trazas.length) {
      html += '<h3>Datos automáticos del prototipo (registro de la prueba)</h3>' +
        tabla('Datos automáticos', ['Participante', 'Puesta en marcha (s)', 'Errores de validación', 'Volver', 'Reintentos', 'Práctica (aciertos)'], D.trazas.map(function (t) {
          var r = t.resumen;
          var ac = 0, int = 0;
          Object.keys(r.practica || {}).forEach(function (k) { ac += r.practica[k].aciertos; int += r.practica[k].intentos; });
          return [t.participante || '—', r.puestaEnMarcha == null ? 'no completada' : num(r.puestaEnMarcha), r.erroresValidacion, r.volver, r.reintentos, int ? ac + ' de ' + int : '—'];
        }));
    }
    el('resultados').innerHTML = html;
  }

  /* ---------- Exportación en Markdown para la memoria ---------- */
  function tablaMd(cab, filas) {
    if (!filas.length) return '_Sin datos._\n';
    return '| ' + cab.map(md).join(' | ') + ' |\n|' + cab.map(function () { return ' --- '; }).join('|') + '|\n' +
      filas.map(function (f) { return '| ' + f.map(md).join(' | ') + ' |'; }).join('\n') + '\n';
  }
  function markdown() {
    var rt = resumenTareas(), rs = resumenSus(), items = mediasItems(), cons = consolidarHeuristica();
    var s = '<!-- Generado por el panel de evaluación el ' + new Date().toLocaleString('es-ES') + ' -->\n\n';
    s += '### Participantes\n\n' + tablaMd(['Código', 'Perfil', 'Edad', 'Lector de pantalla', 'Dispositivo', 'Experiencia', 'Simulación'],
      D.participantes.map(function (p) { return [p.codigo, p.perfil, p.edad, p.lector, p.dispositivo, p.experiencia, p.simulacion || '—']; }));
    s += '\n### Expertos\n\n' + tablaMd(['Código', 'Perfil'], D.expertos.map(function (x) { return [x.codigo, x.perfil]; }));
    s += '\n### Tabla de resultados por tarea\n\n' + tablaMd(['Usuario', 'Tarea', 'Tiempo (s)', 'Éxito/Fracaso', 'Errores', 'Comentarios'],
      D.tareas.map(function (t) {
        return [t.participante, TAREAS[t.tarea].corto, t.tiempo, RESULTADOS[t.resultado] + (t.aciertos != null ? ' · patrones ' + t.aciertos + '/5' : ''),
          t.errores + (t.tiposError ? ' (' + t.tiposError + ')' : ''), t.comentarios ? '«' + t.comentarios + '»' : '—'];
      }));
    s += '\n### Resumen por tarea\n\n' + tablaMd(['Tarea', 'N', 'Tasa de éxito', 'Con ayuda', 'Dentro del objetivo', 'Tiempo medio (s)', 'DE', 'Mediana', 'Mín–Máx', 'Errores medios', 'Aciertos patrones'],
      rt.filter(function (r) { return r.n; }).map(function (r) {
        return [TAREAS[r.clave].corto, r.n, num(r.tasa, 0) + ' %', r.ayuda, r.dentroObjetivo + ' de ' + r.n + ' (≤ ' + TAREAS[r.clave].objetivo + ' s)', num(r.tiempoMedio), num(r.tiempoDE),
          num(r.mediana), num(r.min, 0) + '–' + num(r.max, 0), num(r.errores, 2), r.aciertosPct == null ? '—' : num(r.aciertosPct, 0) + ' %'];
      }));
    s += '\n### SUS\n\n' + (rs.filas.length ? '**SUS medio: ' + num(rs.media) + '** (' + interpretarSus(rs.media) + '), DE ' + num(rs.de) + ', rango ' + num(rs.min) + '–' + num(rs.max) + ', n = ' + rs.filas.length + '.\n\n' : '') +
      tablaMd(['Participante', 'SUS', 'Interpretación'], rs.filas.map(function (f) { return [f.participante, num(f.sus), interpretarSus(f.sus)]; }));
    s += '\n### Media por ítem (1–5)\n\n' + tablaMd(['Ítem', 'Afirmación', 'n', 'Media', 'DE'], items.map(function (it, i) { return it.n ? ['Q' + (i + 1), PREGUNTAS[i], it.n, num(it.media, 2), num(it.de, 2)] : null; }).filter(Boolean));
    s += '\n### Respuestas abiertas\n\n' + ABIERTAS.map(function (q, i) {
      var r = D.encuestas.filter(function (e) { return e.abiertas[i]; });
      return '**' + q + '**\n\n' + (r.length ? r.map(function (e) { return '- ' + e.participante + ': «' + md(e.abiertas[i]) + '»'; }).join('\n') : '- Sin respuestas.') + '\n';
    }).join('\n');
    s += '\n### Evaluación heurística consolidada\n\n' + tablaMd(['Heurística', 'Pantalla', 'Expertos', 'Severidad media', 'Prioridad', 'Problemas', 'Propuestas'],
      cons.map(function (g) { return [g.heuristica, g.pantalla, g.expertos.join(', '), num(g.media), prioridad(Math.round(g.media)), g.problemas.join(' / '), g.propuestas.join(' / ') || '—']; }));
    if (D.trazas.length) {
      s += '\n### Datos automáticos del prototipo\n\n' + tablaMd(['Participante', 'Puesta en marcha (s)', 'Errores de validación', 'Volver', 'Reintentos'],
        D.trazas.map(function (t) { var r = t.resumen; return [t.participante || '—', r.puestaEnMarcha == null ? 'no completada' : num(r.puestaEnMarcha), r.erroresValidacion, r.volver, r.reintentos]; }));
    }
    return s;
  }

  function csv() {
    var linea = function (a) { return a.map(function (x) { return '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"'; }).join(';'); };
    var s = [linea(['participante', 'tarea', 'tiempo_s', 'resultado', 'errores', 'tipos_error', 'aciertos_patrones', 'comentarios'])];
    D.tareas.forEach(function (t) { s.push(linea([t.participante, t.tarea, t.tiempo, t.resultado, t.errores, t.tiposError, t.aciertos, t.comentarios])); });
    s.push('');
    s.push(linea(['participante', 'sus'].concat(PREGUNTAS.map(function (q, i) { return 'Q' + (i + 1); })).concat(ABIERTAS.map(function (q, i) { return 'A' + (i + 1); }))));
    D.encuestas.forEach(function (e) { s.push(linea([e.participante, sus(e.respuestas)].concat(e.respuestas).concat(e.abiertas))); });
    return '﻿' + s.join('\r\n');
  }

  function descargar(nombre, contenido, tipo) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
  }

  /* Une los datos importados con los existentes sin duplicar. */
  function importar(texto) {
    var datos = JSON.parse(texto);
    if (datos.tipo === 'traza-football-vibration') {
      D.trazas.push({ participante: datos.participante, fecha: datos.fecha, resumen: datos.resumen });
      return 'Registro automático de ' + (datos.participante || 'un participante') + ' importado.';
    }
    if (!datos.participantes) throw new Error('formato');
    var clave = function (o) { return JSON.stringify(o); };
    ['participantes', 'expertos'].forEach(function (k) {
      (datos[k] || []).forEach(function (o) { if (!D[k].some(function (x) { return x.codigo === o.codigo; })) D[k].push(o); });
    });
    (datos.encuestas || []).forEach(function (o) {
      D.encuestas = D.encuestas.filter(function (x) { return x.participante !== o.participante; });
      D.encuestas.push(o);
    });
    ['tareas', 'heuristica', 'trazas'].forEach(function (k) {
      (datos[k] || []).forEach(function (o) { if (!D[k].some(function (x) { return clave(x) === clave(o); })) D[k].push(o); });
    });
    return 'Datos importados y unidos con los que ya había.';
  }

  function pintarDatos() {
    el('datos').innerHTML =
      '<h2 id="t-datos">6. Datos</h2>' +
      '<p>Cada miembro del equipo puede moderar en su propio dispositivo y después juntar todo: exporta en JSON e importa los archivos de los demás. Los registros automáticos del prototipo (traza-U1.json…) también se importan aquí.</p>' +
      '<div class="tarjeta pila">' +
        '<h3>Para la memoria</h3>' +
        '<button type="button" class="btn principal" id="d-md">Descargar resultados en Markdown</button>' +
        '<button type="button" class="btn" id="d-copiar">Copiar resultados en Markdown</button>' +
        '<button type="button" class="btn" id="d-csv">Descargar CSV (para hoja de cálculo)</button>' +
      '</div>' +
      '<div class="tarjeta pila">' +
        '<h3>Copia de seguridad e intercambio</h3>' +
        '<button type="button" class="btn" id="d-json">Exportar todos los datos (JSON)</button>' +
        '<label for="d-archivo">Importar archivos JSON (del panel o del registro del prototipo)</label>' +
        '<input type="file" id="d-archivo" accept="application/json,.json" multiple>' +
      '</div>' +
      '<div class="tarjeta pila">' +
        '<h3>Borrar</h3>' +
        '<p>Borra todos los datos de este navegador. Exporta antes una copia.</p>' +
        '<button type="button" class="btn separado-rojo" id="d-borrar">Borrar todos los datos</button>' +
      '</div>';

    el('d-md').addEventListener('click', function () { descargar('resultados-evaluacion.md', markdown(), 'text/markdown'); avisar('Resultados descargados en Markdown.'); });
    el('d-copiar').addEventListener('click', function () {
      if (!navigator.clipboard) { avisar('Este navegador no permite copiar: usa Descargar.'); return; }
      navigator.clipboard.writeText(markdown()).then(function () { avisar('Resultados copiados.'); }, function () { avisar('No se ha podido copiar: usa Descargar.'); });
    });
    el('d-csv').addEventListener('click', function () { descargar('resultados-evaluacion.csv', csv(), 'text/csv'); avisar('CSV descargado.'); });
    el('d-json').addEventListener('click', function () { descargar('evaluacion-football-vibration.json', JSON.stringify(D, null, 1), 'application/json'); avisar('Datos exportados.'); });
    el('d-archivo').addEventListener('change', function (ev) {
      var archivos = Array.prototype.slice.call(ev.target.files);
      var mensajes = [];
      var pendientes = archivos.length;
      archivos.forEach(function (archivo) {
        var lector = new FileReader();
        lector.onload = function () {
          try { mensajes.push(importar(lector.result)); } catch (e) { mensajes.push(archivo.name + ': no tiene un formato válido.'); }
          if (--pendientes === 0) { guardar(); avisar(mensajes.join(' ')); ev.target.value = ''; }
        };
        lector.readAsText(archivo);
      });
    });
    el('d-borrar').addEventListener('click', function () {
      if (!window.confirm('¿Borrar todos los datos de la evaluación de este navegador? No se puede deshacer.')) return;
      D = copia(VACIO); guardar(); avisar('Datos borrados.');
    });
  }

  /* ---------- Navegación entre secciones ---------- */
  var PINTAR = { participantes: pintarParticipantes, tareas: pintarTareas, cuestionario: function () { pintarCuestionario(); },
    heuristica: pintarHeuristica, resultados: pintarResultados, datos: pintarDatos };

  function mostrar(id, enfocar) {
    if (!PINTAR[id]) id = 'participantes';
    el('panel-avisos').textContent = '';   // la confirmación de otra sección ya no aplica
    document.querySelectorAll('.seccion').forEach(function (s) { s.hidden = s.id !== id; });
    document.querySelectorAll('.panel-nav a').forEach(function (a) {
      if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    PINTAR[id]();
    document.title = el('t-' + id).textContent + ' · Panel de evaluación';
    if (enfocar) { var t = el('t-' + id); t.tabIndex = -1; t.focus(); }
  }

  /* Borrado de filas: delegado y con confirmación. */
  document.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-borrar]');
    if (!b) return;
    var tipo = b.dataset.borrar, i = parseInt(b.dataset.i, 10);
    if (!window.confirm('¿Borrar este registro?')) return;
    D[tipo].splice(i, 1);
    guardar();
    var seccion = b.closest('.seccion').id;
    PINTAR[seccion]();
    el('t-' + seccion).focus();
    avisar('Registro borrado.');
  });

  window.addEventListener('hashchange', function () { mostrar(window.location.hash.slice(1), true); });

  document.addEventListener('DOMContentLoaded', function () {
    cargar();
    var tema = 'estandar';
    try { tema = localStorage.getItem('football-vibration-panel-tema') || 'estandar'; } catch (e) { /* sin almacenamiento */ }
    document.documentElement.dataset.tema = tema;
    var bt = el('btn-tema');
    bt.setAttribute('aria-pressed', String(tema === 'contraste'));
    bt.addEventListener('click', function () {
      var nuevo = document.documentElement.dataset.tema === 'contraste' ? 'estandar' : 'contraste';
      document.documentElement.dataset.tema = nuevo;
      bt.setAttribute('aria-pressed', String(nuevo === 'contraste'));
      try { localStorage.setItem('football-vibration-panel-tema', nuevo); } catch (e) { /* sin almacenamiento */ }
    });
    mostrar(window.location.hash.slice(1), false);
  });
})();
