# 1. Negocio

## 1.1 Qué vende Ilusia

**Detalles digitales**: páginas web animadas, cortas y emotivas, que una persona le regala a otra. Se abren desde el celular (casi siempre por un link de WhatsApp) y generan una reacción: sorpresa, risa, lágrimas.

Hay dos formas de comprar:

| Línea | Qué es | Cómo se hace |
|---|---|---|
| **Catálogo** | Plantillas listas que el comprador personaliza solo | Automático: elige, paga, personaliza y comparte |
| **VIP** | Página 100 % a medida, diseñada para una historia concreta | Manual: conversación, propuesta, adelanto y entrega |

## 1.2 Cliente ideal

- **Parejas de 16 a 35 años** que quieren sorprender (enamorados, novios, esposos).
- **Hijos e hijas** que quieren algo especial para mamá o papá.
- **Amigos** organizando un cumpleaños o una despedida.
- Viven pegados al celular, compran por **WhatsApp**, pagan con **Yape o Plin** y descubren cosas en **TikTok e Instagram**.

## 1.3 Niveles y precios (referenciales)

| Nivel | Qué incluye | Precio sugerido |
|---|---|---|
| **Básico** | Plantilla con nombres, mensaje y fecha. Link activo por 1 año. | S/ 9 – 15 |
| **Plus** | Todo lo del Básico + fotos, música, pregunta secreta, aviso de "tu regalo fue abierto" y link permanente. | S/ 20 – 35 |
| **VIP** | Página 100 % a medida: diseño, animaciones e historia propios. | Desde S/ 80 – 150 |

> Los precios se ajustan después de las primeras ventas. Se guardan en la base de datos para poder cambiarlos sin tocar código.

## 1.4 Catálogo inicial (ideas)

### Pareja
- 💐 **Flores amarillas**: un ramo que florece y revela un mensaje.
- 💘 **¿Quieres ser mi enamorada?**: el botón "No" se escapa del dedo o del cursor.
- 📅 **Mesversario**: contador de días, meses y horas juntos, con línea de tiempo de fotos.
- 💌 **Carta en sobre**: el sobre se abre, la carta sale y se escribe sola.
- 🔐 **Cofre secreto**: se abre respondiendo preguntas sobre la relación.
- 🙏 **Perdóname**: mensaje para reconciliarse.
- 🎬 **Invitación al cine o a una cita**: boleto animado con el botón "Acepto".

### Familia y amigos
- 🎂 **Cumpleaños**: torta con velas que se "soplan" con el micrófono.
- 🌷 **Día de la Madre** y 👔 **Día del Padre**.
- 🎓 **Promoción o graduación**.
- 🍼 **Baby shower** y revelación de sexo.
- 🤝 **Día del Amigo**.

## 1.5 Calendario de ventas (Perú)

Cada fecha fuerte necesita su producto listo y publicitado **al menos 3 semanas antes**.

| Fecha | Ocasión | Producto estrella |
|---|---|---|
| 14 de febrero | San Valentín | Carta en sobre, ¿quieres ser mi enamorada? |
| 2.º domingo de mayo | **Día de la Madre** (de las más fuertes del año) | Flores animadas, carta para mamá |
| 3.er domingo de junio | Día del Padre | Tarjeta para papá |
| Julio | Día del Amigo | Tarjeta de amistad |
| 21 de septiembre | **Flores amarillas** (tendencia en TikTok) | Flores amarillas |
| 23 de septiembre | Día de la Primavera | Flores |
| Diciembre | Navidad y Año Nuevo | Tarjeta navideña, deseos de año nuevo |
| Todo el año | Cumpleaños, aniversarios, mesversarios | Cumpleaños, mesversario |

> El **mesversario** es venta recurrente: muchas parejas peruanas celebran cada mes.

## 1.6 Servicio VIP

1. El cliente escribe por WhatsApp y cuenta su historia (fotos, fechas, canciones, recuerdos).
2. Ilusia envía una **propuesta**: idea, referencias, precio y fecha de entrega.
3. El cliente paga un **adelanto del 50 %**.
4. Se diseña y programa la página. Incluye **1 ronda de cambios**.
5. El cliente paga el **50 % restante** y recibe el link.

Los proyectos VIP viven en el mismo repositorio (ver [arquitectura.md](arquitectura.md#28-proyectos-vip)). Los mejores se pueden convertir después en **plantillas del catálogo**.

## 1.7 Marca y presencia

- **Nombre:** Ilusia (se queda).
- **Logo y colores:** ver [../ILUSIA-MARCA.md](../ILUSIA-MARCA.md).
- **Dominio:** durante el desarrollo, el gratuito de Cloudflare (`ilusia.<cuenta>.workers.dev`). Para el lanzamiento, comprar `ilusia.pe` o `ilusia.com`.
- **Redes:** asegurar `@ilusia` (o lo más parecido) en **TikTok, Instagram y Facebook**. TikTok es el canal principal: cada plantilla es un video de 10 segundos de alguien abriendo su regalo.
- **WhatsApp Business**, con catálogo y respuestas rápidas.

## 1.8 Temas legales y cuidados

| Tema | Regla |
|---|---|
| **Marcas y personajes** | **No** usar logos, personajes, pósters ni nombres de marcas (Marvel, Disney, etc.) en las plantillas. Ej.: no "Invitación Avengers", sí "Invitación al cine – estilo superhéroes" con arte propio. El comprador puede escribir el nombre de la película como texto libre. |
| **Música** | Solo música **libre de derechos** de una biblioteca propia, o un enlace de YouTube/Spotify que pone el comprador. No subir canciones comerciales a nuestro almacenamiento. |
| **Fotos de clientes** | Solo se usan para su regalo. No se publican en redes sin permiso escrito. |
| **Datos personales** | Pedimos lo mínimo (nombre y WhatsApp). Tener una **Política de privacidad** visible (Ley 29733 de Protección de Datos Personales). |
| **Formalización** | Cuando las ventas crezcan: sacar RUC, emitir comprobantes y tener **Libro de Reclamaciones virtual**. Revisarlo con un contador. |
| **Reembolsos** | Política simple y visible: se puede devolver el dinero si el regalo aún no fue publicado. |
