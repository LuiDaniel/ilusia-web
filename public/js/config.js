// Datos de tu negocio. Lo que quede vacío simplemente no se muestra.
export const NEGOCIO = {
  moneda: "S/",        // por ejemplo "Bs" o "S/"
  whatsapp: "51900780103",      // con código de país y solo números

  // Quién vende: sale en el Libro de Reclamaciones, las condiciones y la privacidad.
  ruc: "",            // tu RUC, 11 cifras
  direccion: "",      // tu dirección para reclamos: la verá todo el mundo
  correo: "",         // el correo donde atiendes a tus clientes

  vipDesde: "50",     // servicio VIP: desde cuánto, por ejemplo "150". Vacío: "Precio según tu idea"

  // Pago: lo ve cada cliente después de hacer su pedido.
  yape: "974624763",           // tu número de Yape, 9 cifras
  plin: "",           // tu número de Plin, 9 cifras. Si es el mismo, repítelo
  titular: "Luis Daniel Quecara Machaca",        // el nombre que le sale al cliente al pagarte
  qr: "/img/qr.png",             // opcional: guarda la imagen en public/img y escribe "/img/qr.png"
  datosDePago: "",    // opcional: otra forma de pago, por ejemplo una cuenta de banco
};
