/**
 * ParkPro - Preguntas frecuentes.
 * Buscador en tiempo real y controles para abrir/cerrar el acordeón.
 */
document.addEventListener('DOMContentLoaded', () => {
  const buscador = document.getElementById('faqSearch');
  const lista = document.getElementById('faqList');
  const contador = document.getElementById('faqCount');
  const vacio = document.getElementById('faqEmpty');
  const btnAbrir = document.getElementById('faqExpand');
  const btnCerrar = document.getElementById('faqCollapse');

  if (!lista) return;

  const items = Array.from(lista.querySelectorAll('.faq-item'));

  const actualizarContador = (visibles) => {
    if (contador) contador.textContent = String(visibles);
  };

  const filtrar = () => {
    const termino = (buscador?.value || '').trim().toLowerCase();
    let visibles = 0;

    items.forEach((item) => {
      const coincide = !termino || item.textContent.toLowerCase().includes(termino);
      item.hidden = !coincide;
      if (coincide) visibles += 1;
    });

    if (vacio) vacio.hidden = visibles > 0;
    actualizarContador(visibles);
  };

  buscador?.addEventListener('input', filtrar);

  btnAbrir?.addEventListener('click', () => {
    items.forEach((item) => {
      if (!item.hidden) item.open = true;
    });
  });

  btnCerrar?.addEventListener('click', () => {
    items.forEach((item) => {
      item.open = false;
    });
  });

  actualizarContador(items.length);
});
