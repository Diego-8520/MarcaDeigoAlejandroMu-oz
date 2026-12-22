"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { motionEnabled } from "@/components/motion/gsap";
import { phaseIndex, type Phase } from "@/lib/scenes/timeline";
import { cn } from "@/lib/utils";
import { STAGE_H, STAGE_W, loadScene, readSceneEnv, type Scene, type SceneKind } from "./types";

export type SceneFrameHandle = { setProgress(p: number): void };

/** Con un escenario más pequeño que esto, la escena agranda sus textos clave. */
const COMPACT_SCALE = 0.6;
/** Redibujo en reposo (brillos), como mucho cada tantos ms. */
const IDLE_MS = 33;

/**
 * Marco de una escena de servicios. Carga la escena cuando se acerca a la
 * pantalla, la escala al espacio disponible y la redibuja solo mientras se ve.
 * El progreso llega de fuera con `setProgress` (lo calcula el ancla).
 */
export function SceneFrame({ kind, className, ref }: { kind: SceneKind; className?: string; ref?: Ref<SceneFrameHandle> }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const [phases, setPhases] = useState<readonly Phase[]>([]);
  const [phase, setPhase] = useState(0);
  // Cada cambio de fase vuelve a montar el destello (la key reinicia la animación CSS).
  const [flash, setFlash] = useState(0);
  const phaseRef = useRef(0);
  const phasesRef = useRef<readonly Phase[]>([]);

  useImperativeHandle(ref, () => ({
    setProgress(p: number) {
      progress.current = p;
      const idx = phaseIndex(p, phasesRef.current);
      if (idx !== phaseRef.current) {
        phaseRef.current = idx;
        setPhase(idx);
        setFlash((n) => n + 1);
      }
    },
  }));

  useEffect(() => {
    const frame = frameRef.current;
    const box = boxRef.current;
    const stage = stageRef.current;
    if (!frame || !box || !stage) return;

    const animated = motionEnabled();
    let cancelled = false;
    let scene: Scene | null = null;
    let factory: Awaited<ReturnType<typeof loadScene>> | null = null;
    let compact = false;
    let visible = false;
    let raf = 0;
    let lastP = -1;
    let lastT = 0;

    const create = () => {
      if (!factory) return;
      scene?.destroy();
      scene = factory(stage, readSceneEnv(frame, compact));
      phasesRef.current = scene.phases;
      setPhases(scene.phases);
      lastP = -1;
      if (!animated) {
        // Sin movimiento la escena queda en su estado final, y la etiqueta también.
        scene.draw(1, 0);
        phaseRef.current = scene.phases.length - 1;
        setPhase(phaseRef.current);
      }
    };

    // Escala del escenario; la da el ResizeObserver para no forzar un layout leyendo tamaños.
    let k = 0;
    const fit = () => {
      if (!(k > 0)) return;
      stage.style.transform = `scale(${k})`;
      const nextCompact = k < COMPACT_SCALE;
      if (nextCompact !== compact || !scene) {
        compact = nextCompact;
        create();
        start();
      }
    };

    const loop = (time: number) => {
      raf = 0;
      if (!visible || !scene) return;
      const p = progress.current;
      if (p !== lastP || (time - lastT >= IDLE_MS && scene.idle?.(p))) {
        scene.draw(p, time);
        lastP = p;
        lastT = time;
      }
      raf = requestAnimationFrame(loop);
    };
    const start = () => {
      if (animated && visible && scene && !raf) raf = requestAnimationFrame(loop);
    };

    const resize = new ResizeObserver(([e]) => {
      k = Math.min(e.contentRect.width / STAGE_W, e.contentRect.height / STAGE_H);
      fit();
    });
    const seen = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      start();
    });
    const near = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        near.disconnect();
        loadScene(kind).then((f) => {
          if (cancelled) return;
          factory = f;
          fit();
        });
      },
      { rootMargin: "0px 50% 50% 0px" },
    );
    resize.observe(box);
    seen.observe(frame);
    near.observe(frame);

    return () => {
      cancelled = true;
      resize.disconnect();
      seen.disconnect();
      near.disconnect();
      if (raf) cancelAnimationFrame(raf);
      scene?.destroy();
    };
  }, [kind]);

  return (
    <div
      ref={frameRef}
      aria-hidden="true"
      className={cn(
        "relative overflow-hidden border border-line bg-[radial-gradient(120%_90%_at_50%_40%,var(--surface),var(--paper))]",
        className,
      )}
    >
      <div className="absolute inset-x-3 top-2.5 z-[1] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">
        <span key={flash} className={cn("-mx-1.5 px-1.5 py-0.5 text-ink", flash > 0 && "scene-label-flash")}>{phases.length ? `${String(phase + 1).padStart(2, "0")} · ${phases[phase].label}` : ""}</span>
        <span className="flex gap-1">
          {phases.map((ph, i) => (
            <i key={ph.label} className={cn("h-0.5 w-3.5", i <= phase ? "bg-signal" : "bg-line")} />
          ))}
        </span>
      </div>
      {flash > 0 && <span key={flash} className="scene-flash" />}
      <div ref={boxRef} className="absolute inset-x-2.5 bottom-2.5 top-8 flex items-center justify-center [contain:strict]">
        <div ref={stageRef} className="relative shrink-0 origin-center will-change-transform" style={{ width: STAGE_W, height: STAGE_H }} />
      </div>
    </div>
  );
}
