/**
 * ParkPro - Contacto.
 * - Disponibilidad de agentes según el horario de atención.
 * - Selección de agente y precarga del formulario.
 * - Validación del formulario y confirmación de envío.
 */
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('formContacto');
  const estadoMensaje = document.getElementById('contactoEstado');
  const botonEnviar = document.getElementById('btnEnviarContacto');

  const agenteInput = document.getElementById('contactoAgente');
  const agenteBox = document.getElementById('agenteSeleccionado');
  const agenteNombre = document.getElementById('agenteSeleccionadoNombre');
  const agenteRol = document.getElementById('agenteSeleccionadoRol');
  const agenteAvatar = document.getElementById('agenteSeleccionadoAvatar');
  const agenteQuitar = document.getElementById('agenteSeleccionadoQuitar');

  const tarjetas = Array.from(document.querySelectorAll('.agent-card'));
  const contador = document.getElementById('agentsCount');
  const etiquetaContador = document.getElementById('agentsLabel');
  const nota = document.getElementById('agentsNote');
  const actualizado = document.getElementById('agentsUpdated');

  const HORARIO = { apertura: 7, cierre: 21 };
  const ETIQUETAS = {
    disponible: 'Disponible',
    ocupado: 'En llamada',
    fuera: 'Fuera de línea',
  };
  const CLASES = {
    disponible: 'is-online',
    ocupado: 'is-busy',
    fuera: 'is-offline',
  };

  let agenteActual = null;

  // ----------------------------------------------------------
  // Disponibilidad
  // ----------------------------------------------------------
  const dentroDeHorario = () => {
    const ahora = new Date();
    const dia = ahora.getDay(); // 0 = domingo
    const hora = ahora.getHours() + ahora.getMinutes() / 60;
    return dia !== 0 && hora >= HORARIO.apertura && hora < HORARIO.cierre;
  };

  const estadoDe = (tarjeta) => {
    if (tarjeta.dataset.human !== 'true') return 'disponible';

    const base = tarjeta.dataset.statusBase || 'disponible';
    if (base === 'fuera') return 'fuera';
    if (!dentroDeHorario()) return 'fuera';
    return base === 'ocupado' ? 'ocupado' : 'disponible';
  };

  const pintarEstado = (tarjeta, estado) => {
    const pill = tarjeta.querySelector('.agent-status');
    if (!pill) return;

    pill.classList.remove('is-online', 'is-busy', 'is-offline');
    pill.classList.add(CLASES[estado]);

    const texto = pill.querySelector('.agent-status__text');
    if (texto) {
      texto.textContent =
        tarjeta.dataset.human === 'true'
          ? ETIQUETAS[estado]
          : 'Disponible 24/7';
    }

    const botonTexto = tarjeta.querySelector('.agent-select__text');
    if (botonTexto && tarjeta.dataset.human === 'true') {
      const corto = tarjeta.dataset.short || tarjeta.dataset.name;
      botonTexto.textContent =
        estado === 'disponible' ? `Hablar con ${corto}` : `Dejar mensaje a ${corto}`;
    }
  };

  const actualizarDisponibilidad = () => {
    let disponibles = 0;

    tarjetas.forEach((tarjeta) => {
      const estado = estadoDe(tarjeta);
      pintarEstado(tarjeta, estado);
      if (estado === 'disponible') disponibles += 1;
    });

    if (contador) contador.textContent = String(disponibles);
    if (etiquetaContador) {
      etiquetaContador.textContent =
        disponibles === 1 ? 'agente disponible' : 'agentes disponibles';
    }

    if (nota) {
      nota.innerHTML = dentroDeHorario()
        ? '<i class="fa-solid fa-circle-info" aria-hidden="true"></i> Los agentes disponibles responden en pocos minutos. Si eliges uno ocupado, tu mensaje queda en su cola de atención.'
        : '<i class="fa-solid fa-moon" aria-hidden="true"></i> Nuestros agentes humanos están fuera de línea. Parki responde al instante y el equipo retoma los mensajes el próximo día hábil.';
    }

    if (actualizado) {
      const hora = new Date().toLocaleTimeString('es-PE', {
        hour: '2-digit',
        minute: '2-digit',
      });
      actualizado.textContent = `Actualizado ${hora}`;
    }

    // Mantiene sincronizado el aviso del agente elegido
    if (agenteActual) {
      const tarjeta = tarjetas.find((item) => item.dataset.agent === agenteActual.id);
      if (tarjeta) {
        agenteActual.estado = estadoDe(tarjeta);
        if (agenteRol) {
          agenteRol.textContent = `${agenteActual.rol} · ${descripcionEstado(agenteActual.estado)}`;
        }
      }
    }
  };

  const descripcionEstado = (estado) => {
    if (estado === 'disponible') return 'Disponible ahora';
    if (estado === 'ocupado') return 'En llamada · responderá luego';
    return 'Fuera de línea · responderá al volver';
  };

  // ----------------------------------------------------------
  // Selección de agente
  // ----------------------------------------------------------
  const limpiarAgente = () => {
    agenteActual = null;
    if (agenteInput) agenteInput.value = '';
    if (agenteBox) agenteBox.hidden = true;
    tarjetas.forEach((tarjeta) => tarjeta.classList.remove('is-selected'));
  };

  const seleccionarAgente = (tarjeta) => {
    agenteActual = {
      id: tarjeta.dataset.agent,
      nombre: tarjeta.dataset.name,
      rol: tarjeta.dataset.role,
      avatar: tarjeta.dataset.avatar,
      estado: estadoDe(tarjeta),
    };

    if (agenteInput) agenteInput.value = agenteActual.nombre;
    if (agenteBox) agenteBox.hidden = false;
    if (agenteNombre) agenteNombre.textContent = agenteActual.nombre;
    if (agenteRol) {
      agenteRol.textContent = `${agenteActual.rol} · ${descripcionEstado(agenteActual.estado)}`;
    }
    if (agenteAvatar) agenteAvatar.textContent = agenteActual.avatar;

    // Sugiere el asunto según la especialidad, sin pisar una elección previa
    const asunto = document.getElementById('contactoAsunto');
    const asuntosPorAgente = {
      valeria: 'reservas',
      diego: 'pagos',
      camila: 'soporte',
      marco: 'empresas',
    };
    if (asunto && !asunto.value && asuntosPorAgente[agenteActual.id]) {
      asunto.value = asuntosPorAgente[agenteActual.id];
    }

    tarjetas.forEach((item) => item.classList.toggle('is-selected', item === tarjeta));

    const seccion = document.getElementById('contacto');
    if (seccion) seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });

    setTimeout(() => {
      const campos = ['contactoNombre', 'contactoEmail', 'contactoMensaje']
        .map((id) => document.getElementById(id))
        .filter(Boolean);
      const primerVacio = campos.find((campo) => !campo.value.trim());
      (primerVacio || document.getElementById('contactoMensaje'))?.focus({ preventScroll: true });
    }, 450);
  };

  tarjetas.forEach((tarjeta) => {
    const boton = tarjeta.querySelector('.agent-select');
    boton?.addEventListener('click', () => seleccionarAgente(tarjeta));
  });

  agenteQuitar?.addEventListener('click', limpiarAgente);

  // ----------------------------------------------------------
  // Formulario
  // ----------------------------------------------------------
  if (form) {
    const campos = {
      contactoNombre: document.getElementById('contactoNombre'),
      contactoEmail: document.getElementById('contactoEmail'),
      contactoAsunto: document.getElementById('contactoAsunto'),
      contactoMensaje: document.getElementById('contactoMensaje'),
    };

    const emailValido = (valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor);

    const mostrarError = (id, texto) => {
      const campo = campos[id];
      const error = document.querySelector(`[data-error-for="${id}"]`);

      if (error) {
        error.textContent = texto;
        error.hidden = !texto;
      }

      if (campo) {
        campo.classList.toggle('is-invalid', Boolean(texto));
        campo.setAttribute('aria-invalid', texto ? 'true' : 'false');
      }
    };

    const limpiarErrores = () => {
      Object.keys(campos).forEach((id) => mostrarError(id, ''));
    };

    const mostrarEstado = (texto, tipo) => {
      if (!estadoMensaje) return;
      estadoMensaje.hidden = false;
      estadoMensaje.className = `form-status form-status--${tipo}`;
      estadoMensaje.textContent = texto;
    };

    const validar = () => {
      limpiarErrores();
      let valido = true;

      if (!campos.contactoNombre || campos.contactoNombre.value.trim().length < 3) {
        mostrarError('contactoNombre', 'Escribe al menos 3 caracteres.');
        valido = false;
      }

      if (!campos.contactoEmail || !emailValido(campos.contactoEmail.value.trim())) {
        mostrarError('contactoEmail', 'Ingresa un correo electrónico válido.');
        valido = false;
      }

      if (!campos.contactoAsunto || !campos.contactoAsunto.value) {
        mostrarError('contactoAsunto', 'Selecciona un tema de consulta.');
        valido = false;
      }

      if (!campos.contactoMensaje || campos.contactoMensaje.value.trim().length < 10) {
        mostrarError('contactoMensaje', 'Cuéntanos un poco más (mínimo 10 caracteres).');
        valido = false;
      }

      return valido;
    };

    form.addEventListener('input', (event) => {
      const id = event.target.id;
      if (id && campos[id]) mostrarError(id, '');

      if (estadoMensaje && !estadoMensaje.hidden) {
        estadoMensaje.hidden = true;
      }
    });

    form.addEventListener('change', (event) => {
      const id = event.target.id;
      if (id && campos[id]) mostrarError(id, '');
    });

    form.addEventListener('submit', (event) => {
      event.preventDefault();

      if (!validar()) {
        mostrarEstado('Revisa los campos marcados para continuar.', 'error');
        form.querySelector('.is-invalid')?.focus();
        return;
      }

      const destino = agenteActual ? agenteActual.nombre : 'nuestro equipo';
      const nombre = campos.contactoNombre.value.trim().split(/\s+/)[0];
      const correo = campos.contactoEmail.value.trim();
      const textoOriginal = botonEnviar ? botonEnviar.innerHTML : '';

      if (botonEnviar) {
        botonEnviar.disabled = true;
        botonEnviar.innerHTML =
          '<i class="fa-solid fa-circle-notch fa-spin" aria-hidden="true"></i> Enviando...';
      }

      // Simulación de envío: aquí se conectaría con el endpoint de contacto.
      setTimeout(() => {
        mostrarEstado(
          `Gracias, ${nombre}. Tu mensaje fue enviado a ${destino}. Te responderemos a ${correo}.`,
          'success',
        );

        form.reset();
        limpiarErrores();
        limpiarAgente();

        if (botonEnviar) {
          botonEnviar.disabled = false;
          botonEnviar.innerHTML = textoOriginal;
        }
      }, 900);
    });
  }

  // ----------------------------------------------------------
  // Inicialización
  // ----------------------------------------------------------
  actualizarDisponibilidad();
  setInterval(actualizarDisponibilidad, 60000);
});
