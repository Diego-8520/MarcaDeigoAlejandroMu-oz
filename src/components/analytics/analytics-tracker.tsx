"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { pushEvent } from "@/lib/analytics/datalayer";
import { captureAttribution } from "@/lib/analytics/attribution";
import { classifyClick } from "@/lib/analytics/click-events";

/**
 * Medición del sitio público en un solo componente:
 *
 * 1. `page_view` en la carga inicial y en cada cambio de ruta del App Router.
 *    En GTM el Google Tag NO debe usar "All Pages" ni GA4 la medición de
 *    "cambios del historial": esta es la única fuente de vistas de página.
 * 2. Atribución de entrada (UTM, landing, referrer) para el formulario.
 * 3. Delegación de clics: un único listener clasifica los enlaces de WhatsApp,
 *    correo, servicios, proyectos y CV, sin tocar cada componente. Un enlace
 *    puede excluirse con `data-analytics="off"`; la zona del clic se toma del
 *    ancestro con `data-cta-location` o del landmark (header, footer, nav…).
 */
/** Texto del enlace con espacios entre nodos (textContent los pega: "WhatsApp+57…"). */
function visibleText(element: Element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const parts: string[] = [];
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent?.trim();
    if (text) parts.push(text);
  }
  return parts.join(" ");
}

export function AnalyticsTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const lastUrl = useRef<string | null>(null);
  const previousUrl = useRef<string | undefined>(undefined);

  useEffect(() => {
    const query = searchParams?.toString();
    const url = `${pathname}${query ? `?${query}` : ""}`;
    // Evita renders sin cambio de URL. La URL se marca como enviada dentro del
    // frame: si StrictMode cancela el primero, el segundo efecto lo reenvía.
    if (lastUrl.current === url) return;

    // Next actualiza <title> tras la navegación (a veces lo vacía un instante):
    // se espera un frame y, si sigue vacío, se reintenta hasta ~1 s.
    let frame = 0;
    let attempts = 0;
    const send = () => {
      if (!document.title && attempts++ < 20) {
        frame = window.setTimeout(send, 50);
        return;
      }
      const referrer = previousUrl.current;
      if (referrer === undefined) captureAttribution();
      lastUrl.current = url;
      pushEvent({
        event: "page_view",
        page_location: window.location.href,
        page_path: url,
        page_title: document.title,
        page_referrer: referrer ?? (document.referrer || undefined),
      });
      previousUrl.current = window.location.href;
    };
    frame = window.setTimeout(send, 0);
    return () => window.clearTimeout(frame);
  }, [pathname, searchParams]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.closest('[data-analytics="off"]')) return;

      const zone = link.closest<HTMLElement>("[data-cta-location]")?.dataset.ctaLocation;
      const landmark = link.closest("header, footer, nav, dialog, [role='dialog']");
      const location =
        zone ??
        (landmark?.getAttribute("role") === "dialog" ? "dialog" : landmark?.tagName.toLowerCase()) ??
        "contenido";

      const tracked = classifyClick({
        href: link.getAttribute("href") ?? "",
        origin: window.location.origin,
        location,
        text: link.getAttribute("aria-label") || visibleText(link),
      });
      if (tracked) pushEvent({ ...tracked, link_url: link.href, page_path: window.location.pathname });
    }

    // Captura: se registra antes de que la navegación del cliente cambie la ruta.
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}
