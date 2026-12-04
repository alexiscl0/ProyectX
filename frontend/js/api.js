/**
 * ParkPro - Capa de acceso a la API REST.
 * Centraliza la URL del backend, el manejo de JSON y los errores.
 *
 * Para cambiar el backend desplegado, define antes de cargar este script:
 *   <script>window.PARKPRO_API_URL = 'https://tu-backend.onrender.com/api';</script>
 */
(function () {
  const API_URL = window.PARKPRO_API_URL || 'http://localhost:5000/api';

  async function request(path, { method = 'GET', body, headers = {} } = {}) {
    const config = {
      method,
      headers: {
        Accept: 'application/json',
        ...headers,
      },
    };

    if (body !== undefined) {
      config.headers['Content-Type'] = 'application/json';
      config.body = JSON.stringify(body);
    }

    let response;
    try {
      response = await fetch(`${API_URL}${path}`, config);
    } catch (networkError) {
      const error = new Error(
        'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.',
      );
      error.cause = networkError;
      throw error;
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(data.error || `Error HTTP ${response.status}`);
      error.status = response.status;
      error.details = data.details;
      throw error;
    }

    return data;
  }

  const ParkProAPI = {
    API_URL,
    get: (path) => request(path),
    post: (path, body) => request(path, { method: 'POST', body }),
    put: (path, body) => request(path, { method: 'PUT', body }),
    patch: (path, body) => request(path, { method: 'PATCH', body }),
    delete: (path) => request(path, { method: 'DELETE' }),
  };

  // Utilidades de sesión compartidas por login, registro y dashboard.
  const Session = {
    guardar(usuario) {
      localStorage.setItem('usuario', JSON.stringify(usuario));
      localStorage.setItem('usuario_id', String(usuario.id));
      localStorage.setItem('usuario_nombre', usuario.nombre);
      localStorage.setItem('usuario_rol', usuario.rol || 'cliente');
    },
    obtener() {
      try {
        const raw = localStorage.getItem('usuario');
        return raw ? JSON.parse(raw) : null;
      } catch (error) {
        return null;
      }
    },
    id() {
      return localStorage.getItem('usuario_id');
    },
    nombre() {
      return localStorage.getItem('usuario_nombre');
    },
    rol() {
      return localStorage.getItem('usuario_rol') || 'cliente';
    },
    cerrar() {
      ['usuario', 'usuario_id', 'usuario_nombre', 'usuario_rol'].forEach((key) =>
        localStorage.removeItem(key),
      );
    },
  };

  window.ParkProAPI = ParkProAPI;
  window.ParkProSession = Session;
})();
