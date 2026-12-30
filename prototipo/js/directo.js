/* Partidos REALES en directo (Práctica 3).
   Fuente: API pública de ESPN (site.api.espn.com), gratuita, sin clave y con CORS abierto.
   Es una API no oficial: puede cambiar sin aviso. Por eso todo va protegido y, si falla, la app sigue con los
   partidos de ejemplo.
   Qué da: partidos del día por competición, marcador, minuto, cada jugada con su tipo (gol, córner, falta,
   penalti, tarjetas…), la posición aproximada de la jugada en el campo y las alineaciones.
   Qué NO da: la posición continua del balón. Solo hay posición en las jugadas registradas.
   No se envía ningún dato del usuario: solo se piden los partidos y el detalle del elegido. */
(function (FV) {
  'use strict';

  var BASE = 'https://site.api.espn.com/apis/site/v2/sports/soccer/';
  var SEGUNDOS_SONDEO = 15;          // cada cuánto se piden las jugadas nuevas
  var FALLOS_PARA_AVISAR = 2;        // fallos seguidos antes de dar la conexión por perdida

  /* Competiciones que se consultan. Nombre en español para la lista. */
  var LIGAS = [
    ['esp.1', 'LaLiga'], ['esp.2', 'LaLiga Hypermotion'], ['esp.copa_del_rey', 'Copa del Rey'],
    ['uefa.champions', 'Liga de Campeones'], ['uefa.europa', 'Liga Europa'], ['uefa.europa.conf', 'Conference League'],
    ['eng.1', 'Premier League'], ['ita.1', 'Serie A'], ['ger.1', 'Bundesliga'], ['fra.1', 'Ligue 1'], ['por.1', 'Liga Portugal']
  ];

  var D = FV.directo = { partidos: [], estado: 'sin-cargar', cargadoEn: null };   // estado: sin-cargar | cargando | listo | error

  function hoy() {
    var f = new Date();
    return '' + f.getFullYear() + String(f.getMonth() + 1).padStart(2, '0') + String(f.getDate()).padStart(2, '0');
  }

  function pedir(url) {
    // Tiempo máximo de espera: en un estadio con la red saturada, mejor fallar pronto y reintentar.
    var control = 'AbortController' in window ? new AbortController() : null;
    var corte = control ? window.setTimeout(function () { control.abort(); }, 10000) : null;
    return fetch(url, control ? { signal: control.signal, cache: 'no-store' } : { cache: 'no-store' })
      .then(function (r) { window.clearTimeout(corte); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function (e) { window.clearTimeout(corte); throw e; });
  }

  function minutoDe(texto) {
    var m = String(texto || '').match(/(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
  }

  /* Minutos de añadido: «90'+4'» → 4; «78'» → 0. */
  function anadidoDe(texto) {
    var m = String(texto || '').match(/\+\s*(\d+)/);
    return m ? parseInt(m[1], 10) : 0;
  }

  /* Avanza el reloj del partido, nunca hacia atrás. El 45+3 va antes que el 46. */
  function avanzar(e, min, anadido) {
    if (min > e.min || (min === e.min && anadido > e.anadido)) { e.min = min; e.anadido = anadido; }
  }

  /* Parte del partido a la que pertenece un minuto: 1, 2, o 3 y 4 en la prórroga. */
  function parteDe(min) { return min <= 45 ? 1 : min <= 90 ? 2 : min <= 105 ? 3 : 4; }

  /* Momento del partido. ESPN no siempre usa los mismos nombres: según la competición, un partido en juego es
     «STATUS_FIRST_HALF» o «STATUS_IN_PROGRESS», así que se decide con el estado general y la parte. */
  function faseDe(status) {
    if (status.type.state === 'pre') return 'previa';
    if (status.type.state === 'post' || status.type.completed) return 'final';
    if (status.type.name === 'STATUS_HALFTIME') return 'descanso';
    if (status.type.name === 'STATUS_FIRST_HALF') return 'parte-1';
    if (status.type.name === 'STATUS_SECOND_HALF') return 'parte-2';
    return 'parte-' + (status.period || parteDe(minutoDe(status.displayClock)));
  }

  /* Estado del partido según ESPN: pre (no ha empezado), in (en juego) o post (terminado). */
  function convertir(ev, liga) {
    var c = ev.competitions[0];
    var local = c.competitors.filter(function (x) { return x.homeAway === 'home'; })[0];
    var visit = c.competitors.filter(function (x) { return x.homeAway === 'away'; })[0];
    var estado = c.status.type.state;
    return {
      id: 'espn-' + ev.id, espnId: ev.id, liga: liga[0], ligaNombre: liga[1], real: true,
      local: local.team.shortDisplayName || local.team.displayName,
      visitante: visit.team.shortDisplayName || visit.team.displayName,
      hora: new Date(ev.date).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
      fecha: ev.date,
      estado: estado,
      estadoNombre: c.status.type.name,
      minutoInicial: estado === 'in' ? Math.max(1, minutoDe(c.status.displayClock)) : 0,
      anadidoInicial: estado === 'in' ? anadidoDe(c.status.displayClock) : 0,
      marcadorInicial: [parseInt(local.score, 10) || 0, parseInt(visit.score, 10) || 0],
      alineaciones: null,
      eventos: []
    };
  }

  /* Carga los partidos de hoy de todas las competiciones (en paralelo). Una competición que falla no impide ver las demás. */
  D.cargar = function () {
    D.estado = 'cargando';
    var fecha = hoy();
    return Promise.all(LIGAS.map(function (liga) {
      return pedir(BASE + liga[0] + '/scoreboard?dates=' + fecha)
        .then(function (d) { return (d.events || []).map(function (ev) { return convertir(ev, liga); }); })
        .catch(function () { return null; });
    })).then(function (listas) {
      var correctas = listas.filter(function (l) { return l !== null; });
      if (!correctas.length) { D.estado = 'error'; D.partidos = []; return D.partidos; }
      var orden = { 'in': 0, pre: 1, post: 2 };
      D.partidos = [].concat.apply([], correctas).sort(function (a, b) {
        return orden[a.estado] - orden[b.estado] || a.fecha.localeCompare(b.fecha);
      });
      D.estado = 'listo';
      D.cargadoEn = Date.now();
      return D.partidos;
    });
  };

  D.buscar = function (id) { return D.partidos.filter(function (p) { return p.id === id; })[0]; };

  /* ---------- Traducción de las jugadas al español y a los eventos de la app ---------- */
  function nombreEquipo(p, play) {
    var n = play.team && play.team.displayName;
    if (!n) return null;
    // ESPN usa a veces el nombre largo en las jugadas y el corto en la lista: se busca el que coincida.
    if (p.nombresLargos && p.nombresLargos[n]) return p.nombresLargos[n];
    return n;
  }
  function jugador(play, i) {
    var x = play.participants && play.participants[i || 0];
    return x && x.athlete ? x.athlete.displayName : null;
  }
  function del(equipo) { return equipo ? ' del ' + equipo : ''; }

  /* Devuelve un evento con el mismo formato que los del JSON simulado, o null si la jugada no interesa. */
  /* «texto»: el comentario y el texto de la jugada juntos (ESPN repite la misma jugada con dos textos:
     «Foul by…» y «… wins a free kick»). */
  function traducir(p, play, marcador, texto) {
    var tipo = (play.type && play.type.type || '').toLowerCase();
    var equipo = nombreEquipo(p, play);
    var quien = jugador(play);
    var min = minutoDe(play.clock && play.clock.displayValue);
    var ev = { min: min, anadido: anadidoDe(play.clock && play.clock.displayValue), id: play.id, equipo: equipo };
    if (play.fieldPositionX != null && play.fieldPositionY != null) ev.balon = [Math.round(play.fieldPositionX), Math.round(play.fieldPositionY)];
    var marc = p.local + ' ' + marcador[0] + ', ' + p.visitante + ' ' + marcador[1] + '.';

    if (/disallowed|no goal|ruled out/i.test(texto)) {
      ev.tipo = 'golAnulado';
      ev.corto = 'Gol anulado' + (equipo ? ' al ' + equipo : '') + '.';
      ev.largo = ev.corto + ' Decisión del árbitro tras revisar la jugada. ' + marc;
    } else if (tipo.indexOf('goal') !== -1 || tipo === 'penalty---scored') {
      ev.tipo = 'gol';
      ev.marcador = marcador.slice();
      ev.autor = quien;
      /* En propia puerta, ESPN da el equipo que SUMA el gol y el jugador que lo marca, que es del rival:
         decir «Gol de X, del [equipo]» lo pondría en el equipo equivocado. */
      if (tipo.indexOf('own') !== -1) ev.largo = 'Gol' + del(equipo) + ', en propia puerta' + (quien ? ' de ' + quien : '') + '. ' + marc;
      else ev.largo = 'Gol' + (quien ? ' de ' + quien + (equipo ? ',' : '') : '') + del(equipo) + '. ' + marc;
      // Quién marca se dice en todos los niveles, también en «Mínima» (evaluación de expertos).
      ev.corto = ev.largo;
    } else if (tipo.indexOf('penalty') !== -1 && !/saved|missed|hits/i.test(texto + tipo)) {
      ev.tipo = 'penalti';
      ev.corto = 'Penalti a favor' + del(equipo) + '.';
      ev.largo = ev.corto;
    } else if (tipo === 'corner-awarded') {
      ev.tipo = 'corner';
      ev.corto = 'Córner para el ' + (equipo || 'equipo atacante') + '.';
      ev.largo = ev.corto;
    } else if (tipo === 'foul') {
      ev.tipo = 'falta';
      ev.corto = 'Falta' + del(equipo) + '.';
      ev.largo = 'Falta' + (quien ? ' de ' + quien : '') + (equipo ? ', del ' + equipo : '') + '.';
    } else if (tipo === 'yellow-card' || tipo === 'red-card') {
      ev.tipo = 'comentario';
      ev.largo = 'Tarjeta ' + (tipo === 'red-card' ? 'roja' : 'amarilla') + (quien ? ' para ' + quien : '') + (equipo ? ', del ' + equipo : '') + '.';
    } else if (tipo === 'offside') {
      ev.tipo = 'comentario';
      ev.largo = 'Fuera de juego' + del(equipo) + '.';
    } else if (tipo.indexOf('shot') === 0) {
      ev.tipo = 'comentario';
      ev.largo = (tipo === 'shot-on-target' ? 'Disparo a puerta' : tipo === 'shot-hit-woodwork' ? 'Disparo al palo' : 'Disparo') +
        (quien ? ' de ' + quien : '') + (equipo ? ', del ' + equipo : '') + '.';
    } else if (tipo === 'substitution') {
      ev.tipo = 'comentario';
      ev.largo = 'Cambio' + del(equipo) + (quien ? ': entra ' + quien + (jugador(play, 1) ? ' por ' + jugador(play, 1) : '') : '') + '.';
    } else {
      return null;
    }
    return ev;
  }

  /* ---------- Seguimiento de un partido real ---------- */
  var sondeo = null;

  function alineaciones(d) {
    var r = (d.rosters || []).map(function (eq) {
      var titulares = (eq.roster || []).filter(function (j) { return j.starter; }).map(function (j) { return j.athlete.displayName; });
      return titulares.length ? eq.team.displayName + ': ' + titulares.join(', ') + '.' : null;
    });
    return r[0] && r[1] ? { local: r[0], visitante: r[1] } : null;
  }

  /* Procesa la respuesta del detalle. «silencioso»: primera carga o vuelta de la conexión:
     se actualiza el estado pero NO se emiten los eventos atrasados (R9.5.3). */
  function aplicar(d, silencioso) {
    var P = FV.partido;
    var e = P.e;
    if (!e || !e.p.real) return;
    var p = e.p;
    var comp = d.header.competitions[0];
    var local = comp.competitors.filter(function (x) { return x.homeAway === 'home'; })[0];
    var visit = comp.competitors.filter(function (x) { return x.homeAway === 'away'; })[0];
    p.nombresLargos = {};
    p.nombresLargos[local.team.displayName] = p.local;
    p.nombresLargos[visit.team.displayName] = p.visitante;
    if (!p.alineaciones) p.alineaciones = alineaciones(d) || { local: 'Alineaciones todavía no disponibles.', visitante: '' };

    var fase = faseDe(comp.status);
    var marcador = [parseInt(local.score, 10) || 0, parseInt(visit.score, 10) || 0];
    var vistos = e.vistos || (e.vistos = {});

    /* Las jugadas vienen en orden cronológico. El marcador de cada gol se reconstruye contando los goles. */
    var cuenta = [0, 0];
    function esGol(play) {
      var t = play.type && play.type.type || '';
      return (/goal/.test(t) || t === 'penalty---scored') && !/disallowed|no goal|ruled out/i.test(play.text || '');
    }

    /* Minutos de descuento que anuncia el cuarto árbitro. Llega como comentario, sin jugada asociada. */
    function descuento(c) {
      var m = String(c.text || '').match(/announced (\d+) minutes? of added time/i);
      if (!m) return;
      var min = minutoDe(c.time && c.time.displayValue);
      var clave = 'descuento-' + parteDe(min);
      if (vistos[clave]) return;
      vistos[clave] = true;
      var minutos = parseInt(m[1], 10);
      if (!minutos) return;
      e.descuento = { parte: parteDe(min), minutos: minutos };
      if (silencioso) return;
      avanzar(e, min, anadidoDe(c.time.displayValue));
      P.procesar({ tipo: 'descuento', minutos: minutos });
    }

    /* A veces el gol llega antes que el nombre del goleador: se avisa del gol al momento y del autor en cuanto se sabe. */
    var sinAutor = e.sinAutor || (e.sinAutor = {});
    function completarGol(play) {
      var ev = sinAutor[play.id];
      delete sinAutor[play.id];
      var completo = traducir(p, play, ev.marcador, (play.text || ''));
      if (!completo || completo.tipo !== 'gol') return;
      ev.autor = completo.autor; ev.largo = completo.largo; ev.corto = completo.corto;
      if (!silencioso) P.procesar({ tipo: 'autor-gol', id: ev.id, texto: completo.largo });
    }

    (d.commentary || []).forEach(function (c) {
      var play = c.play;
      if (!play) { descuento(c); return; }
      var gol = esGol(play);
      if (gol) cuenta[nombreEquipo(p, play) === p.visitante ? 1 : 0] += 1;
      if (gol && sinAutor[play.id] && jugador(play)) completarGol(play);
      if (!play.id || vistos[play.id]) return;
      vistos[play.id] = true;
      var esGolNuevo = gol;
      var ev = traducir(p, play, esGolNuevo ? cuenta : marcador, (c.text || '') + ' ' + (play.text || ''));
      if (!ev) return;
      /* Un gol anulado por el VAR llega en dos jugadas («gol anulado» y «decisión del VAR»): se avisa una sola vez. */
      if (ev.tipo === 'golAnulado' && p.eventos.some(function (x) {
        return x.tipo === 'golAnulado' && x.equipo === ev.equipo && Math.abs(x.min - ev.min) <= 3;
      })) return;
      if (ev.tipo === 'gol' && !ev.autor) sinAutor[play.id] = ev;
      p.eventos.push(ev);
      if (silencioso) { if (ev.balon) e.balon = ev.balon; return; }
      avanzar(e, ev.min, ev.anadido);
      e.marcador = esGolNuevo ? cuenta.slice() : e.marcador;
      P.procesar(ev);
    });

    avanzar(e, minutoDe(comp.status.displayClock), anadidoDe(comp.status.displayClock));
    e.marcador = marcador;

    /* Cambios de estado del partido: inicio, descanso, segunda parte y final. */
    var antes = e.fase;
    e.fase = fase;
    e.enDescanso = fase === 'descanso';
    if (fase.indexOf('parte-') === 0) e.parte = parseInt(fase.slice(6), 10);
    if (!silencioso && antes && antes !== fase) {
      if (antes === 'previa' && fase === 'parte-1') P.procesar({ tipo: 'inicio' });
      else if (fase === 'descanso') P.procesar({ tipo: 'descanso' });
      else if (antes !== 'previa' && fase === 'parte-2') P.procesar({ tipo: 'segunda-parte' });
    }
    if (fase === 'final') {
      if (!silencioso || !e.finalizado) { P.procesar({ tipo: 'final', min: e.min }); detener(); }
      return;
    }
    e.sinEmpezar = fase === 'previa';

    // Batería real del accesorio: se vuelve a leer cada 5 minutos de partido (si el dispositivo la ofrece).
    if (FV.sesion.dispositivo && FV.sesion.bateria != null && (e.minBateria === undefined || e.min - e.minBateria >= 5)) {
      e.minBateria = e.min;
      FV.bt.leerBateria(FV.sesion.dispositivo.id).then(function (n) {
        if (n == null || !FV.sesion.dispositivo) return;
        if (n < FV.sesion.bateria) P.gastarBateria(FV.sesion.bateria - n);   // avisa al bajar del 20 %
      });
    }

    if (e.internet) { e.minMostrado = e.min; e.anadidoMostrado = e.anadido; e.marcadorMostrado = e.marcador.slice(); }
    FV.sim.actualizar();
    FV.alCambiarPartido();
  }

  var fallos = 0;

  function consultar(primera) {
    var P = FV.partido;
    var e = P.e;
    if (!e || !e.p.real || e.finalizado) return Promise.resolve();
    return pedir(BASE + e.p.liga + '/summary?event=' + e.p.espnId)
      .then(function (d) {
        fallos = 0;
        var volvia = !e.internet;
        aplicar(d, primera || volvia);
        // Después de aplicar los datos nuevos: así se anuncia el marcador actual y no el de antes del corte.
        if (volvia) P.recuperarInternet();
      })
      .catch(function () {
        fallos += 1;
        if (fallos >= FALLOS_PARA_AVISAR && e.internet) P.cortarInternet();
      });
  }

  function detener() { window.clearInterval(sondeo); sondeo = null; }

  /* Lo llama partido.js al iniciar un partido real. Devuelve la promesa de la primera carga. */
  D.seguir = function () {
    detener();
    fallos = 0;
    var primera = consultar(true);
    sondeo = window.setInterval(function () { consultar(false); }, SEGUNDOS_SONDEO * 1000);
    return primera;
  };
  D.detener = detener;
  D.consultarYa = function () { return consultar(false); };
})(window.FV);
