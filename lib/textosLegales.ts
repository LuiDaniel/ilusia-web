/**
 * Textos iniciales de las páginas legales (/legal/privacidad, /legal/terminos, /legal/reembolsos).
 * Se editan desde el panel (Contenido). Describen SOLO lo que la tienda hace de verdad: si algo
 * cambia en el código (qué datos se guardan, cuánto duran, cómo se reembolsa), actualizar aquí.
 * Formato: ver lib/textoLegal.ts («## » subtítulo, «- » lista, línea vacía = párrafo nuevo).
 */

export type PaginaLegal = { titulo: string; actualizado: string; texto: string };

const ACTUALIZADO = "2 de diciembre de 2026";

export const PRIVACIDAD: PaginaLegal = {
  titulo: "Política de privacidad",
  actualizado: ACTUALIZADO,
  texto: `Ilusia es una tienda peruana de detalles digitales personalizados. Aquí te contamos qué datos usamos, para qué y cómo puedes pedir que los corrijamos o borremos, según la Ley N.° 29733, Ley de Protección de Datos Personales, y su reglamento.

## Qué datos pedimos
- Al comprar: tu nombre y tu número de WhatsApp. Los usamos para confirmar tu pago, enviarte el link para personalizar tu detalle y ayudarte si algo sale mal.
- Al personalizar: los nombres, mensajes y fechas que escribes en tu detalle y, en el plan Plus, las fotos que subes y el enlace de la canción que eliges. Solo los usamos para mostrar tu regalo.
- La respuesta de la pregunta secreta (plan Plus) se guarda cifrada: ni nosotros podemos leerla.

No pedimos tu DNI, tu correo ni datos de tarjetas. Los pagos por Yape, Plin o transferencia los haces desde tu propia app; nosotros solo anotamos el número de operación para confirmarlo.

## Quién ve tu regalo
Tu regalo solo lo ve quien tiene su link: no lo publicamos ni lo mostramos en la tienda. Si le pones pregunta secreta, además hay que responderla para verlo.

## Estadísticas y cookies
- Contamos visitas de forma anónima para saber qué detalles gustan más: sin tu nombre, sin tu número y sin cookies de rastreo.
- Usamos solo cookies técnicas necesarias, como la que recuerda que ya respondiste la pregunta secreta de un regalo (dura 7 días).
- Al hacer un pedido en línea, una verificación de Cloudflare comprueba que no eres un robot.

## Dónde se guardan
La tienda y sus datos están alojados en Cloudflare, un proveedor de servicios en la nube cuyos servidores pueden estar fuera del Perú. Cuando nos escribes por WhatsApp, esa conversación también pasa por WhatsApp.

## Cuánto tiempo los guardamos
- Los datos de tu pedido, mientras los necesitemos para atenderte y llevar nuestras cuentas.
- Tu regalo, mientras esté vigente según tu plan.
- Las fotos que quitas de tu regalo se borran.
- Las estadísticas anónimas se borran a los 90 días.

## Tus derechos
Puedes pedirnos en cualquier momento ver, corregir o borrar tus datos, u oponerte a que los usemos. Escríbenos por WhatsApp desde el número con el que compraste y lo atenderemos dentro de los plazos de la ley. Si borras tus datos, tu regalo deja de verse.

Si crees que no atendimos bien tu pedido, puedes acudir a la Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos.`,
};

export const TERMINOS: PaginaLegal = {
  titulo: "Términos y condiciones",
  actualizado: ACTUALIZADO,
  texto: `Al comprar en Ilusia aceptas estas condiciones. Las escribimos simples para que se entiendan.

## Qué vendemos
Detalles digitales: páginas animadas que personalizas con nombres, mensajes y, según el plan, fotos y música, y que compartes con un link. No enviamos nada físico.

## Cómo se compra
- Eliges un detalle y un plan, haces tu pedido y pagas por Yape, Plin o transferencia el monto exacto que te indicamos.
- Revisamos el pago y, al confirmarlo, te enviamos por WhatsApp el link para personalizar tu detalle.
- Si el pago no llega dentro del plazo que figura en tu pedido, el pedido se cancela solo.
- Los precios están en soles y son los que ves en la tienda al hacer tu pedido.

## Tus links
- El link para personalizar es solo para ti: quien lo tenga puede cambiar tu regalo. Si lo pierdes, escríbenos y te generamos uno nuevo (el anterior deja de funcionar).
- El link del regalo es el que envías a la otra persona. Cualquiera que lo tenga puede verlo, salvo que le pongas pregunta secreta (plan Plus).

## Cuánto dura tu regalo
- Plan Básico: queda en línea por un tiempo limitado desde que lo publicas (hoy, 1 año).
- Plan Plus: no vence; queda en línea mientras Ilusia esté en funcionamiento.

## Lo que escribes y subes
Tú eres responsable de los textos, fotos y enlaces de tu regalo. No se permite contenido ofensivo, que dañe o acose a otra persona, ilegal, ni fotos o material de terceros sin su permiso. Si un regalo incumple estas reglas, podemos despublicarlo.

## Música
Las canciones de YouTube o Spotify se reproducen desde esos servicios: si el dueño las retira o el servicio no está disponible, no podremos reproducirlas.

## Nuestros diseños
Las animaciones y diseños son de Ilusia. Tu compra te permite usar tu detalle de forma personal, no copiarlo ni revenderlo.

## Si algo falla
Hacemos lo posible para que tu regalo funcione siempre, pero puede haber interrupciones breves por mantenimiento o fallas de nuestros proveedores. Si tu regalo no funciona, escríbenos y lo resolvemos. Las devoluciones se rigen por nuestra política de reembolsos.

## Cambios
Podemos actualizar estas condiciones. La fecha de la última actualización está al inicio de esta página.`,
};

export const REEMBOLSOS: PaginaLegal = {
  titulo: "Política de reembolsos",
  actualizado: ACTUALIZADO,
  texto: `Queremos que tu detalle salga perfecto. Si no es así, estas son las reglas.

## Cuándo te devolvemos tu dinero
- Si tu regalo todavía no fue publicado, puedes pedir la devolución completa.
- Si ya lo publicaste, el detalle ya fue entregado y no hay devolución. Pero si no funciona como en la demo y no lo podemos arreglar, te devolvemos el dinero.
- Si pagaste de más o dos veces, te devolvemos la diferencia.

## Cómo pedirlo
Escríbenos por WhatsApp con tu número de pedido (empieza con ILU-). Te devolvemos por el mismo medio con el que pagaste (Yape, Plin o transferencia) y te avisamos cuando esté hecho.

## Qué pasa con tu regalo
Al devolverte el dinero, el regalo y sus links dejan de funcionar.

## Servicio VIP
Los proyectos VIP tienen sus propias condiciones, que acordamos contigo antes de empezar.`,
};
