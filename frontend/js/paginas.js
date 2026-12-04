/**
 * ParkPro - Comportamiento compartido de páginas interiores.
 * - Header con efecto al hacer scroll.
 * - Menú móvil accesible.
 * - Enlaces de sesión según el rol del usuario.
 * - Botones de plan según si hay sesión iniciada.
 */
(function () {
  const header = document.getElementById('siteHeader');
  const toggle = document.getElementById('navToggle');
  const nav = document.getElementById('siteNav');

  // Efecto del header al hacer scroll
  const actualizarHeader = () => {
    if (!header) return;
    header.classList.toggle('is-scrolled', window.scrollY > 10);
  };

  actualizarHeader();
  window.addEventListener('scroll', actualizarHeader, { passive: true });

  // Menú móvil
  if (toggle && nav) {
    const cerrarMenu = () => {
      nav.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Abrir menú');
      toggle.innerHTML = '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    };

    toggle.addEventListener('click', () => {
      const abierto = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(abierto));
      toggle.setAttribute('aria-label', abierto ? 'Cerrar menú' : 'Abrir menú');
      toggle.innerHTML = abierto
        ? '<i class="fa-solid fa-xmark" aria-hidden="true"></i>'
        : '<i class="fa-solid fa-bars" aria-hidden="true"></i>';
    });

    nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) cerrarMenu();
    });

    document.addEventListener('click', (event) => {
      if (!nav.classList.contains('is-open')) return;
      if (!event.target.closest('.site-header')) cerrarMenu();
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') cerrarMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) cerrarMenu();
    });
  }

  // Enlaces de sesión
  const Session = window.ParkProSession;
  const usuario = Session ? Session.obtener() : null;
  const esAdmin = usuario && (usuario.rol || 'cliente') === 'admin';

  if (usuario) {
    document.querySelectorAll('.js-session-link').forEach((enlace) => {
      enlace.href = esAdmin ? 'admin.html' : 'dashboard.html';
      enlace.textContent = esAdmin ? 'Panel admin' : 'Mi panel';
    });
  }

  // Botones "Elegir plan": conservan la modalidad y guían al registro o al panel
  document.querySelectorAll('.js-plan-link').forEach((enlace) => {
    const plan = enlace.dataset.plan;
    if (!plan) return;

    if (!usuario) {
      enlace.href = `registro.html?plan=${encodeURIComponent(plan)}`;
    } else if (esAdmin) {
      enlace.href = 'admin.html';
    } else {
      enlace.href = `dashboard.html?plan=${encodeURIComponent(plan)}#tabReservas`;
    }
  });
})();
