/* Turismaya – interacciones del sitio */
(function () {
  'use strict';

  /* ---------- Menú en celular ---------- */
  var menuBtn = document.getElementById('menu-btn');
  var menu = document.getElementById('menu-movil');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', function () {
      var abierto = menu.classList.toggle('abierto');
      menuBtn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    document.querySelectorAll('[data-cerrar-menu]').forEach(function (a) {
      a.addEventListener('click', function () {
        menu.classList.remove('abierto');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- Pestañas del formulario ---------- */
  var textos = {
    viaje: {
      titulo: 'Cotiza tu viaje',
      intro: 'Cuéntanos a dónde vas y te respondemos con una cotización.',
      detalle: 'Detalles del viaje',
      ph: 'Número de pasajeros, horarios, paradas…'
    },
    personal: {
      titulo: 'Cotiza transporte de personal',
      intro: 'Cuéntanos sobre tu empresa y tus turnos, y te enviamos una propuesta de rutas.',
      detalle: 'Detalles del servicio',
      ph: 'Puntos de recogida, días de servicio, tipo de contrato…'
    }
  };
  var tabBtns = document.querySelectorAll('.tab-btn');

  function elegirPestana(tipo) {
    var t = textos[tipo];
    if (!t) return;
    document.getElementById('form-titulo').textContent = t.titulo;
    document.getElementById('form-intro').textContent = t.intro;
    document.getElementById('detalle-label').textContent = t.detalle;
    document.getElementById('detalle-campo').placeholder = t.ph;
    document.getElementById('campo-tipo').value = tipo;
    document.querySelectorAll('.grupo-campos').forEach(function (g) {
      var activo = g.getAttribute('data-grupo') === tipo;
      g.hidden = !activo;
      g.disabled = !activo;
    });
    tabBtns.forEach(function (b) {
      var activo = b.getAttribute('data-tab') === tipo;
      b.setAttribute('aria-pressed', activo ? 'true' : 'false');
      b.style.background = activo ? '#19408C' : 'transparent';
      b.style.color = activo ? '#FFFFFF' : '#19408C';
    });
  }
  document.querySelectorAll('[data-tab]').forEach(function (el) {
    el.addEventListener('click', function () { elegirPestana(el.getAttribute('data-tab')); });
  });

  /* ---------- Carrusel de clientes ---------- */
  var pista = document.getElementById('carrusel-pista');
  var ventana = document.getElementById('carrusel-ventana');
  var puntos = document.getElementById('carrusel-puntos');
  if (pista && ventana && puntos) {
    var PASO = 196; // 180 px de tarjeta + 16 px de separación
    var total = pista.children.length;
    var i = 0, visibles = 5, timer = null;

    function calcularVisibles() {
      var w = window.innerWidth;
      return w < 640 ? 1 : w < 1024 ? 3 : 5;
    }
    function maximo() { return Math.max(0, total - visibles); }
    function pintar() {
      pista.style.transform = 'translateX(' + (-i * PASO) + 'px)';
      Array.prototype.forEach.call(puntos.children, function (p, k) {
        var activo = k === i;
        p.style.width = activo ? '28px' : '10px';
        p.style.background = activo ? '#F5B335' : 'rgba(255,255,255,0.5)';
        p.setAttribute('aria-current', activo ? 'true' : 'false');
      });
    }
    function crearPuntos() {
      puntos.innerHTML = '';
      for (var k = 0; k <= maximo(); k++) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', 'Ir a la posición ' + (k + 1));
        b.style.cssText = 'width:10px;height:10px;border-radius:999px;border:0;padding:0;cursor:pointer;transition:width .3s ease';
        (function (n) { b.addEventListener('click', function () { i = n; pintar(); reiniciar(); }); })(k);
        puntos.appendChild(b);
      }
    }
    function ajustar() {
      var v = calcularVisibles();
      if (v !== visibles || !puntos.children.length) {
        visibles = v;
        i = Math.min(i, maximo());
        ventana.style.flexBasis = (visibles * PASO - 16) + 'px';
        crearPuntos();
      }
      pintar();
    }
    function mover(d) { var m = maximo(); i = (i + d + m + 1) % (m + 1); pintar(); }
    function reiniciar() { clearInterval(timer); timer = setInterval(function () { mover(1); }, 3000); }

    document.getElementById('carrusel-prev').addEventListener('click', function () { mover(-1); reiniciar(); });
    document.getElementById('carrusel-next').addEventListener('click', function () { mover(1); reiniciar(); });
    ventana.addEventListener('mouseenter', function () { clearInterval(timer); });
    ventana.addEventListener('mouseleave', reiniciar);
    window.addEventListener('resize', ajustar);
    visibles = 0;
    ajustar();
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) reiniciar();
  }

  /* ---------- Envío del formulario ---------- */
  var form = document.getElementById('form-cotiza');
  if (form) {
    var msg = document.getElementById('form-mensaje');
    var btn = document.getElementById('form-enviar');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var ok = true;
      form.querySelectorAll('fieldset:not([disabled]) [required]').forEach(function (c) {
        var vacio = !c.value.trim();
        var malCorreo = c.type === 'email' && c.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value);
        c.classList.toggle('invalido', vacio || malCorreo);
        if (vacio || malCorreo) ok = false;
      });
      if (!ok) {
        msg.style.color = '#D93025';
        msg.textContent = 'Revisa los campos marcados con * y que el correo sea válido.';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Enviando…';
      msg.textContent = '';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
        .then(function (res) {
          if (res.ok) {
            form.reset();
            elegirPestana(document.getElementById('campo-tipo').value);
            msg.style.color = '#1E7D46';
            msg.textContent = '¡Gracias! Recibimos tu solicitud y te contactaremos muy pronto.';
          } else {
            throw new Error(res.error || 'error');
          }
        })
        .catch(function () {
          msg.style.color = '#D93025';
          msg.textContent = 'No pudimos enviar tu solicitud. Escríbenos por WhatsApp al 999 442 50 50 o a hola@turismaya.com.';
        })
        .then(function () { btn.disabled = false; btn.textContent = 'Enviar solicitud'; });
    });
  }
})();
