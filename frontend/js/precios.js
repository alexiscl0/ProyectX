/**
 * Actualiza los precios visibles en las páginas públicas usando
 * GET /api/precios (Fetch API). Si el backend no está disponible,
 * conserva los valores estáticos escritos en el HTML.
 */
document.addEventListener('DOMContentLoaded', async () => {
  const nodos = document.querySelectorAll('[data-precio-tipo][data-precio-modalidad]');
  if (nodos.length === 0 || !window.ParkProAPI) {
    return;
  }

  try {
    const { precios } = await window.ParkProAPI.get('/precios');
    const mapa = new Map(
      precios.map((item) => [`${item.tipo_vehiculo}-${item.modalidad}`, item.precio]),
    );

    nodos.forEach((nodo) => {
      const clave = `${nodo.dataset.precioTipo}-${nodo.dataset.precioModalidad}`;
      const precio = mapa.get(clave);
      if (precio !== undefined) {
        nodo.textContent = `S/ ${Number(precio).toFixed(2)}`;
      }
    });
  } catch (error) {
    console.warn('No se pudieron cargar los precios desde la API:', error.message);
  }
});
