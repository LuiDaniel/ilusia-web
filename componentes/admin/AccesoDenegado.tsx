import type { MotivoDenegado } from "../../servidor/auth/decision";

const MENSAJES: Record<MotivoDenegado, { titulo: string; texto: string }> = {
  access_no_configurado: {
    titulo: "El panel todavía no está habilitado aquí",
    texto:
      "Por seguridad, el panel solo se abre cuando Cloudflare Access está configurado. Mientras tanto se usa en tu computadora (npm run dev). Mira docs/guia-cloudflare.md para activarlo.",
  },
  sin_sesion: {
    titulo: "Necesitas iniciar sesión",
    texto: "No llegó tu sesión de Cloudflare Access. Vuelve a entrar desde el enlace del panel.",
  },
  no_autorizado: {
    titulo: "Tu correo no tiene acceso",
    texto:
      "Iniciaste sesión, pero este correo no está en la lista de administradores. Pídele al dueño que lo agregue.",
  },
  sin_administradores: {
    titulo: "No hay administradores configurados",
    texto:
      "Falta cargar ADMIN_EMAILS (y, si usas roles, ADMIN_ROLES). Mira docs/infraestructura.md.",
  },
};

/** Pantalla que ve quien no puede entrar. No revela nada sobre el panel ni sobre los datos. */
export function AccesoDenegado({ motivo }: { motivo: MotivoDenegado }) {
  const { titulo, texto } = MENSAJES[motivo];
  return (
    <main className="admin-denegado">
      <div className="admin-denegado__caja">
        <p className="etiqueta">Panel de administrador</p>
        <h1>{titulo}</h1>
        <p>{texto}</p>
      </div>
    </main>
  );
}
