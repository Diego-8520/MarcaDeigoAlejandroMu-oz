import { notFound } from "next/navigation";

/*
 * Comodín del sitio público: cualquier ruta que no exista cae aquí y responde
 * 404 con `(public)/not-found.tsx`, dentro del layout público (encabezado y
 * pie). Las rutas concretas (páginas, /dashboard, /api, /login) tienen
 * prioridad sobre este segmento.
 */
export default function Desconocida() {
  notFound();
}
