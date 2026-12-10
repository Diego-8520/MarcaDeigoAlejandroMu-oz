"use client";

import { useRef, type CSSProperties } from "react";
import { useMotion } from "./gsap";
import { cn } from "@/lib/utils";

type MarqueeProps = {
  items: string[];
  separator?: string;
  /** `display`: cinta grande del stack. `mono`: franja discreta (mono pequeña, cuadrado lima). */
  variant?: "display" | "mono";
  /** Segundos por vuelta completa (GSAP y respaldo CSS). */
  duration?: number;
  /** Aceleración máxima al hacer scroll (1 = no acelera). */
  maxBoost?: number;
  /** Prefijo del texto para lectores de pantalla. */
  label?: string;
};

/**
 * Cinta infinita cuya velocidad y dirección siguen al scroll.
 * Sin JS se desplaza con CSS; con movimiento reducido queda quieta.
 */
export function Marquee({ items, separator = "/", variant = "display", duration = 42, maxBoost = 7, label = "Stack" }: MarqueeProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const mono = variant === "mono";

  useMotion(({ gsap, ScrollTrigger }) => {
    const track = trackRef.current;
    if (!track) return;
    // GSAP toma el relevo de la animación CSS desde la posición actual.
    const offset = new DOMMatrix(getComputedStyle(track).transform).m41;
    const progress = track.offsetWidth ? Math.min(Math.abs(offset) / (track.offsetWidth / 2), 1) : 0;
    track.style.animation = "none";

    const loop = gsap.fromTo(track, { xPercent: 0 }, { xPercent: -50, duration, ease: "none", repeat: -1 });
    loop.progress(progress);
    let direction = 1;

    const st = ScrollTrigger.create({
      onUpdate(self) {
        direction = self.direction;
        const boost = gsap.utils.clamp(1, maxBoost, 1 + Math.abs(self.getVelocity()) / 350);
        gsap.to(loop, {
          timeScale: boost * direction,
          duration: 0.3,
          overwrite: true,
          onComplete: () => {
            gsap.to(loop, { timeScale: direction, duration: 1.4, ease: "power2.out" });
          },
        });
      },
    });

    return () => {
      st.kill();
      loop.kill();
      track.style.animation = "";
    };
  }, [duration, maxBoost], { media: "(pointer: fine)" }); // En táctil basta la animación CSS.

  const sequence = (copy: number) =>
    items.map((item) => (
      <span key={`${copy}-${item}`} className={cn("flex items-center", mono ? "gap-[1.5em]" : "gap-[0.5em]")}>
        <span>{item}</span>
        {mono ? (
          <span className="inline-block size-[0.6em] bg-signal" />
        ) : (
          <span className="font-serif text-signal">{separator}</span>
        )}
      </span>
    ));

  return (
    <div className={cn("relative overflow-hidden border-y border-line", mono ? "py-3 sm:py-4" : "py-5 sm:py-8")}>
      <p className="sr-only">
        {label}: {items.join(", ")}
      </p>
      <div
        ref={trackRef}
        aria-hidden="true"
        style={{ "--marquee-duration": `${duration}s` } as CSSProperties}
        className={cn(
          "marquee-track flex w-max whitespace-nowrap",
          mono
            ? "gap-[1.5em] pr-[1.5em] font-mono text-xs uppercase tracking-[0.08em] text-ink-muted sm:text-sm"
            : "display gap-[0.5em] pr-[0.5em] text-[clamp(2.25rem,6.5vw,6rem)] text-ink",
        )}
      >
        {sequence(0)}
        {sequence(1)}
      </div>
    </div>
  );
}
