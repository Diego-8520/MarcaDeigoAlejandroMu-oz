import { isServiceSlug } from "@/lib/site";

/**
 * Traduce el clic en un enlace al evento de intención que espera GTM/GA4.
 * Función pura para poder probarla sin navegador.
 *
 * - WhatsApp (wa.me) y correo (mailto:) → `generate_lead` (contacto directo).
 * - /contacto?servicio=… → `select_content` (content_type "servicio").
 * - /proyectos/<slug>    → `select_content` (content_type "proyecto").
 * - /cv                  → `view_recruiter_profile` (nunca `generate_lead`).
 * - /contacto (sin servicio) → `cta_click`, para ver qué CTA lleva al formulario.
 */

export type ClickContext = {
  href: string;
  origin: string;
  /** Zona de la página donde está el enlace: hero, header, footer, menu… */
  location: string;
  text: string;
};

export type ClickEvent = { event: string } & Record<string, string | undefined>;

export function classifyClick({ href, origin, location, text }: ClickContext): ClickEvent | null {
  const linkText = text.replace(/\s+/g, " ").trim().slice(0, 100) || undefined;

  if (href.startsWith("mailto:")) {
    return { event: "generate_lead", lead_source: "email", cta_location: location, link_text: linkText };
  }

  let url: URL;
  try {
    url = new URL(href, origin);
  } catch {
    return null;
  }

  if (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com") {
    return { event: "generate_lead", lead_source: "whatsapp", cta_location: location, link_text: linkText };
  }

  if (url.origin !== origin) return null;
  const path = url.pathname.replace(/\/+$/, "") || "/";

  if (path === "/contacto") {
    const servicio = url.searchParams.get("servicio");
    if (isServiceSlug(servicio)) {
      return {
        event: "select_content",
        content_type: "servicio",
        item_id: servicio,
        cta_location: location,
        link_text: linkText,
      };
    }
    return {
      event: "cta_click",
      cta: url.searchParams.get("motivo") === "empleo" ? "contacto_empleo" : "contacto",
      cta_location: location,
      link_text: linkText,
    };
  }

  const project = path.match(/^\/proyectos\/([^/]+)$/);
  if (project) {
    return {
      event: "select_content",
      content_type: "proyecto",
      item_id: decodeURIComponent(project[1]),
      cta_location: location,
      link_text: linkText,
    };
  }

  if (path === "/cv") {
    return {
      event: "view_recruiter_profile",
      target: "cv",
      audience_type: "recruiter",
      cta_location: location,
      link_text: linkText,
    };
  }

  return null;
}
