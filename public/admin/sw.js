// Muestra los avisos del panel aunque la página esté cerrada (src/avisos.ts). No guarda nada ni toca la tienda.
addEventListener("push", (e) => {
  let aviso = {};
  try { aviso = e.data.json(); } catch { /* sin texto, se muestra uno general */ }
  const { titulo = "Tienes novedades en tu tienda", texto = "Abre tu panel para verlas.", ruta = "/admin/pedidos" } = aviso;
  e.waitUntil(registration.showNotification(titulo, { body: texto, icon: "/img/icono-180.png", data: ruta }));
});

addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(clients.openWindow(e.notification.data));
});
