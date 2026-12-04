/**
 * ParkPro - Panel de administración.
 * CRUD de usuarios, vehículos, reservas y precios usando la API REST.
 */
(function () {
  const Session = window.ParkProSession;
  const API = window.ParkProAPI;
  const usuarioActual = Session ? Session.obtener() : null;

  if (!usuarioActual || !usuarioActual.id) {
    window.location.href = 'login.html';
    return;
  }

  if ((usuarioActual.rol || 'cliente') !== 'admin') {
    window.location.href = 'dashboard.html';
    return;
  }

  const state = {
    usuarios: [],
    vehiculos: [],
    reservas: [],
    precios: [],
  };

  const filtros = {
    usuarios: '',
    vehiculos: '',
    reservas: '',
    estadoReserva: '',
  };

  const $ = (id) => document.getElementById(id);

  const TIPO_LABEL = { auto: 'Auto', moto: 'Motocicleta', camion: 'Camión' };
  const MODALIDAD_LABEL = { diario: 'Diario', mensual: 'Mensual', anual: 'Anual' };
  const ESTADO_BADGE = {
    activa: 'text-bg-success',
    cancelada: 'text-bg-danger',
    finalizada: 'text-bg-secondary',
  };
  const ROL_BADGE = {
    admin: 'text-bg-warning',
    cliente: 'text-bg-info',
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

  const fechaISO = (fecha) => fecha.toISOString().slice(0, 10);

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

  const usuarioPorId = (id) => state.usuarios.find((item) => item.id === Number(id));
  const vehiculoPorId = (id) => state.vehiculos.find((item) => item.id === Number(id));

  // ----------------------------------------------------------
  // Carga y render
  // ----------------------------------------------------------
  const cargarTodo = async () => {
    const resultados = await Promise.allSettled([
      API.get('/usuarios'),
      API.get('/vehiculos'),
      API.get('/reservas'),
      API.get('/precios'),
    ]);

    const claves = ['usuarios', 'vehiculos', 'reservas', 'precios'];
    const contenedores = ['usuarios', 'vehiculos', 'reservas', 'precios'];

    resultados.forEach((resultado, indice) => {
      if (resultado.status === 'fulfilled') {
        state[claves[indice]] = resultado.value[contenedores[indice]] || [];
      } else {
        manejarError(resultado.reason);
      }
    });

    renderTodo();
  };

  const renderTodo = () => {
    renderResumen();
    renderUsuarios();
    renderVehiculos();
    renderReservas();
    renderPrecios();
    poblarSelectsUsuarios();
  };

  const renderResumen = () => {
    $('resumenUsuarios').textContent = state.usuarios.length;
    $('resumenVehiculos').textContent = state.vehiculos.length;
    $('resumenReservas').textContent = state.reservas.filter(
      (reserva) => reserva.estado === 'activa',
    ).length;
    const ingresos = state.reservas
      .filter((reserva) => reserva.estado !== 'cancelada')
      .reduce((total, reserva) => total + Number(reserva.precio || 0), 0);
    $('resumenIngresos').textContent = formatoMoneda(ingresos);
  };

  const renderUsuarios = () => {
    const termino = filtros.usuarios;
    const lista = state.usuarios.filter((usuario) => {
      const texto = `${usuario.nombre} ${usuario.email} ${usuario.telefono || ''} ${usuario.rol}`.toLowerCase();
      return texto.includes(termino);
    });

    $('sinAdminUsuarios').classList.toggle('d-none', lista.length > 0);

    $('tablaAdminUsuarios').innerHTML = lista
      .map(
        (usuario) => `
        <tr>
          <td>${usuario.id}</td>
          <td>${escapeHtml(usuario.nombre)}</td>
          <td>${escapeHtml(usuario.email)}</td>
          <td>${escapeHtml(usuario.telefono || '—')}</td>
          <td><span class="badge ${ROL_BADGE[usuario.rol] || 'text-bg-secondary'}">${escapeHtml(usuario.rol)}</span></td>
          <td>${formatoFecha(usuario.fecha_registro)}</td>
          <td class="text-end text-nowrap">
            <button type="button" class="btn btn-sm btn-outline-light me-1"
                    data-action="editar-usuario" data-id="${usuario.id}"
                    title="Editar usuario" aria-label="Editar usuario ${escapeHtml(usuario.nombre)}">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger"
                    data-action="eliminar-usuario" data-id="${usuario.id}"
                    title="Eliminar usuario" aria-label="Eliminar usuario ${escapeHtml(usuario.nombre)}">
              <i class="bi bi-trash"></i>
            </button>
          </td>
        </tr>`,
      )
      .join('');
  };

  const renderVehiculos = () => {
    const termino = filtros.vehiculos;
    const lista = state.vehiculos.filter((vehiculo) => {
      const propietario = usuarioPorId(vehiculo.usuario_id);
      const texto = `${vehiculo.placa} ${vehiculo.marca} ${vehiculo.modelo} ${vehiculo.tipo} ${
        propietario ? `${propietario.nombre} ${propietario.email}` : ''
      }`.toLowerCase();
      return texto.includes(termino);
    });

    $('sinAdminVehiculos').classList.toggle('d-none', lista.length > 0);

    $('tablaAdminVehiculos').innerHTML = lista
      .map((vehiculo) => {
        const propietario = usuarioPorId(vehiculo.usuario_id);
        return `
        <tr>
          <td>${vehiculo.id}</td>
          <td><code>${escapeHtml(vehiculo.placa)}</code></td>
          <td><span class="badge text-bg-info">${TIPO_LABEL[vehiculo.tipo] || escapeHtml(vehiculo.tipo)}</span></td>
          <td>${escapeHtml(vehiculo.marca)} ${escapeHtml(vehiculo.modelo)}</td>
          <td>${propietario ? `${escapeHtml(propietario.nombre)}<br><small class="text-secondary">${escapeHtml(propietario.email)}</small>` : `#${vehiculo.usuario_id}`}</td>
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
        </tr>`;
      })
      .join('');
  };

  const renderReservas = () => {
    const termino = filtros.reservas;
    const lista = state.reservas.filter((reserva) => {
      const propietario = usuarioPorId(reserva.usuario_id);
      const texto = `${reserva.codigo} ${reserva.placa} ${reserva.marca} ${reserva.modelo} ${
        reserva.modalidad
      } ${reserva.estado} ${propietario ? `${propietario.nombre} ${propietario.email}` : ''}`.toLowerCase();

      const coincideTexto = texto.includes(termino);
      const coincideEstado = !filtros.estadoReserva || reserva.estado === filtros.estadoReserva;
      return coincideTexto && coincideEstado;
    });

    $('sinAdminReservas').classList.toggle('d-none', lista.length > 0);

    $('tablaAdminReservas').innerHTML = lista
      .map((reserva) => {
        const propietario = usuarioPorId(reserva.usuario_id);
        return `
        <tr>
          <td><code>${escapeHtml(reserva.codigo)}</code></td>
          <td>${propietario ? `${escapeHtml(propietario.nombre)}<br><small class="text-secondary">${escapeHtml(propietario.email)}</small>` : `#${reserva.usuario_id}`}</td>
          <td><code>${escapeHtml(reserva.placa)}</code><br><small class="text-secondary">${escapeHtml(reserva.marca)} ${escapeHtml(reserva.modelo)}</small></td>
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
        </tr>`;
      })
      .join('');
  };

  const renderPrecios = () => {
    $('sinAdminPrecios').classList.toggle('d-none', state.precios.length > 0);

    $('tablaAdminPrecios').innerHTML = state.precios
      .map(
        (precio) => `
        <tr>
          <td>${precio.id}</td>
          <td>${TIPO_LABEL[precio.tipo_vehiculo] || escapeHtml(precio.tipo_vehiculo)}</td>
          <td>${MODALIDAD_LABEL[precio.modalidad] || escapeHtml(precio.modalidad)}</td>
          <td>${formatoMoneda(precio.precio)}</td>
          <td class="text-end text-nowrap">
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
          </td>
        </tr>`,
      )
      .join('');
  };

  const poblarSelectsUsuarios = () => {
    const selects = [$('adminVehiculoUsuario'), $('adminReservaUsuario')];

    selects.forEach((select) => {
      if (!select) return;
      const seleccionado = select.value;
      const etiquetaVacia = state.usuarios.length === 0
        ? '<option value="">No hay usuarios registrados</option>'
        : '<option value="">Selecciona un usuario</option>';

      select.innerHTML =
        etiquetaVacia +
        state.usuarios
          .map(
            (usuario) =>
              `<option value="${usuario.id}">${escapeHtml(usuario.nombre)} · ${escapeHtml(usuario.email)}</option>`,
          )
          .join('');

      if (seleccionado && state.usuarios.some((u) => String(u.id) === seleccionado)) {
        select.value = seleccionado;
      }
    });
  };

  const poblarVehiculosReserva = (usuarioId, seleccionado = null) => {
    const select = $('adminReservaVehiculo');
    if (!select) return;

    const vehiculos = state.vehiculos.filter(
      (vehiculo) => vehiculo.usuario_id === Number(usuarioId),
    );

    if (vehiculos.length === 0) {
      select.innerHTML = '<option value="">El usuario no tiene vehículos</option>';
      return;
    }

    select.innerHTML = vehiculos
      .map(
        (vehiculo) =>
          `<option value="${vehiculo.id}">${escapeHtml(vehiculo.placa)} · ${escapeHtml(vehiculo.marca)} ${escapeHtml(vehiculo.modelo)}</option>`,
      )
      .join('');

    if (seleccionado && vehiculos.some((v) => String(v.id) === String(seleccionado))) {
      select.value = seleccionado;
    }
  };

  // ----------------------------------------------------------
  // Modales
  // ----------------------------------------------------------
  const abrirModalUsuario = (usuario = null) => {
    const form = $('formAdminUsuario');
    form.reset();
    form.classList.remove('was-validated');
    $('adminUsuarioId').value = usuario ? usuario.id : '';
    $('tituloModalAdminUsuario').textContent = usuario ? 'Editar usuario' : 'Nuevo usuario';

    const password = $('adminUsuarioPassword');
    password.required = !usuario;
    password.value = '';
    $('ayudaPasswordUsuario').textContent = usuario
      ? 'Déjala vacía para conservar la contraseña actual.'
      : 'Mínimo 6 caracteres.';

    if (usuario) {
      $('adminUsuarioNombre').value = usuario.nombre;
      $('adminUsuarioEmail').value = usuario.email;
      $('adminUsuarioTelefono').value = usuario.telefono || '';
      $('adminUsuarioRol').value = usuario.rol;
    }

    bootstrap.Modal.getOrCreateInstance($('modalAdminUsuario')).show();
  };

  const abrirModalVehiculo = (vehiculo = null) => {
    if (state.usuarios.length === 0) {
      mostrarAlerta('Primero registra un usuario para asignarle un vehículo.', 'warning');
      return;
    }

    const form = $('formAdminVehiculo');
    form.reset();
    form.classList.remove('was-validated');
    $('adminVehiculoId').value = vehiculo ? vehiculo.id : '';
    $('tituloModalAdminVehiculo').textContent = vehiculo ? 'Editar vehículo' : 'Nuevo vehículo';
    poblarSelectsUsuarios();

    if (vehiculo) {
      $('adminVehiculoUsuario').value = vehiculo.usuario_id;
      $('adminVehiculoTipo').value = vehiculo.tipo;
      $('adminVehiculoMarca').value = vehiculo.marca;
      $('adminVehiculoModelo').value = vehiculo.modelo;
      $('adminVehiculoPlaca').value = vehiculo.placa;
      $('adminVehiculoColor').value = vehiculo.color || '';
    }

    bootstrap.Modal.getOrCreateInstance($('modalAdminVehiculo')).show();
  };

  const abrirModalReserva = (reserva = null) => {
    if (state.usuarios.length === 0) {
      mostrarAlerta('Primero registra un usuario para crear una reserva.', 'warning');
      return;
    }

    const form = $('formAdminReserva');
    form.reset();
    form.classList.remove('was-validated');
    $('adminReservaId').value = reserva ? reserva.id : '';
    $('tituloModalAdminReserva').textContent = reserva ? 'Editar reserva' : 'Nueva reserva';
    poblarSelectsUsuarios();

    const selectUsuario = $('adminReservaUsuario');

    if (reserva) {
      selectUsuario.value = reserva.usuario_id;
      selectUsuario.disabled = true;
      poblarVehiculosReserva(reserva.usuario_id, reserva.vehiculo_id);
      $('adminReservaTipo').value = reserva.tipo_espacio;
      $('adminReservaModalidad').value = reserva.modalidad;
      $('adminReservaInicio').value = String(reserva.fecha_inicio).slice(0, 10);
      $('adminReservaFin').value = String(reserva.fecha_fin).slice(0, 10);
      $('adminReservaNotas').value = reserva.notas || '';
    } else {
      selectUsuario.disabled = false;
      const primerUsuario = state.usuarios[0].id;
      selectUsuario.value = primerUsuario;
      poblarVehiculosReserva(primerUsuario);
      const hoy = new Date();
      const fin = new Date(hoy);
      fin.setDate(fin.getDate() + 30);
      $('adminReservaInicio').value = fechaISO(hoy);
      $('adminReservaFin').value = fechaISO(fin);
    }

    bootstrap.Modal.getOrCreateInstance($('modalAdminReserva')).show();
  };

  const abrirModalPrecio = (precio = null) => {
    const form = $('formAdminPrecio');
    form.reset();
    form.classList.remove('was-validated');
    $('adminPrecioId').value = precio ? precio.id : '';
    $('tituloModalAdminPrecio').textContent = precio ? 'Editar precio' : 'Nuevo precio';

    if (precio) {
      $('adminPrecioTipo').value = precio.tipo_vehiculo;
      $('adminPrecioModalidad').value = precio.modalidad;
      $('adminPrecioValor').value = precio.precio;
    }

    bootstrap.Modal.getOrCreateInstance($('modalAdminPrecio')).show();
  };

  // ----------------------------------------------------------
  // CRUD Usuarios
  // ----------------------------------------------------------
  const guardarUsuario = async (event) => {
    event.preventDefault();
    const form = $('formAdminUsuario');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = $('adminUsuarioId').value;
    const password = $('adminUsuarioPassword').value;
    const payload = {
      nombre: $('adminUsuarioNombre').value.trim(),
      email: $('adminUsuarioEmail').value.trim(),
      telefono: $('adminUsuarioTelefono').value.trim(),
      rol: $('adminUsuarioRol').value,
    };

    if (password) {
      payload.password = password;
    }

    const boton = $('btnGuardarAdminUsuario');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    try {
      const respuesta = id
        ? await API.put(`/usuarios/${id}`, payload)
        : await API.post('/usuarios', payload);

      if (id && Number(id) === Number(usuarioActual.id)) {
        Session.guardar({ ...usuarioActual, ...respuesta.usuario });
        if (respuesta.usuario.rol !== 'admin') {
          window.location.href = 'dashboard.html';
          return;
        }
      }

      bootstrap.Modal.getOrCreateInstance($('modalAdminUsuario')).hide();
      mostrarAlerta(id ? 'Usuario actualizado correctamente.' : 'Usuario creado correctamente.');
      await cargarTodo();
    } catch (error) {
      manejarError(error);
    } finally {
      boton.disabled = false;
      boton.textContent = 'Guardar usuario';
    }
  };

  const manejarAccionUsuario = async (event) => {
    const boton = event.target.closest('button[data-action]');
    if (!boton) return;

    const id = Number(boton.dataset.id);
    const accion = boton.dataset.action;

    if (accion === 'editar-usuario') {
      const usuario = state.usuarios.find((item) => item.id === id);
      if (usuario) abrirModalUsuario(usuario);
      return;
    }

    if (accion === 'eliminar-usuario') {
      if (id === Number(usuarioActual.id)) {
        mostrarAlerta('No puedes eliminar tu propia cuenta de administrador.', 'warning');
        return;
      }

      const usuario = state.usuarios.find((item) => item.id === id);
      const confirmado = window.confirm(
        `¿Eliminar al usuario ${usuario ? usuario.nombre : id}? También se eliminarán sus vehículos y reservas.`,
      );
      if (!confirmado) return;

      try {
        await API.delete(`/usuarios/${id}`);
        mostrarAlerta('Usuario eliminado correctamente.');
        await cargarTodo();
      } catch (error) {
        manejarError(error);
      }
    }
  };

  // ----------------------------------------------------------
  // CRUD Vehículos
  // ----------------------------------------------------------
  const guardarVehiculo = async (event) => {
    event.preventDefault();
    const form = $('formAdminVehiculo');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = $('adminVehiculoId').value;
    const payload = {
      usuario_id: Number($('adminVehiculoUsuario').value),
      tipo: $('adminVehiculoTipo').value,
      marca: $('adminVehiculoMarca').value.trim(),
      modelo: $('adminVehiculoModelo').value.trim(),
      placa: $('adminVehiculoPlaca').value.trim().toUpperCase(),
      color: $('adminVehiculoColor').value.trim(),
    };

    const boton = $('btnGuardarAdminVehiculo');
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

      bootstrap.Modal.getOrCreateInstance($('modalAdminVehiculo')).hide();
      await cargarTodo();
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
      const vehiculo = state.vehiculos.find((item) => item.id === id);
      if (vehiculo) abrirModalVehiculo(vehiculo);
      return;
    }

    if (accion === 'eliminar-vehiculo') {
      const vehiculo = state.vehiculos.find((item) => item.id === id);
      const confirmado = window.confirm(
        `¿Eliminar el vehículo ${vehiculo ? vehiculo.placa : id}? También se eliminarán sus reservas.`,
      );
      if (!confirmado) return;

      try {
        await API.delete(`/vehiculos/${id}`);
        mostrarAlerta('Vehículo eliminado correctamente.');
        await cargarTodo();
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
    const form = $('formAdminReserva');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    if (!$('adminReservaVehiculo').value) {
      mostrarAlerta('El usuario seleccionado no tiene vehículos disponibles.', 'warning');
      return;
    }

    const id = $('adminReservaId').value;
    const payload = {
      vehiculo_id: Number($('adminReservaVehiculo').value),
      tipo_espacio: $('adminReservaTipo').value,
      modalidad: $('adminReservaModalidad').value,
      fecha_inicio: $('adminReservaInicio').value,
      fecha_fin: $('adminReservaFin').value,
      notas: $('adminReservaNotas').value.trim(),
    };

    if (!id) {
      payload.usuario_id = Number($('adminReservaUsuario').value);
    }

    const boton = $('btnGuardarAdminReserva');
    boton.disabled = true;
    boton.textContent = 'Guardando...';

    try {
      if (id) {
        await API.put(`/reservas/${id}`, payload);
        mostrarAlerta('Reserva actualizada correctamente.');
      } else {
        await API.post('/reservas', payload);
        mostrarAlerta('Reserva creada correctamente.');
      }

      bootstrap.Modal.getOrCreateInstance($('modalAdminReserva')).hide();
      await cargarTodo();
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
      const reserva = state.reservas.find((item) => item.id === id);
      if (reserva) abrirModalReserva(reserva);
      return;
    }

    if (accion === 'cancelar-reserva') {
      if (!window.confirm('¿Cancelar esta reserva?')) return;
      try {
        await API.patch(`/reservas/${id}`, { estado: 'cancelada' });
        mostrarAlerta('Reserva cancelada.');
        await cargarTodo();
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
        await cargarTodo();
      } catch (error) {
        manejarError(error);
      }
    }
  };

  // ----------------------------------------------------------
  // CRUD Precios
  // ----------------------------------------------------------
  const guardarPrecio = async (event) => {
    event.preventDefault();
    const form = $('formAdminPrecio');

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }

    const id = $('adminPrecioId').value;
    const payload = {
      tipo_vehiculo: $('adminPrecioTipo').value,
      modalidad: $('adminPrecioModalidad').value,
      precio: Number($('adminPrecioValor').value),
    };

    const boton = $('btnGuardarAdminPrecio');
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

      bootstrap.Modal.getOrCreateInstance($('modalAdminPrecio')).hide();
      await cargarTodo();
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
      const precio = state.precios.find((item) => item.id === id);
      if (precio) abrirModalPrecio(precio);
      return;
    }

    if (accion === 'eliminar-precio') {
      if (!window.confirm('¿Eliminar esta tarifa? No podrá usarse en nuevas reservas.')) return;
      try {
        await API.delete(`/precios/${id}`);
        mostrarAlerta('Precio eliminado.');
        await cargarTodo();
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

  const inicializar = () => {
    $('saludoUsuario').textContent = `Hola, ${usuarioActual.nombre}`;

    $('btnCerrarSesion').addEventListener('click', cerrarSesion);
    $('btnNuevoUsuario').addEventListener('click', () => abrirModalUsuario());
    $('btnNuevoVehiculo').addEventListener('click', () => abrirModalVehiculo());
    $('btnNuevaReserva').addEventListener('click', () => abrirModalReserva());
    $('btnNuevoPrecio').addEventListener('click', () => abrirModalPrecio());

    $('formAdminUsuario').addEventListener('submit', guardarUsuario);
    $('formAdminVehiculo').addEventListener('submit', guardarVehiculo);
    $('formAdminReserva').addEventListener('submit', guardarReserva);
    $('formAdminPrecio').addEventListener('submit', guardarPrecio);

    $('tablaAdminUsuarios').addEventListener('click', manejarAccionUsuario);
    $('tablaAdminVehiculos').addEventListener('click', manejarAccionVehiculo);
    $('tablaAdminReservas').addEventListener('click', manejarAccionReserva);
    $('tablaAdminPrecios').addEventListener('click', manejarAccionPrecio);

    $('adminReservaUsuario').addEventListener('change', (event) => {
      poblarVehiculosReserva(event.target.value);
    });

    $('buscarUsuarios').addEventListener('input', (event) => {
      filtros.usuarios = event.target.value.trim().toLowerCase();
      renderUsuarios();
    });

    $('buscarVehiculos').addEventListener('input', (event) => {
      filtros.vehiculos = event.target.value.trim().toLowerCase();
      renderVehiculos();
    });

    $('buscarReservas').addEventListener('input', (event) => {
      filtros.reservas = event.target.value.trim().toLowerCase();
      renderReservas();
    });

    $('filtroEstadoReserva').addEventListener('change', (event) => {
      filtros.estadoReserva = event.target.value;
      renderReservas();
    });

    const hash = window.location.hash;
    if (hash) {
      const botonTab = document.querySelector(`[data-bs-target="${hash}"]`);
      if (botonTab && window.bootstrap) {
        bootstrap.Tab.getOrCreateInstance(botonTab).show();
      }
    }

    cargarTodo();
  };

  document.addEventListener('DOMContentLoaded', inicializar);
})();
