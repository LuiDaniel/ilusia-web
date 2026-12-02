import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { type NextRequest, NextResponse } from "next/server";
import { interpretarAdministradores } from "./administradores";
import { elegirCorreo, obtenerCorreosDeGithub, urlDeAutorizacion } from "./github";
import {
  crearEstadoOauth,
  DURACION_ESTADO_S,
  DURACION_SESION_MS,
  firmarSesion,
  LARGO_MINIMO_SECRETO,
  NOMBRE_COOKIE_ESTADO,
  NOMBRE_COOKIE_SESION,
  textosIguales,
} from "./sesion";

/** Los dos pasos de "Entrar con GitHub" y la salida. Las rutas de `app/admin/` solo los llaman. */

async function configuracion() {
  const { env } = await getCloudflareContext({ async: true });
  const idCliente = env.GITHUB_CLIENT_ID?.trim() ?? "";
  const secretoCliente = env.GITHUB_CLIENT_SECRET?.trim() ?? "";
  const secretoSesion = env.SESION_SECRETO?.trim() ?? "";
  const urlSitio = (env.URL_SITIO ?? "").replace(/\/+$/, "");
  const listo =
    idCliente !== "" &&
    secretoCliente !== "" &&
    secretoSesion.length >= LARGO_MINIMO_SECRETO &&
    urlSitio !== "";
  return { env, idCliente, secretoCliente, secretoSesion, urlSitio, listo };
}

const irA = (urlSitio: string, ruta: string) => NextResponse.redirect(`${urlSitio}${ruta}`, 303);

/** Paso 1: manda a la persona a GitHub con un `state` aleatorio guardado en una cookie. */
export async function iniciarLoginGithub(): Promise<NextResponse> {
  const c = await configuracion();
  if (!c.listo) return new NextResponse("No encontrado", { status: 404 });

  const estado = crearEstadoOauth();
  const respuesta = NextResponse.redirect(urlDeAutorizacion(c.idCliente, c.urlSitio, estado), 303);
  respuesta.cookies.set(NOMBRE_COOKIE_ESTADO, estado, {
    httpOnly: true,
    secure: c.urlSitio.startsWith("https://"),
    sameSite: "lax",
    path: "/admin",
    maxAge: DURACION_ESTADO_S,
  });
  return respuesta;
}

/** Paso 2: GitHub vuelve aquí con `code` y `state`. Si todo coincide, se crea la sesión. */
export async function terminarLoginGithub(pedido: NextRequest): Promise<NextResponse> {
  const c = await configuracion();
  if (!c.listo) return new NextResponse("No encontrado", { status: 404 });

  const volver = irA(c.urlSitio, "/admin");
  volver.cookies.delete({ name: NOMBRE_COOKIE_ESTADO, path: "/admin" });

  const codigo = pedido.nextUrl.searchParams.get("code");
  const estado = pedido.nextUrl.searchParams.get("state");
  const estadoGuardado = pedido.cookies.get(NOMBRE_COOKIE_ESTADO)?.value;
  if (!codigo || !estado || !estadoGuardado || !textosIguales(estado, estadoGuardado)) {
    return volver;
  }

  try {
    const correos = await obtenerCorreosDeGithub(codigo, {
      idCliente: c.idCliente,
      secretoCliente: c.secretoCliente,
      urlSitio: c.urlSitio,
    });
    const administradores = interpretarAdministradores(c.env.ADMIN_EMAILS, c.env.ADMIN_ROLES);
    const correo = elegirCorreo(correos, (x) => administradores.has(x));
    if (!correo) return volver;

    const token = await firmarSesion(
      { correo, expiraMs: Date.now() + DURACION_SESION_MS },
      c.secretoSesion,
    );
    volver.cookies.set(NOMBRE_COOKIE_SESION, token, {
      httpOnly: true,
      secure: c.urlSitio.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: Math.floor(DURACION_SESION_MS / 1000),
    });
  } catch {
    // Cualquier fallo con GitHub deja a la persona sin sesión; no se revela el motivo.
  }
  return volver;
}

/** Cierra la sesión del panel. */
export async function cerrarSesionGithub(): Promise<NextResponse> {
  const { urlSitio } = await configuracion();
  const respuesta = NextResponse.redirect(`${urlSitio || "http://localhost:3000"}/admin`, 303);
  respuesta.cookies.delete({ name: NOMBRE_COOKIE_SESION, path: "/" });
  return respuesta;
}
