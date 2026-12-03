# 3. Flujo de compra y pagos

## 3.1 El viaje completo

```
 Ve el producto ──► Pide y paga ──► Ilusia confirma ──► Personaliza ──► Publica ──► Comparte ──► La persona lo abre
   /p/slug           Yape/Plin        el pago            /editar/…        link        WhatsApp      /para/…
```

Estados del pedido:

```
 pendiente_pago ──► pagado ──► publicado
        │
        └──────► cancelado  (no pagó o pidió devolución antes de publicar)
```

## 3.2 Pago manual con Yape/Plin (desde el lanzamiento, fase 3 del roadmap)

Cuesta S/ 0, no requiere trámites y sirve para validar que el negocio vende.

### Lo que hace el cliente
1. Entra a `/p/flores-amarillas`, mira la demo y elige **Básico** o **Plus**.
2. Toca **"Pedir mi detalle"** y llena un mini formulario: su nombre y su WhatsApp. El formulario está protegido con **Turnstile** (anti-spam invisible) y límite de envíos.
3. Se crea el pedido `ILU-0042` en estado `pendiente_pago` y la web le muestra:
   - El **monto** y los **números de Yape/Plin con su titular** (Ajustes → Datos de pago). El QR llega cuando haya R2 para guardar su imagen.
   - El botón **"Enviar comprobante por WhatsApp"**, que abre WhatsApp con un mensaje ya escrito:
     > Hola Ilusia 👋 Pagué el pedido **ILU-0042** (Flores amarillas – Plus, S/ 25). Adjunto mi comprobante.
4. Envía la captura del Yape.

### Lo que haces tú (en `/admin`)
1. Abres el pedido `ILU-0042` y verificas el pago en tu app de Yape.
2. Escribes el n.º de operación y tocas **"Confirmar pago"**. Queda registrado en la tabla `pagos`, y el sistema rechaza un n.º de operación que ya se usó.
3. El sistema cambia el estado a `pagado`, genera el **link de edición** y te muestra el botón **"Enviar link por WhatsApp"** con el mensaje listo:
   > ¡Gracias por tu compra! 🎈 Personaliza tu detalle aquí: ilusia…/editar/Xq8…
   > Guarda este link: con él puedes editar tu regalo cuando quieras.

Toma unos 30 segundos por pedido.

> **Pedidos sin pagar:** si un pedido sigue en `pendiente_pago` después de 48 horas, se marca como `cancelado` automáticamente o desde el panel.

## 3.3 Pago automático con pasarela (fase 6 del roadmap)

Cuando las ventas crezcan (por ejemplo, antes de un San Valentín o un Día de la Madre), se agrega una pasarela para que todo sea automático, incluso de madrugada.

| Pasarela | Notas |
|---|---|
| **Mercado Pago** (Checkout Pro) | Fácil de integrar, tarjetas y otros medios. Cobra comisión por venta, sin mensualidad. |
| **Culqi** | Peruana, acepta tarjetas y **Yape**. Cobra comisión por venta. |
| Izipay / Niubiz | Alternativas peruanas, más orientadas a empresas formales. |

> Revisar comisiones y requisitos actuales en la web de cada pasarela antes de elegir. Algunas piden RUC.

### Cómo funciona
1. El cliente toca "Pedir mi detalle" → se crea el pedido `pendiente_pago`.
2. Se le redirige al **checkout de la pasarela**.
3. La pasarela avisa a nuestro servidor (**webhook**) que el pago fue aprobado.
   - Se verifica la firma del aviso para que nadie pueda falsificarlo.
   - Si llega el mismo aviso dos veces, no se duplica nada.
4. El pedido pasa a `pagado`, se genera el link de edición y el cliente es **redirigido directo al editor**.
5. Yape/Plin manual se mantiene como opción alternativa.

## 3.4 El editor (`/editar/[token]`)

- **Arriba o a la izquierda:** el formulario con los campos que define la plantilla (nombres, mensaje, fecha…).
- **Abajo o a la derecha:** **vista previa en vivo**: cada letra que escribe se ve en la animación.
- **Guardado automático** mientras escribe (borrador).
- **Solo en el nivel Plus** (lo que permite cada nivel sale de `niveles.limites`):
  - Subir fotos (se achican y comprimen en el celular antes de subir; hasta `limites.fotos`).
  - Pegar un link de YouTube/Spotify (la biblioteca propia llega cuando haya canciones libres de derechos).
  - Poner una **pregunta secreta** con su respuesta.
- Botón **"Publicar"**, que muestra:
  - El link del regalo: `ilusia…/para/k7x2mq9f`.
  - El botón **"Compartir por WhatsApp"** y el botón **"Copiar link"**.
- **Después de publicar:**
  - Puede volver a editar cuando quiera con el mismo link; los cambios se ven al instante.
  - Ve un aviso cuando su regalo es abierto: **"💌 Tu regalo fue abierto 3 veces. La primera vez: hoy 9:14 p. m."**

### Si el comprador pierde su link de edición
Escribe por WhatsApp con su n.º de pedido. Desde el admin se genera un **link nuevo** y el anterior deja de funcionar.

## 3.5 El regalo (`/para/[codigo]`)

1. **Pantalla "Toca para abrir"** con un sobre o caja animada. Crea suspenso y además permite reproducir música: los celulares no dejan sonar audio hasta que la persona toca la pantalla.
2. Si tiene **pregunta secreta**: la pide antes de mostrar nada.
3. Se reproduce la **animación** personalizada.
4. Al final, un pie pequeño: **"Hecho con 🎈 ilusia · Crea el tuyo"**, con link al catálogo. Así cada regalo trae clientes nuevos. Los proyectos VIP no lo llevan si el cliente lo pide.

### Casos especiales

| Caso | Qué se muestra |
|---|---|
| El código no existe | "Este regalo no existe" + link al catálogo |
| Aún no está publicado | "Este regalo se está preparando 🎁" |
| Venció (nivel Básico) | "Este regalo ya no está disponible" + opción para que el comprador lo renueve |
| Demasiados intentos de clave | "Espera unos minutos e inténtalo otra vez" |

## 3.6 Panel de admin (`/admin`)

Resumen; el detalle completo está en [panel-admin.md](panel-admin.md).

| Sección | Qué permite |
|---|---|
| **Pedidos** | Ver los pedidos por estado, confirmar pagos, enviar links por WhatsApp, cancelar, regenerar el link de edición |
| **Productos** | Activar o pausar, cambiar precios, marcar como destacado, reordenar |
| **Regalos** | Ver cuántas veces se abrió cada uno, despublicar si hay un problema |
| **VIP** | Crear pedido VIP, asignar la carpeta de `vip/`, generar el link final |
| **Resumen** | Ventas del día, de la semana y del mes; productos más vendidos |
