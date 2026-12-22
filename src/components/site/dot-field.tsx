"use client";

import { useEffect, useRef } from "react";
import { motionEnabled } from "@/components/motion/gsap";
import { BIRTH_CHAR_COUNT, BIRTH_CHAR_STEP_MS } from "@/components/site/hero-name";

const SPACING = 30;
const RADIUS = 160;
const PUSH = 26;
/* Onda de nacimiento (DotRipple del kit): nace desde el cursor del nombre. */
const RIPPLE_MS = 1500;
const RIPPLE_BAND = 110;
/* El cursor aterriza tras el último carácter (ver `.brand-cursor--land`). */
const RIPPLE_DELAY_MS = BIRTH_CHAR_COUNT * BIRTH_CHAR_STEP_MS + 600;

// Sale con fuerza al tocar el cursor y frena al llegar a los bordes.
const easeOutQuart = (t: number) => 1 - (1 - t) ** 4;

/**
 * Matriz de puntos en canvas que se aparta del cursor y se tiñe de acento.
 * Se pausa fuera de pantalla; con movimiento reducido se dibuja una vez, estática.
 * Con `birth`, los puntos nacen en una onda que sale del cursor del nombre
 * (`[data-birth-origin]`), también en táctil (una sola vez).
 */
export function DotField({ className, birth = false }: { className?: string; birth?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const animated = motionEnabled() && window.matchMedia("(pointer: fine)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = 0;
    let height = 0;
    let points: { x: number; y: number; ox: number; oy: number }[] = [];
    const pointer = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    let raf = 0;
    let running = false;
    let visible = false;
    let accent = "#d4ff3a";
    let base = "#45433e";

    // Nacimiento: la onda sale cuando el cursor toca el suelo. Se sincroniza
    // con su animación CSS (empezó antes de hidratar); si no existe, se estima.
    const birthing = birth && motionEnabled();
    const rippleStart = (() => {
      const mark = document.querySelector<HTMLElement>("[data-birth-origin]");
      const land = mark
        ?.getAnimations()
        .find((a): a is CSSAnimation => a instanceof CSSAnimation && a.animationName === "cursor-land");
      const timing = land?.effect?.getComputedTiming();
      if (land && typeof land.startTime === "number" && timing) {
        return land.startTime + Number(timing.delay ?? 0) + Number(timing.duration ?? 0) * 0.55;
      }
      const bootDelay = document.documentElement.classList.contains("boot") ? 300 : 0;
      return performance.now() + bootDelay + RIPPLE_DELAY_MS;
    })();
    let ripple = birthing ? 0 : 1; // progreso 0..1
    const origin = { x: 0, y: 0 };
    const readOrigin = () => {
      const rect = canvas.getBoundingClientRect();
      // El cursor está desplazado por su animación de aterrizaje: se mide la
      // última letra (su máscara no se mueve) y se toma su borde derecho.
      const mark = document.querySelector<HTMLElement>("[data-birth-origin]");
      const m = (mark?.previousElementSibling ?? mark)?.getBoundingClientRect();
      origin.x = m ? m.right + 10 - rect.left : rect.width * 0.35;
      origin.y = m ? m.bottom - rect.top : rect.height * 0.6;
    };

    const readColors = () => {
      const styles = getComputedStyle(document.documentElement);
      accent = styles.getPropertyValue("--signal").trim() || accent;
      base = styles.getPropertyValue("--line-focus").trim() || base;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      points = [];
      const offsetX = (width % SPACING) / 2;
      const offsetY = (height % SPACING) / 2;
      for (let y = offsetY; y <= height; y += SPACING) {
        for (let x = offsetX; x <= width; x += SPACING) points.push({ x, y, ox: x, oy: y });
      }
      readOrigin();
      draw();
    };

    const draw = () => {
      if (ripple < 1) ripple = Math.min(1, Math.max(0, (performance.now() - rippleStart) / RIPPLE_MS));
      const rp = easeOutQuart(ripple);
      const maxR = Math.hypot(Math.max(origin.x, width - origin.x), Math.max(origin.y, height - origin.y)) + RIPPLE_BAND;
      const radius = rp * maxR;
      ctx.clearRect(0, 0, width, height);
      pointer.x += (pointer.tx - pointer.x) * 0.12;
      pointer.y += (pointer.ty - pointer.y) * 0.12;
      let moving = Math.abs(pointer.tx - pointer.x) + Math.abs(pointer.ty - pointer.y) > 0.5;
      for (const p of points) {
        const dx = p.ox - pointer.x;
        const dy = p.oy - pointer.y;
        const dist = Math.hypot(dx, dy);
        const force = dist < RADIUS ? (1 - dist / RADIUS) ** 2 : 0;
        const tx = p.ox + (dist > 0 ? (dx / dist) * force * PUSH : 0);
        const ty = p.oy + (dist > 0 ? (dy / dist) * force * PUSH : 0);
        p.x += (tx - p.x) * 0.18;
        p.y += (ty - p.y) * 0.18;
        if (!moving && Math.abs(tx - p.x) + Math.abs(ty - p.y) > 0.05) moving = true;
        let wave = 0;
        let born = 1;
        if (ripple < 1) {
          const d = Math.hypot(p.ox - origin.x, p.oy - origin.y);
          if (d > radius) continue; // aún no nace
          wave = Math.max(0, 1 - (radius - d) / RIPPLE_BAND);
          born = Math.min(1, (radius - d) / 24 + wave);
        }
        const size = 1.2 + force * 2.2 + wave * 2.6;
        ctx.fillStyle = force > 0.05 || wave > 0.45 ? accent : base;
        ctx.globalAlpha = Math.min(1, (0.45 + force * 0.55 + wave * 0.55) * born);
        ctx.fillRect(p.x - size / 2, p.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      return moving || ripple < 1;
    };

    // El bucle solo vive mientras algo se mueve (onda o puntos asentándose):
    // en reposo el canvas queda quieto y no gasta fotogramas.
    const loop = () => {
      if (draw()) raf = requestAnimationFrame(loop);
      else running = false;
    };

    const start = () => {
      if (running || !visible) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.tx = e.clientX - rect.left;
      pointer.ty = e.clientY - rect.top;
      start();
    };
    const onLeave = () => {
      pointer.tx = -9999;
      pointer.ty = -9999;
      start();
    };

    readColors();
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
      else stop();
    });
    io.observe(canvas);
    // Colores del tema: se releen solo cuando cambia el tema, no cada N
    // fotogramas (getComputedStyle forzaba recalcular estilos en plena entrada).
    const mo = new MutationObserver(() => {
      readColors();
      draw();
    });
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    if (animated) {
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
    }

    return () => {
      stop();
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [birth]);

  return <canvas ref={canvasRef} aria-hidden="true" className={className} />;
}
