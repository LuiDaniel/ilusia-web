import type { MotivoDenegado } from "../../servidor/auth/decision";

const MENSAJES: Record<MotivoDenegado, { titulo: string; texto: string }> = {
  login_no_configurado: {
    titulo: "El panel todavía no está habilitado aquí",
    texto:
      "Por seguridad, el panel solo se abre cuando el inicio de sesión (Entrar con GitHub) está configurado. Mientras tanto se usa en tu computadora (npm run dev). Mira docs/guia-cloudflare.md para activarlo.",
  },
  sin_sesion_github: {
    titulo: "Necesitas iniciar sesión",
    texto: "Entra con tu cuenta de GitHub. Solo pueden pasar los correos autorizados.",
  },
  sin_sesion: {
    titulo: "Necesitas iniciar sesión",
    texto: "No llegó tu sesión de Cloudflare Access. Vuelve a entrar desde el enlace del panel.",
  },
  no_autorizado: {
    titulo: "Tu correo no tiene acceso",
    texto:
      "Iniciaste sesión, pero este correo no está en la lista de administradores. Pídele al dueño que lo agregue, o cierra la sesión y entra con otra cuenta.",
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
        {motivo === "sin_sesion_github" && (
          <a className="btn" href="/admin/entrar">
            Entrar con GitHub
          </a>
        )}
        {motivo === "no_autorizado" && (
          <form method="post" action="/admin/salir">
            <button className="btn" type="submit">
              Cerrar sesión
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
