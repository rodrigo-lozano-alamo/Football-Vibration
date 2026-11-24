/* Bluetooth REAL para conectar el accesorio (sustituye a la búsqueda simulada de la P2).
   - En la app Android: plugin @capacitor-community/bluetooth-le. Abre una ventana nativa con los dispositivos
     Bluetooth cercanos, pide los permisos y conecta.
   - En el navegador: Web Bluetooth (Chrome en Android, ordenador). Chrome abre su propia ventana con los
     dispositivos cercanos. En iPhone (Safari) y Firefox no existe: la app lo explica.
   Como todavía no existe el accesorio háptico, se puede elegir cualquier dispositivo Bluetooth de baja energía
   (reloj, pulsera, auriculares…): la app comprueba que de verdad se conecta. Las vibraciones de prueba y de
   los eventos siguen saliendo del móvil. Si el dispositivo tiene el servicio estándar de batería, se lee de verdad. */
(function (FV) {
  'use strict';

  var cap = window.Capacitor;
  var nativo = !!(FV.nativo && FV.nativo.disponible);
  var BATERIA_SERVICIO = '0000180f-0000-1000-8000-00805f9b34fb';
  var BATERIA_NIVEL = '00002a19-0000-1000-8000-00805f9b34fb';
  var ESPERA_CONEXION = 10000;

  var B = FV.bt = {
    modo: nativo ? 'nativo' : (navigator.bluetooth ? 'web' : null),   // null: este navegador no tiene Bluetooth
    conectado: null                                                    // id del dispositivo conectado
  };
  var dispositivosWeb = {};   // en la web, el objeto BluetoothDevice de cada id
  var iniciado = false;

  function plugin(metodo, opciones) { return cap.nativePromise('BluetoothLe', metodo, opciones || {}); }

  /* Error con un código que la pantalla sabe explicar sin tecnicismos. */
  function fallo(codigo, original) {
    var e = new Error(codigo);
    e.codigo = codigo;
    e.original = original;
    return e;
  }
  function traducirError(e) {
    if (e && e.codigo) return e;
    var t = String(e && (e.message || e.errorMessage) || e || '');
    var nombre = e && e.name || '';
    if (/permission/i.test(t) || nombre === 'SecurityError') return fallo('permiso', e);
    if (/cancel|no device found/i.test(t) || nombre === 'NotFoundError') return fallo('cancelado', e);
    if (/not enabled|disabled|turned off|adapter is not available|bluetooth adapter not available/i.test(t)) return fallo('apagado', e);
    if (/not supported|ble is not available|not available/i.test(t)) return fallo('nosoportado', e);
    if (/timeout|timed out/i.test(t)) return fallo('tiempo', e);
    return fallo('fallo', e);
  }

  /* App Android: permisos (la primera vez Android pregunta) y textos de la ventana nativa en español. */
  function preparar() {
    if (B.modo !== 'nativo' || iniciado) return Promise.resolve();
    return plugin('initialize', { androidNeverForLocation: true })
      .then(function () {
        iniciado = true;
        return plugin('setDisplayStrings', {
          scanning: 'Buscando dispositivos cercanos…', cancel: 'Cancelar',
          availableDevices: 'Dispositivos Bluetooth cercanos', noDeviceFound: 'No he encontrado ningún dispositivo'
        }).catch(function () {});
      });
  }

  function comprobarActivado() {
    if (B.modo === 'nativo') {
      return plugin('isEnabled').then(function (r) { if (!r || !r.value) throw fallo('apagado'); });
    }
    if (navigator.bluetooth.getAvailability) {
      return navigator.bluetooth.getAvailability().then(function (si) { if (!si) throw fallo('apagado'); });
    }
    return Promise.resolve();
  }

  /* Abre la ventana del sistema con los dispositivos cercanos. Devuelve { id, nombre }.
     «nombre»: si se pasa, en la web solo se muestra ese dispositivo (reconectar el de siempre). */
  B.elegir = function (nombre) {
    if (!B.modo) return Promise.reject(fallo('nosoportado'));
    return preparar().then(comprobarActivado).then(function () {
      if (B.modo === 'nativo') {
        return plugin('requestDevice', {}).then(function (d) {
          return { id: d.deviceId, nombre: d.name || 'Dispositivo sin nombre' };
        });
      }
      var opciones = nombre ? { filters: [{ name: nombre }], optionalServices: ['battery_service'] }
        : { acceptAllDevices: true, optionalServices: ['battery_service'] };
      return navigator.bluetooth.requestDevice(opciones).then(function (d) {
        dispositivosWeb[d.id] = d;
        return { id: d.id, nombre: d.name || 'Dispositivo sin nombre' };
      });
    }).catch(function (e) { throw traducirError(e); });
  };

  /* Conecta. alDesconectar se llama si el dispositivo se desconecta solo (apagado, lejos, sin batería). */
  B.conectar = function (dispositivo, alDesconectar) {
    var id = dispositivo.id;
    function avisar() { if (B.conectado === id) { B.conectado = null; if (alDesconectar) alDesconectar(); } }
    var conexion;
    if (B.modo === 'nativo') {
      conexion = preparar().then(comprobarActivado).then(function () {
        try { cap.addListener('BluetoothLe', 'disconnected|' + id, avisar); } catch (e) { /* sin aviso de desconexión */ }
        return plugin('connect', { deviceId: id, timeout: ESPERA_CONEXION });
      });
    } else {
      var d = dispositivosWeb[id];
      if (!d) return Promise.reject(fallo('elegir'));   // en la web hay que volver a elegirlo en la ventana
      d.addEventListener('gattserverdisconnected', avisar);
      var limite = new Promise(function (res, rej) { window.setTimeout(function () { rej(fallo('tiempo')); }, ESPERA_CONEXION); });
      conexion = Promise.race([d.gatt.connect(), limite]);
    }
    return conexion.then(function () { B.conectado = id; return dispositivo; })
      .catch(function (e) { throw traducirError(e); });
  };

  /* Nivel de batería real (servicio estándar de batería). null si el dispositivo no lo ofrece. */
  B.leerBateria = function (id) {
    var lectura;
    if (B.modo === 'nativo') {
      lectura = plugin('read', { deviceId: id, service: BATERIA_SERVICIO, characteristic: BATERIA_NIVEL })
        .then(function (r) { return parseInt(String(r.value).replace(/\s/g, '').slice(0, 2), 16); });
    } else if (dispositivosWeb[id]) {
      lectura = dispositivosWeb[id].gatt.getPrimaryService('battery_service')
        .then(function (s) { return s.getCharacteristic('battery_level'); })
        .then(function (c) { return c.readValue(); })
        .then(function (v) { return v.getUint8(0); });
    } else return Promise.resolve(null);
    return lectura.then(function (n) { return isNaN(n) || n > 100 ? null : n; }, function () { return null; });
  };

  /* Desconexión pedida por el usuario: no dispara el aviso de «se ha desconectado». */
  B.desconectar = function () {
    var id = B.conectado;
    B.conectado = null;
    if (!id) return Promise.resolve();
    if (B.modo === 'nativo') return plugin('disconnect', { deviceId: id }).catch(function () {});
    var d = dispositivosWeb[id];
    if (d && d.gatt.connected) d.gatt.disconnect();
    return Promise.resolve();
  };

  /* Ayudas de la app Android para resolver el problema sin salir a buscar los ajustes. */
  B.activar = function () { return B.modo === 'nativo' ? preparar().then(function () { return plugin('requestEnable'); }) : Promise.reject(fallo('apagado')); };
  B.abrirAjustesApp = function () { return B.modo === 'nativo' ? plugin('openAppSettings') : Promise.resolve(); };
})(window.FV);
