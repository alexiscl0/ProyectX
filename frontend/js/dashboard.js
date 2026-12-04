/**
 * ParkPro - Dashboard de gestión.
 * Consume la API REST (Fetch API) para el CRUD de vehículos, reservas
 * y (solo admin) precios.
 */
(function () {
  const Session = window.ParkProSession;
  const API = window.ParkProAPI;
  const usuario = Session ? Session.obtener() : null;

  if (!usuario || !usuario.id) {
    window.location.href = 'login.html';
    return;
  }

  const esAdmin = (usuario.rol || 'cliente') === 'admin';
  const estado = {
    vehiculos: [],
    reservas: [],
    precios: [],
  };

  const PLANES = { diario: 'Diario', mensual: 'Mensual', anual: 'Anual' };
  const planParam = (new URLSearchParams(window.location.search).get('plan') || '').toLowerCase();
  const planSolicitado = !esAdmin && PLANES[planParam] ? planParam : null;
  let planPendiente = planSolicitado;

  const $ = (id) => document.getElementById(id);

  const TIPO_LABEL = { auto: 'Auto', moto: 'Motocicleta', camion: 'Camión' };
  const MODALIDAD_LABEL = { diario: 'Diario', mensual: 'Mensual', anual: 'Anual' };
  const ESTADO_BADGE = {
    activa: 'text-bg-success',
    cancelada: 'text-bg-danger',
    finalizada: 'text-bg-secondary',
  };

  const escapeHtml = (value) =>
    String(value ?? '').replace(/[&<>"']/g, (char) => {
      const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return mapa[char];
    });

  const formatoMoneda = (valor) => `S/ ${Number(valor || 0).toFixed(2)}`;

  const formatoFecha = (valor) => {
    if (!valor) return '—';
    const [anio, mes, dia] = String(valor).slice(0, 10).split('-');
    return `${dia}/${mes}/${anio}`;
  };

  const fechaISO = (fecha) => {
    const anio = fecha.getFullYear();
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${anio}-${mes}-${dia}`;
  };

  const fechasSegunPlan = (plan) => {
    const hoy = new Date();
    const fin = new Date(hoy);
    const dias = plan === 'diario' ? 1 : plan === 'anual' ? 365 : 30;
    fin.setDate(fin.getDate() + dias);
    return { inicio: fechaISO(hoy), fin: fechaISO(fin) };
  };

  // Duración nominal de cada modalidad, igual que en el backend.
  const DURACION_MODALIDAD = { diario: 1, mensual: 30, anual: 365 };
  const PERIODO_LABEL = { diario: 'día', mensual: 'mes', anual: 'año' };
  const MS_POR_DIA = 24 * 60 * 60 * 1000;

  const plural = (cantidad, singular, plural_) =>
    `${cantidad} ${cantidad === 1 ? singular : plural_}`;

  // Refleja en el modal cómo se multiplica la tarifa según la modalidad.
  const actualizarResumenPrecio = () => {
    const tarifaEl = $('resumenPrecioTarifa');
    if (!tarifaEl) return;

    const tipo = $('reservaTipo').value;
    const modalidad = $('reservaModalidad').value;
    const inicio = $('reservaInicio').value;
    const fin = $('reservaFin').value;

    const reiniciar = () => {
      $('resumenPrecioPeriodo').textContent = '';
      tarifaEl.textContent = '—';
      $('resumenPrecioDuracion').textContent = '—';
      $('resumenPrecioTotal').textContent = '—';
    };

    const precio = estado.precios.find(
      (item) => item.tipo_vehiculo === tipo && item.modalidad === modalidad,
    );

    if (!precio || !inicio || !fin) {
      reiniciar();
      return;
    }

    const duracion = DURACION_MODALIDAD[modalidad] || 1;
    const dias = Math.max(0, Math.round((Date.parse(fin) - Date.parse(inicio)) / MS_POR_DIA));
    const periodosCompletos = Math.floor(dias / duracion);
    const resto = dias % duracion;
    const periodos = Math.max(1, periodosCompletos + (resto > 1 ? 1 : 0));
    const diasMostrados = Math.max(1, dias);
    const total = Number(precio.precio) * periodos;

    $('resumenPrecioPeriodo').textContent = `(${PERIODO_LABEL[modalidad]})`;
    tarifaEl.textContent = `${formatoMoneda(precio.precio)} / ${PERIODO_LABEL[modalidad]}`;
    $('resumenPrecioDuracion').textContent =
      modalidad === 'diario'
        ? plural(diasMostrados, 'día', 'días')
        : `${plural(periodos, PERIODO_LABEL[modalidad], modalidad === 'mensual' ? 'meses' : 'años')} (${plural(diasMostrados, 'día', 'días')})`;
    $('resumenPrecioTotal').textContent = formatoMoneda(total);
  };

  const mostrarAlerta = (mensaje, tipo = 'success') => {
    const alerta = $('alerta');
    if (!alerta) return;
    alerta.className = `alert alert-${tipo}`;
    alerta.textContent = mensaje;
    alerta.classList.remove('d-none');
    clearTimeout(mostrarAlerta._timer);
    mostrarAlerta._timer = setTimeout(() => alerta.classList.add('d-none'), 5000);
  };

  const manejarError = (error) => {
    console.error(error);
    mostrarAlerta(error.message || 'Ocurrió un error inesperado', 'danger');
  };

  // ----------------------------------------------------------
  // Carga de datos
  // ----------------------------------------------------------
  const cargarTodo = async () => {
    try {
      await cargarVehiculos();
    } catch (error) {
      manejarError(error);
    }

    const resultados = await Promise.allSettled([cargarReservas(), cargarPrecios()]);
    resultados.forEach((resultado) => {
      if (resultado.status === 'rejected') {
        manejarError(resultado.reason);
      }
    });
  };

  const cargarVehiculos = async () => {
    const { vehiculos } = await API.get(`/vehiculos?usuario_id=${usuario.id}`);
    estado.vehiculos = vehiculos;
    renderVehiculos();
    poblarSelectVehiculos();
    renderResumen();
  };

  const cargarReservas = async () => {
    const { reservas } = await API.get(`/reservas?usuario_id=${usuario.id}`);
    estado.reservas = reservas;
    renderReservas();
    renderResumen();
  };

  const cargarPrecios = async () => {
    const { precios } = await API.get('/precios');
    estado.precios = precios;
    renderPrecios();
  };

  // ----------------------------------------------------------
  // Render
  // ----------------------------------------------------------
  const renderResumen = () => {
    $('resumenVehiculos').textContent = estado.vehiculos.length;
    $('resumenReservas').textContent = estado.reservas.filter(
      (reserva) => reserva.estado === 'activa',
    ).length;
    const total = estado.reservas
      .filter((reserva) => reserva.estado !== 'cancelada')
      .reduce((acumulado, reserva) => acumulado + Number(reserva.precio || 0), 0);
    $('resumenTotal').textContent = formatoMoneda(total);
  };

  const renderVehiculos = () => {
    const tbody = $('tablaVehiculos');
    const vacio = $('sinVehiculos');
    vacio.classList.toggle('d-none', estado.vehiculos.length > 0);

    tbody.innerHTML = estado.vehiculos
      .map(
        (vehiculo) => `
        <tr>
          <td>${vehiculo.id}</td>
          <td><span class="badge text-bg-info">${TIPO_LABEL[vehiculo.tipo] || escapeHtml(vehiculo.tipo)}</span></td>
          <td>${escapeHtml(vehiculo.marca)} ${escapeHtml(vehiculo.modelo)}</td>
          <td><code>${escapeHtml(vehiculo.placa)}</code></td>
          <td>${escapeHtml(vehiculo.color || '—')}</td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-light me-1"
                    data-action="editar-vehiculo" data-id="${vehiculo.id}"
                    title="Editar vehículo" aria-label="Editar vehículo ${escapeHtml(vehiculo.placa)}">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger"
                    data-action="eliminar-vehiculo" data-id="${vehiculo.id}"
                    title="Eliminar vehículo" aria-label="Eliminar vehículo ${escapeHtml(vehiculo.placa)}">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`,
      )
      .join('');
  };

  const renderReservas = () => {
    const tbody = $('tablaReservas');
    const vacio = $('sinReservas');
    vacio.classList.toggle('d-none', estado.reservas.length > 0);

    tbody.innerHTML = estado.reservas
      .map(
        (reserva) => `
        <tr>
          <td><code>${escapeHtml(reserva.codigo)}</code></td>
          <td>${escapeHtml(reserva.placa)} · ${escapeHtml(reserva.marca)} ${escapeHtml(reserva.modelo)}</td>
          <td>${MODALIDAD_LABEL[reserva.modalidad] || escapeHtml(reserva.modalidad)}
              <small class="text-secondary d-block">${TIPO_LABEL[reserva.tipo_espacio] || ''}</small>
          </td>
          <td>${formatoFecha(reserva.fecha_inicio)}<br><span class="text-secondary">al ${formatoFecha(reserva.fecha_fin)}</span></td>
          <td>${formatoMoneda(reserva.precio)}</td>
          <td><span class="badge ${ESTADO_BADGE[reserva.estado] || 'text-bg-secondary'}">${escapeHtml(reserva.estado)}</span></td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-light me-1"
                    data-action="editar-reserva" data-id="${reserva.id}"
                    title="Editar reserva" aria-label="Editar reserva ${escapeHtml(reserva.codigo)}">
              <i class="bi bi-pencil"></i>
            </button>
            ${
              reserva.estado === 'activa'
                ? `<button type="button" class="btn btn-sm btn-outline-warning me-1"
                           data-action="cancelar-reserva" data-id="${reserva.id}"
                           title="Cancelar reserva" aria-label="Cancelar reserva ${escapeHtml(reserva.codigo)}">
                     <i class="bi bi-x-circle"></i>
                   </button>`
                : ''
            }
            <button type="button" class="btn btn-sm btn-outline-danger"
                    data-action="eliminar-reserva" data-id="${reserva.id}"
                    title="Eliminar reserva" aria-label="Eliminar reserva ${escapeHtml(reserva.codigo)}">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`,
      )
      .join('');
  };

  const renderPrecios = () => {
    $('btnNuevoPrecio').classList.toggle('d-none', !esAdmin);
    document.querySelectorAll('.acciones-precio').forEach((nodo) => {
      nodo.classList.toggle('d-none', !esAdmin);
    });

    $('tablaPrecios').innerHTML = estado.precios
      .map(
        (precio) => `
        <tr>
          <td>${TIPO_LABEL[precio.tipo_vehiculo] || escapeHtml(precio.tipo_vehiculo)}</td>
          <td>${MODALIDAD_LABEL[precio.modalidad] || escapeHtml(precio.modalidad)}</td>
          <td>${formatoMoneda(precio.precio)}</td>
          ${
            esAdmin
              ? `<td class="text-end text-nowrap">
                   <button type="button" class="btn btn-sm btn-outline-light me-1"
                           data-action="editar-precio" data-id="${precio.id}"
                           title="Editar precio" aria-label="Editar precio">
                     <i class="bi bi-pencil"></i>
                   </button>
                   <button type="button" class="btn btn-sm btn-outline-danger"
                           data-action="eliminar-precio" data-id="${precio.id}"
                           title="Eliminar precio" aria-label="Eliminar precio">
                     <i class="bi bi-trash"></i>
                   </button>
                 </td>`
              : ''
          }
        </tr>`,
      )
      .join('');
  };

  const poblarSelectVehiculos = () => {
    const select = $('reservaVehiculo');
    if (!select) return;
    const seleccionado = select.value;

    if (estado.vehiculos.length === 0) {
      select.innerHTML = '<option value="">Primero registra un vehículo</option>';
      return;
    }

    select.innerHTML = estado.vehiculos
      .map(
        (vehiculo) =>
          `<option value="${vehiculo.id}">${escapeHtml(vehiculo.placa)} · ${escapeHtml(vehiculo.marca)} ${escapeHtml(vehiculo.modelo)}</option>`,
      )
      .join('');

    if (seleccionado && estado.vehiculos.some((v) => String(v.id) === seleccionado)) {
      select.value = seleccionado;
    }
  };

  // ----------------------------------------------------------
  // Modales
  // ----------------------------------------------------------
  const abrirModalVehiculo = (vehiculo = null) => {
    const form = $('formVehiculo');
    form.reset();
    form.classList.remove('was-validated');
    $('vehiculoId').value = vehiculo ? vehiculo.id : '';
    $('tituloModalVehiculo').textContent = vehiculo ? 'Editar vehículo' : 'Nuevo vehículo';

    if (vehiculo) {
      $('vehiculoTipo').value = vehiculo.tipo;
      $('vehiculoMarca').value = vehiculo.marca;
      $('vehiculoModelo').value = vehiculo.modelo;
      $('vehiculoPlaca').value = vehiculo.placa;
      $('vehiculoColor').value = vehiculo.color || '';
    }

    bootstrap.Modal.getOrCreateInstance($('modalVehiculo')).show();
  };

  const sincronizarTipoVehiculo = () => {
    const select = $('reservaVehiculo');
    if (!select) return;

    const vehiculo = estado.vehiculos.find((item) => item.id === Number(select.value));
    if (vehiculo) {
      $('reservaTipo').value = vehiculo.tipo;
    }
    actualizarResumenPrecio();
  };

  const limpiarPlanDeURL = () => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('plan')) return;
    url.searchParams.delete('plan');
    window.history.replaceState({}, '', `${url.pathname}${url.search}${url.hash}`);
  };

  const abrirModalReserva = (reserva = null) => {
    const form = $('formReserva');
    const aviso = $('avisoPlanReserva');

    form.reset();
    form.classList.remove('was-validated');
    $('reservaId').value = reserva ? reserva.id : '';
    $('tituloModalReserva').textContent = reserva ? 'Editar reserva' : 'Nueva reserva';

    if (aviso) {
      aviso.classList.add('d-none');
      aviso.textContent = '';
    }

    poblarSelectVehiculos();

    if (reserva) {
      $('reservaVehiculo').value = reserva.vehiculo_id;
      $('reservaTipo').value = reserva.tipo_espacio;
      $('reservaModalidad').value = reserva.modalidad;
      $('reservaInicio').value = String(reserva.fecha_inicio).slice(0, 10);
      $('reservaFin').value = String(reserva.fecha_fin).slice(0, 10);
      $('reservaNotas').value = reserva.notas || '';
    } else {
      const { inicio, fin } = fechasSegunPlan(planPendiente);
      $('reservaInicio').value = inicio;
      $('reservaFin').value = fin;
      sincronizarTipoVehiculo();

      if (planPendiente) {
        $('reservaModalidad').value = planPendiente;
        if (aviso) {
          aviso.textContent = `Plan ${PLANES[planPendiente]} seleccionado. Revisa las fechas y confirma tu reserva.`;
          aviso.classList.remove('d-none');
        }
      }
    }

    bootstrap.Modal.getOrCreateInstance($('modalReserva')).show();
    actualizarResumenPrecio();
  };

  const aplicarPlanPendiente = () => {
    if (!planPendiente) return;

    const botonTab = document.querySelector('[data-bs-target="#tabReservas"]');
    if (botonTab && window.bootstrap) {
      bootstrap.Tab.getOrCreateInstance(botonTab).show();
    }

    if (estado.vehiculos.length === 0) {
      mostrarAlerta(
        `Elegiste el plan ${PLANES[planPendiente]}. Registra tu vehículo para completar la reserva.`,
        'warning',
      );
      abrirModalVehiculo();
      return;
    }

    abrirModalReserva();
  };

  const abrirModalPrecio = (precio = null) => {
    const form = $('formPrecio');
    form.reset();
    form.classList.remove('was-validated');
    $('precioId').value = precio ? precio.id : '';
    $('tituloModalPrecio').textContent = precio ? 'Editar precio' : 'Nuevo precio';

    if (precio) {
      $('precioTipo').value = precio.tipo_vehiculo;
      $('precioModalidad').value = precio.modalidad;
      $('precioValor').value = precio.precio;
    }

    bootstrap.Modal.getOrCreateInstance($('modalPrecio')).show();
  };

  // ----------------------------------------------------------
  // CRUD Vehículos
  // ----------------------------------------------------------
  const guardarVehiculo = async (event) => {
    event.preventDefault();
    const form = $('formVehiculo');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = $('vehiculoId').value;
    const payload = {
      tipo: $('vehiculoTipo').value,
      marca: $('vehiculoMarca').value.trim(),
      modelo: $('vehiculoModelo').value.trim(),
      placa: $('vehiculoPlaca').value.trim().toUpperCase(),
      color: $('vehiculoColor').value.trim(),
    };

    if (!id) {
      payload.usuario_id = Number(usuario.id);
    }

    const eraNuevo = !id;
    const boton = $('btnGuardarVehiculo');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    try {
      if (id) {
        await API.put(`/vehiculos/${id}`, payload);
        mostrarAlerta('Vehículo actualizado correctamente.');
      } else {
        await API.post('/vehiculos', payload);
        mostrarAlerta('Vehículo registrado correctamente.');
      }

      bootstrap.Modal.getOrCreateInstance($('modalVehiculo')).hide();
      await cargarVehiculos();
      await cargarReservas();

      if (eraNuevo && planPendiente) {
        setTimeout(() => aplicarPlanPendiente(), 350);
      }
    } catch (error) {
      manejarError(error);
    } finally {
      boton.disabled = false;
      boton.textContent = 'Guardar vehículo';
    }
  };

  const manejarAccionVehiculo = async (event) => {
    const boton = event.target.closest('button[data-action]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.action;

    if (accion === 'editar-vehiculo') {
      const vehiculo = estado.vehiculos.find((item) => item.id === id);
      if (vehiculo) abrirModalVehiculo(vehiculo);
      return;
    }

    if (accion === 'eliminar-vehiculo') {
      const vehiculo = estado.vehiculos.find((item) => item.id === id);
      const confirmado = window.confirm(
        `¿Eliminar el vehículo ${vehiculo ? vehiculo.placa : id}? También se eliminarán sus reservas.`,
      );
      if (!confirmado) return;

      try {
        await API.delete(`/vehiculos/${id}`);
        mostrarAlerta('Vehículo eliminado correctamente.');
        await cargarVehiculos();
        await cargarReservas();
      } catch (error) {
        manejarError(error);
      }
    }
  };

  // ----------------------------------------------------------
  // CRUD Reservas
  // ----------------------------------------------------------
  const guardarReserva = async (event) => {
    event.preventDefault();
    const form = $('formReserva');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    if (!$('reservaVehiculo').value) {
      mostrarAlerta('Primero debes registrar un vehículo.', 'warning');
      return;
    }

    const id = $('reservaId').value;
    const payload = {
      vehiculo_id: Number($('reservaVehiculo').value),
      tipo_espacio: $('reservaTipo').value,
      modalidad: $('reservaModalidad').value,
      fecha_inicio: $('reservaInicio').value,
      fecha_fin: $('reservaFin').value,
      notas: $('reservaNotas').value.trim(),
    };

    if (!id) {
      payload.usuario_id = Number(usuario.id);
    }

    const boton = $('btnGuardarReserva');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    try {
      if (id) {
        await API.put(`/reservas/${id}`, payload);
        mostrarAlerta('Reserva actualizada correctamente.');
      } else {
        const creada = await API.post('/reservas', payload);
        planPendiente = null;
        limpiarPlanDeURL();

        const aviso = $('avisoPlanReserva');
        if (aviso) aviso.classList.add('d-none');

        mostrarAlerta(
          `Reserva creada con la modalidad ${MODALIDAD_LABEL[payload.modalidad] || payload.modalidad}. Total: ${formatoMoneda(creada.precio)}.`,
        );
      }

      bootstrap.Modal.getOrCreateInstance($('modalReserva')).hide();
      await cargarReservas();
    } catch (error) {
      manejarError(error);
    } finally {
      boton.disabled = false;
      boton.textContent = 'Guardar reserva';
    }
  };

  const manejarAccionReserva = async (event) => {
    const boton = event.target.closest('button[data-action]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.action;

    if (accion === 'editar-reserva') {
      const reserva = estado.reservas.find((item) => item.id === id);
      if (reserva) abrirModalReserva(reserva);
      return;
    }

    if (accion === 'cancelar-reserva') {
      if (!window.confirm('¿Cancelar esta reserva?')) return;
      try {
        await API.patch(`/reservas/${id}`, { estado: 'cancelada' });
        mostrarAlerta('Reserva cancelada.');
        await cargarReservas();
      } catch (error) {
        manejarError(error);
      }
      return;
    }

    if (accion === 'eliminar-reserva') {
      if (!window.confirm('¿Eliminar definitivamente esta reserva?')) return;
      try {
        await API.delete(`/reservas/${id}`);
        mostrarAlerta('Reserva eliminada.');
        await cargarReservas();
      } catch (error) {
        manejarError(error);
      }
    }
  };

  // ----------------------------------------------------------
  // CRUD Precios (solo admin)
  // ----------------------------------------------------------
  const guardarPrecio = async (event) => {
    event.preventDefault();
    const form = $('formPrecio');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = $('precioId').value;
    const payload = {
      tipo_vehiculo: $('precioTipo').value,
      modalidad: $('precioModalidad').value,
      precio: Number($('precioValor').value),
    };

    const boton = $('btnGuardarPrecio');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    try {
      if (id) {
        await API.put(`/precios/${id}`, payload);
        mostrarAlerta('Precio actualizado correctamente.');
      } else {
        await API.post('/precios', payload);
        mostrarAlerta('Precio creado correctamente.');
      }

      bootstrap.Modal.getOrCreateInstance($('modalPrecio')).hide();
      await cargarPrecios();
    } catch (error) {
      manejarError(error);
    } finally {
      boton.disabled = false;
      boton.textContent = 'Guardar precio';
    }
  };

  const manejarAccionPrecio = async (event) => {
    const boton = event.target.closest('button[data-action]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.action;

    if (accion === 'editar-precio') {
      const precio = estado.precios.find((item) => item.id === id);
      if (precio) abrirModalPrecio(precio);
      return;
    }

    if (accion === 'eliminar-precio') {
      if (!window.confirm('¿Eliminar esta tarifa?')) return;
      try {
        await API.delete(`/precios/${id}`);
        mostrarAlerta('Precio eliminado.');
        await cargarPrecios();
      } catch (error) {
        manejarError(error);
      }
    }
  };

  // ----------------------------------------------------------
  // Sesión e inicialización
  // ----------------------------------------------------------
  const cerrarSesion = () => {
    if (!window.confirm('¿Estás seguro de que deseas cerrar sesión?')) return;
    Session.cerrar();
    window.location.href = 'index.html';
  };

  const inicializar = async () => {
    $('saludoUsuario').textContent = `Hola, ${usuario.nombre}`;
    $('rolUsuario').textContent = `Rol: ${usuario.rol || 'cliente'}`;

    const enlaceAdmin = $('navAdminLink');
    if (enlaceAdmin && esAdmin) {
      enlaceAdmin.classList.remove('d-none');
    }

    $('btnCerrarSesion').addEventListener('click', cerrarSesion);
    $('btnNuevoVehiculo').addEventListener('click', () => abrirModalVehiculo());
    $('btnNuevaReserva').addEventListener('click', () => abrirModalReserva());
    $('btnNuevoPrecio').addEventListener('click', () => abrirModalPrecio());

    $('formVehiculo').addEventListener('submit', guardarVehiculo);
    $('formReserva').addEventListener('submit', guardarReserva);
    $('formPrecio').addEventListener('submit', guardarPrecio);

    $('tablaVehiculos').addEventListener('click', manejarAccionVehiculo);
    $('tablaReservas').addEventListener('click', manejarAccionReserva);
    $('tablaPrecios').addEventListener('click', manejarAccionPrecio);

    $('reservaVehiculo').addEventListener('change', sincronizarTipoVehiculo);
    $('reservaTipo').addEventListener('change', actualizarResumenPrecio);
    $('reservaModalidad').addEventListener('change', actualizarResumenPrecio);
    $('reservaInicio').addEventListener('input', actualizarResumenPrecio);
    $('reservaFin').addEventListener('input', actualizarResumenPrecio);

    // Permite abrir una pestaña concreta desde enlaces como dashboard.html#tabReservas
    const hash = window.location.hash;
    if (hash) {
      const botonTab = document.querySelector(`[data-bs-target="${hash}"]`);
      if (botonTab && window.bootstrap) {
        bootstrap.Tab.getOrCreateInstance(botonTab).show();
      }
    }

    await cargarTodo();
    aplicarPlanPendiente();
  };

  document.addEventListener('DOMContentLoaded', inicializar);
})();
