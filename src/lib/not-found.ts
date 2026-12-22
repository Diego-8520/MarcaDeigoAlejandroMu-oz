/**
 * Enlace roto que trae al visitante desde la página 404 hasta el formulario
 * de contacto (`/contacto?motivo=otro&desde=/ruta`). Solo se aceptan rutas
 * internas cortas: el valor termina dentro del mensaje precargado.
 */
export const FROM_PATH_MAX = 200;

/** Devuelve la ruta si es interna y razonable; si no, `null`. */
export function sanitizeFromPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const path = raw.trim();
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  if (path.length > FROM_PATH_MAX) return null;
  if (/[\s<>"'`]/.test(path)) return null;
  return path;
}

/** URL del formulario de contacto con la ruta rota como origen. */
export function contactHrefFromPath(path: string | null | undefined): string {
  const from = sanitizeFromPath(path);
  const params = new URLSearchParams({ motivo: "otro" });
  if (from) params.set("desde", from);
  return `/contacto?${params.toString()}`;
}

/** Mensaje inicial del formulario cuando el visitante llega desde una 404. */
export function brokenLinkMessage(path: string): string {
  return `Hola Diego, llegué a una página que no existe (${path}). Buscaba…`;
}
