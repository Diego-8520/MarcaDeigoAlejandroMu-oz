"use client";

import { useEffect } from "react";
import { motionEnabled } from "./gsap";

/**
 * Animaciones que arrancan al entrar en vista: líneas divisorias
 * (`.rule-draw`, «Rule» del kit de video) y rótulos que se escriben
 * (`.type-on`, «MonoType»). El movimiento es CSS; aquí solo se marca
 * cada elemento con `data-drawn`.
 *
 * Se usa IntersectionObserver y no ScrollTrigger para no forzar la descarga
 * de GSAP en páginas que no lo necesitan. Las líneas ya visibles al montar
 * se marcan al instante (si el CSS de respaldo ya las mostró, no parpadean).
 */
export function useRuleDraw(key: string) {
  useEffect(() => {
    const lines = Array.from(document.querySelectorAll<HTMLElement>(".rule-draw:not([data-drawn]), .type-on:not([data-drawn])"));
    if (lines.length === 0) return;

    const draw = (el: Element) => el.setAttribute("data-drawn", "");
    if (!motionEnabled() || !("IntersectionObserver" in window)) {
      lines.forEach(draw);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          draw(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px" },
    );

    for (const el of lines) {
      el.setAttribute("data-rule-ready", "");
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, [key]);
}
