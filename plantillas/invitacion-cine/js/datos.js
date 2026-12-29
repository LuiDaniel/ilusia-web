/* Datos que escribe el cliente en Diluzes. Llegan en el elemento #datos del index.html. */
(() => {
  const d = document.getElementById('datos').dataset;
  // Si abres la página sin pasar por Diluzes, las marcas {{...}} siguen sin llenar: se toman como vacías.
  const dato = (nombre) => { const v = (d[nombre] || '').trim(); return v.includes('{{') ? '' : v; };
  const C = window.CONFIG;
  C.nombre = dato('nombre');
  C.deParte = dato('deParte');
  C.fecha = dato('fecha') ? `${dato('fecha')}T${dato('hora') || '20:00'}:00` : '';
  C.cine = dato('cine') || 'Por confirmar';
  C.sala = dato('sala');
  C.asiento = dato('asiento');
  C.whatsapp = dato('whatsapp').replace(/\D/g, '');
  C.titulo = dato('titulo');
})();
