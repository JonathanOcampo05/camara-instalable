// app.js - Instalabilidad + cámara con pre-permiso (sin async/await)

var streamActual = null;
var modoCamaraActual = 'environment'; // 'environment' = trasera | 'user' = frontal

var btnInstalar = document.getElementById('btn-instalar');
var btnPreparar = document.getElementById('btn-preparar-camara');
var btnConfirmar = document.getElementById('btn-confirmar-permiso');
var btnAlternar = document.getElementById('btn-alternar-camara');
var btnApagar = document.getElementById('btn-apagar-camara');
var avisoPermiso = document.getElementById('aviso-permiso');
var visorVideo = document.getElementById('visor-camara');
var mensajeEstado = document.getElementById('mensaje-estado');

function actualizarMensajeEstado(texto) {
  mensajeEstado.textContent = texto;
}

function actualizarBotones(activa) {
  btnAlternar.disabled = !activa;
  btnApagar.disabled = !activa;
}

/* ---------- Instalabilidad ---------- */

var eventoInstalacionDiferido = null;

window.addEventListener('beforeinstallprompt', function (event) {
  event.preventDefault();
  eventoInstalacionDiferido = event;
  btnInstalar.hidden = false;
});

btnInstalar.addEventListener('click', function () {
  if (!eventoInstalacionDiferido) { return; }
  eventoInstalacionDiferido.prompt();
  eventoInstalacionDiferido.userChoice.then(function (resultado) {
    if (resultado.outcome === 'accepted') {
      btnInstalar.hidden = true;
    }
    eventoInstalacionDiferido = null;
  });
});

window.addEventListener('appinstalled', function () {
  btnInstalar.hidden = true;
});

function verificarEntornoIOS() {
  var esIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
  var estaInstalada = window.navigator.standalone === true ||
    window.matchMedia('(display-mode: standalone)').matches;

  if (esIOS && !estaInstalada) {
    var guiaIOS = document.getElementById('instrucciones-ios');
    if (guiaIOS) { guiaIOS.hidden = false; }
  }
}
verificarEntornoIOS();

/* ---------- Cámara ---------- */

function detenerCamaraActiva() {
  if (streamActual) {
    streamActual.getTracks().forEach(function (track) { track.stop(); });
    streamActual = null;
  }
}

function iniciarCamara(modo) {
  detenerCamaraActiva();
  visorVideo.srcObject = null;

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    actualizarMensajeEstado('Este navegador o contexto no permite acceder a la cámara (se requiere HTTPS).');
    return Promise.resolve();
  }

  actualizarMensajeEstado('Solicitando cámara...');
  actualizarBotones(false);

  return navigator.mediaDevices.getUserMedia({ video: { facingMode: modo }, audio: false })
    .then(function (stream) {
      streamActual = stream;
      visorVideo.srcObject = stream;
      actualizarBotones(true);
      actualizarMensajeEstado('Cámara activa (' + (modo === 'environment' ? 'Trasera' : 'Frontal') + ')');
    })
    .catch(function (error) {
      if (error.name === 'NotAllowedError') {
        actualizarMensajeEstado('Permiso denegado. Habilita el acceso a la cámara en los ajustes de tu navegador.');
      } else if (error.name === 'NotFoundError' || error.name === 'OverconstrainedError') {
        actualizarMensajeEstado('No se detectó el sensor de cámara solicitado en este dispositivo.');
      } else if (error.name === 'NotReadableError') {
        actualizarMensajeEstado('La cámara está siendo usada por otra aplicación o no pudo liberarse.');
      } else {
        actualizarMensajeEstado('Error al acceder al hardware: ' + error.message);
      }
    });
}

// Paso 1: aviso explicativo
btnPreparar.addEventListener('click', function () {
  avisoPermiso.hidden = false;
});

// Paso 2: consentimiento y encendido
btnConfirmar.addEventListener('click', function () {
  avisoPermiso.hidden = true;
  iniciarCamara(modoCamaraActual);
});

btnAlternar.addEventListener('click', function () {
  modoCamaraActual = modoCamaraActual === 'environment' ? 'user' : 'environment';
  iniciarCamara(modoCamaraActual);
});

btnApagar.addEventListener('click', function () {
  detenerCamaraActiva();
  visorVideo.srcObject = null;
  actualizarBotones(false);
  actualizarMensajeEstado('Cámara apagada.');
});

window.addEventListener('pagehide', detenerCamaraActiva);

/* ---------- Service Worker ---------- */

if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function (e) {
      console.warn('SW no registrado:', e);
    });
  });
}
