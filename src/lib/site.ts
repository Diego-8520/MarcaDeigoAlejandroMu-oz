/** Constantes compartidas del sitio público: navegación y canales de contacto. */

export interface NavItem {
  href: string;
  label: string;
  index: string;
  blurb: string;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Inicio", index: "01", blurb: "Qué hago por tu negocio, proyectos y cómo trabajo." },
  { href: "/proyectos", label: "Proyectos", index: "02", blurb: "Casos de estudio con código y demos verificables." },
  { href: "/servicios", label: "Servicios", index: "03", blurb: "Qué construyo para negocios: alcance y entregables." },
  { href: "/experiencia", label: "Trayectoria", index: "04", blurb: "Experiencia laboral, formación y credenciales." },
  { href: "/sobre-mi", label: "Sobre mí", index: "05", blurb: "Historia, principios y stack comprobado." },
  { href: "/cv", label: "CV", index: "06", blurb: "Hoja de vida en PDF y resumen ejecutivo." },
  { href: "/arquitectura", label: "Arquitectura", index: "07", blurb: "Cómo está construido este sitio por dentro." },
  { href: "/contacto", label: "Contacto", index: "08", blurb: "Escríbeme: respuesta en menos de 24 horas." },
];

const WHATSAPP_NUMBER = "573215150904";

export const CONTACT = {
  email: "contacto@diegoalejandromunoz.com",
  phoneDisplay: "+57 321 515 0904",
  linkedin: "https://www.linkedin.com/in/dalejandromunoz",
  linkedinHandle: "in/dalejandromunoz",
  github: "https://github.com/Diego-8520",
  githubHandle: "Diego-8520",
  location: "Cali, Valle del Cauca, Colombia",
  timezone: "America/Bogota",
  whatsappUrl(text = "Hola Diego, vi tu perfil y me gustaría conversar.") {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  },
} as const;

export function isActivePath(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

/* ------------------------------------------------------------------ */
/* Servicios y su relación con los casos de estudio (enlazado interno) */
/* ------------------------------------------------------------------ */

export const SERVICE_NAMES = {
  "aplicaciones-web": "Sistemas a la medida para ordenar tu operación",
  "landing-pages-conversion": "Tu página web, hecha a tu medida",
  "automatizacion-integraciones": "WhatsApp y automatización de tareas",
} as const;

export type ServiceSlug = keyof typeof SERVICE_NAMES;

export function isServiceSlug(value: string | null | undefined): value is ServiceSlug {
  return !!value && value in SERVICE_NAMES;
}

/**
 * Casos de estudio que sirven de evidencia de cada servicio. Curado a mano a
 * partir de la descripción de cada proyecto (las categorías en la base de
 * datos no son uniformes). Los slugs no publicados se ignoran al renderizar.
 * Al publicar un proyecto nuevo, añádelo aquí si encaja en un servicio.
 */
export const SERVICE_PROJECTS: Record<ServiceSlug, string[]> = {
  "aplicaciones-web": ["safe-maps", "pura-pasion-v2"],
  "landing-pages-conversion": ["upsales", "nexflow-connect", "fundacion-eden-de-los-sabios", "pura-pasion-v1"],
  "automatizacion-integraciones": ["chatbotpromover", "nexflow-connect"],
};

export function servicesForProject(slug: string): ServiceSlug[] {
  return (Object.keys(SERVICE_PROJECTS) as ServiceSlug[]).filter((s) => SERVICE_PROJECTS[s].includes(slug));
}
