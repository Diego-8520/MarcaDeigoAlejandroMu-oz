"use client";

import { useRef } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ServiceSlug } from "@/lib/site";
import { useMotion } from "@/components/motion/gsap";
import { SceneFrame, type SceneFrameHandle } from "@/components/scenes/scene-frame";
import type { SceneKind } from "@/components/scenes/types";
import { clamp, easeInOut, lerp, pinTimeline } from "@/lib/scenes/timeline";

export interface Capability {
  id: string;
  /** Servicio de /servicios al que corresponde (para el enlace de cotización). */
  service: ServiceSlug;
  title: string;
  eyebrow: string;
  description: string;
  deliverables: string[];
  stack: string[];
}

/** Escena que acompaña a cada capacidad, por su `id`. */
const SCENES: Record<string, SceneKind> = { web: "web", whatsapp: "whatsapp", sistemas: "sistemas" };

/** Mensaje que viaja de un panel al siguiente mientras el track desliza. */
const BRIDGES = ["Nuevo mensaje por WhatsApp", "Solicitud #128 → al sistema"];

/** Recorrido del ancla de escritorio, en alturas de pantalla. */
const PIN_SCREENS = 4.6;

/** En celular la escena termina un poco antes de soltar el panel, para verla completa. */
const MOBILE_END = 0.92;

/**
 * Capacidades como paneles en scroll horizontal anclado (desde lg). Cada panel
 * se detiene mientras su escena avanza con el scroll y luego desliza al
 * siguiente. En pantallas pequeñas o con movimiento reducido se apilan en
 * vertical (las clases de escritorio van con `motion-safe:` para que no se corten).
 */
