"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import type Lenis from "lenis";
import { loadMotion, loadMotionIfStarted, motionEnabled } from "./gsap";
import { useRuleDraw } from "./rule-draw";

// Lenis es un sistema externo a React: se expone con un store mínimo.
let current: Lenis | null = null;
const listeners = new Set<() => void>();

function setCurrent(instance: Lenis | null) {
  current = instance;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

/** Instancia de Lenis activa, o `null` con movimiento reducido o en servidor. */
export function useLenis() {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}

/**
 * Scroll suave (Lenis) sincronizado con el ticker de GSAP para que
 * ScrollTrigger lea la misma posición. Solo se monta en el sitio público.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const lenis = useLenis();
  useRuleDraw(pathname);

  // `boot` (destello y espera del hero) es solo del documento inicial: la
  // primera navegación interna lo retira aunque no hayan pasado los 3 s.
  // Layout effect: se retira en el mismo commit que monta el hero, antes de
  // pintar, así el destello no llega a verse.
  // Si React tuvo que rehacer el documento (p. ej. Safari en iPhone alteró el
  // HTML antes de hidratar), <html> vuelve a su className de servidor y pierde
  // las clases del script de arranque: sin `js-motion` nada anima. Se reponen
  // en layout effect, antes de que corran los efectos de los hijos.
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("js");
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) root.classList.add("js-motion");
  }, []);

  const prevPath = useRef(pathname);
  useLayoutEffect(() => {
    if (prevPath.current !== pathname) document.documentElement.classList.remove("boot");
    prevPath.current = pathname;
  }, [pathname]);

  // Lenis y GSAP llegan después de la hidratación (import dinámico): el
  // scroll es nativo durante ese primer instante y luego se suaviza.
  useEffect(() => {
    // En táctil Lenis no suaviza (usa el scroll nativo): no se carga.
    if (!motionEnabled() || !window.matchMedia("(pointer: fine)").matches) return;
    let cancelled = false;
    let cleanup: (() => void) | undefined;

    Promise.all([import("lenis"), loadMotion()]).then(([{ default: LenisCtor }, { gsap, ScrollTrigger }]) => {
      if (cancelled) return;
      const instance = new LenisCtor({ lerp: 0.11, anchors: true });
      instance.on("scroll", ScrollTrigger.update);
      const tick = (time: number) => instance.raf(time * 1000);
      gsap.ticker.add(tick);
      gsap.ticker.lagSmoothing(0);
      setCurrent(instance);
      cleanup = () => {
        gsap.ticker.remove(tick);
        instance.destroy();
        setCurrent(null);
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  // En cada navegación: volver arriba (salvo anclas) y recalcular triggers.
  useEffect(() => {
    if (lenis && !window.location.hash) lenis.scrollTo(0, { immediate: true, force: true });
    if (!motionEnabled()) return;
    let id = 0;
    // Solo si GSAP ya se pidió en esta página; no fuerza su descarga.
    loadMotionIfStarted().then(({ ScrollTrigger }) => {
      id = requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, lenis]);

  return <>{children}</>;
}