export function CapabilitiesPin({ items }: { items: Capability[] }) {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const bridgeRef = useRef<HTMLDivElement>(null);
  const bridgeTextRef = useRef<HTMLSpanElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const frames = useRef<(SceneFrameHandle | null)[]>([]);

  useMotion(
    ({ gsap, ScrollTrigger }) => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px)", () => {
        const track = trackRef.current;
        const section = sectionRef.current;
        const bridge = bridgeRef.current;
        const bridgeText = bridgeTextRef.current;
        const bar = progressRef.current;
        if (!track || !section || !bridge || !bridgeText || !bar) return;

        const panels = Array.from(track.querySelectorAll<HTMLElement>("[data-cap-panel]"));
        let offsets: number[] = [];
        let maxX = 0;
        let sectionW = 0;
        let sectionH = 0;
        // Medidas leídas solo al refrescar: leerlas en cada cuadro forzaría layout.
        const measure = () => {
          offsets = panels.map((p) => p.offsetLeft - panels[0].offsetLeft);
          maxX = Math.max(0, track.scrollWidth - window.innerWidth);
          sectionW = section.clientWidth;
          sectionH = section.clientHeight;
        };
        measure();

        const proxy = { s: 0 };
        const render = () => {
          const { slide, progress, bridge: b } = pinTimeline(proxy.s);
          const i = Math.min(offsets.length - 1, Math.floor(slide));
          const next = Math.min(offsets.length - 1, i + 1);
          const x = Math.min(maxX, lerp(offsets[i] ?? 0, offsets[next] ?? 0, slide - i));
          track.style.transform = `translate3d(${-x}px,0,0)`;
          bar.style.transform = `scaleX(${proxy.s})`;
          progress.forEach((p, k) => frames.current[k]?.setProgress(p));
          if (b) {
            const arc = Math.sin(Math.PI * b.t);
            bridgeText.textContent = BRIDGES[b.index];
            bridge.style.opacity = String(arc);
            bridge.style.transform = `translate3d(${lerp(0.62, 0.22, easeInOut(b.t)) * sectionW}px,${sectionH / 2 - 60 * arc}px,0)`;
          } else bridge.style.opacity = "0";
        };

        gsap.to(proxy, {
          s: 1,
          ease: "none",
          onUpdate: render,
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${window.innerHeight * PIN_SCREENS}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onRefresh: () => {
              measure();
              render();
            },
          },
        });

        return () => {
          track.style.transform = "";
          bar.style.transform = "";
          bridge.style.opacity = "0";
        };
      });
      // Celular: cada panel se queda fijo mientras su escena avanza (CSS sticky);
      // aquí solo se traduce el avance del envoltorio en progreso de la escena.
      mm.add("(max-width: 1023px)", () => {
        const wraps = Array.from(sectionRef.current?.querySelectorAll<HTMLElement>("[data-cap-pinwrap]") ?? []);
        wraps.forEach((wrap, i) => {
          const send = (p: number) => frames.current[i]?.setProgress(clamp(p / MOBILE_END));
          ScrollTrigger.create({
            trigger: wrap,
            start: "top top",
            end: "bottom bottom",
            onUpdate: (self) => send(self.progress),
            onRefresh: (self) => send(self.progress),
          });
        });
      });
      return () => mm.revert();
    },
    [],
    { scope: sectionRef, trigger: sectionRef },
  );

  return (
    <div ref={sectionRef} className="relative lg:overflow-hidden lg:motion-safe:flex lg:motion-safe:h-[100dvh] lg:motion-safe:flex-col lg:motion-safe:justify-center">
      <div className="container-x mb-10 flex items-end justify-between gap-6 lg:mb-6">
        <div className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.08em]">
          <span className="text-signal">01</span>
          <span className="text-ink-muted">Qué puedo hacer por tu negocio</span>
        </div>
        <Link href="/servicios" className="link-draw hidden font-mono text-[11px] uppercase tracking-[0.08em] text-ink sm:inline">
          Ver servicios en detalle
        </Link>
      </div>

      <div
        ref={trackRef}
        className="flex flex-col gap-px bg-line will-change-transform lg:motion-safe:w-max lg:motion-safe:flex-row lg:motion-safe:bg-transparent lg:motion-safe:pl-[var(--gutter)]"
      >
        {items.map((cap, i) => (
          <article
            data-cap-panel
            data-cta-location="inicio_servicios"
            key={cap.id}
            className="grid grid-cols-1 gap-8 bg-paper px-[var(--gutter)] py-12 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-10 lg:gap-y-4 lg:px-10 lg:py-8 lg:motion-safe:h-[calc(100dvh-9.5rem)] lg:motion-safe:max-h-[52rem] lg:motion-safe:w-[min(84vw,80rem)] lg:motion-safe:border-l lg:motion-safe:border-line"
          >
            {/* En celular este bloque se ancla (sticky) mientras corre la escena; en
                escritorio sus envoltorios desaparecen (`contents`) y sus hijos van al grid. */}
            <div data-cap-pinwrap className="cap-pinwrap lg:contents">
              <div className="cap-sticky flex flex-col gap-6 lg:contents">
                {SCENES[cap.id] && (
                  <SceneFrame
                    ref={(h) => {
                      frames.current[i] = h;
                    }}
                    kind={SCENES[cap.id]}
                    className="cap-scene aspect-[800/560] lg:col-span-6 lg:row-span-2 xl:col-span-7 lg:motion-safe:aspect-auto lg:motion-safe:h-full"
                  />
                )}
                <div className="lg:col-span-6 xl:col-span-5">
                  <span className="display block text-[clamp(2.2rem,min(5vw,8vh),4.4rem)] leading-[0.8] text-signal">{String(i + 1).padStart(2, "0")}</span>
                  <p className="eyebrow mt-5 xl:mt-6">{cap.eyebrow}</p>
                  <h3 className="display display-sm mt-4 text-ink lg:text-[clamp(1.6rem,min(3vw,5.2vh),3rem)]">{cap.title}</h3>
                </div>
              </div>
            </div>

            <div className="flex min-h-0 flex-col justify-between gap-6 lg:col-span-6 xl:col-span-5">
              <p className="max-w-[56ch] text-base leading-relaxed text-ink-muted">{cap.description}</p>

              <div className="grid grid-cols-1 gap-6 border-t border-line pt-5 sm:grid-cols-2 lg:grid-cols-1">
                <ul className="space-y-2 text-sm text-ink">
                  {cap.deliverables.map((d) => (
                    <li key={d} className="flex gap-3">
                      <span aria-hidden="true" className="font-mono text-signal">+</span>
                      <span>{d}</span>
                    </li>
                  ))}
                </ul>
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                  <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted">{cap.stack.join(" · ")}</p>
                  <Link
                    href={`/contacto?motivo=servicio&servicio=${cap.service}`}
                    className="tap group inline-flex shrink-0 items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-ink"
                  >
                    <span className="link-draw">Cotizar este servicio</span>
                    <ArrowRight aria-hidden="true" size={14} className="text-signal transition-transform duration-500 ease-expo group-hover:translate-x-1" />
                  </Link>
                </div>
              </div>
            </div>
          </article>
        ))}
        <div aria-hidden="true" className="hidden lg:motion-safe:block lg:w-[var(--gutter)]" />
      </div>

      <div
        ref={bridgeRef}
        aria-hidden="true"
        data-cap-bridge
        className="pointer-events-none absolute left-0 top-0 z-[5] hidden items-center gap-2 whitespace-nowrap border border-signal bg-paper/95 px-3 py-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink opacity-0 lg:motion-safe:flex"
      >
        <i className="size-2 rounded-full bg-signal" />
        <span ref={bridgeTextRef} />
      </div>

      <div className="container-x mt-6 hidden lg:motion-safe:block">
        <div className="h-px w-full bg-line">
          <div ref={progressRef} data-cap-progress className="h-px w-full origin-left scale-x-0 bg-signal" />
        </div>
      </div>
    </div>
  );
}
