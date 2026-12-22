import type { Phase } from "@/lib/scenes/timeline";

/**
 * Contrato de una escena de servicios: recibe un progreso 0–1 y dibuja.
 * No sabe nada del scroll; el mismo `p` produce siempre el mismo dibujo
 * (salvo los brillos en reposo, que dependen de `time`).
 */
export interface Scene {
  phases: readonly Phase[];
  draw(p: number, time: number): void;
  /** ¿Cambia el dibujo con el tiempo estando quieto en `p`? (brillos en reposo). */
  idle?(p: number): boolean;
  destroy(): void;
}

export type SceneEnv = {
  fonts: { display: string; mono: string; serif: string };
  colors: { signal: string; ink: string; muted: string; subtle: string; line: string; paper: string };
  /** Escenario muy reducido (celular): los textos clave se dibujan más grandes. */
  compact: boolean;
};

export type SceneFactory = (root: HTMLElement, env: SceneEnv) => Scene;

export type SceneKind = "web" | "whatsapp" | "sistemas";

/** Tamaño lógico del escenario de todas las escenas. */
export const STAGE_W = 800;
export const STAGE_H = 520;

/** Lee fuentes y colores del sitio desde las variables CSS. */
export function readSceneEnv(el: Element, compact = false): SceneEnv {
  const s = getComputedStyle(el);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    fonts: {
      display: `${v("--font-archivo", "Archivo")}, ui-sans-serif, system-ui, sans-serif`,
      mono: `${v("--font-jetbrains-mono", "JetBrains Mono")}, ui-monospace, monospace`,
      serif: `${v("--font-instrument-serif", "Instrument Serif")}, Georgia, serif`,
    },
    colors: {
      signal: v("--signal", "#d4ff3a"),
      ink: v("--ink", "#edebe6"),
      muted: v("--ink-muted", "#a3a09a"),
      subtle: v("--ink-subtle", "#86837c"),
      line: v("--line", "#2a2926"),
      paper: v("--paper", "#0b0b0a"),
    },
    compact,
  };
}

export function loadScene(kind: SceneKind): Promise<SceneFactory> {
  switch (kind) {
    case "web":
      return import("./web-scene").then((m) => m.default);
    case "whatsapp":
      return import("./whatsapp-scene").then((m) => m.default);
    case "sistemas":
      return import("./sistemas-scene").then((m) => m.default);
  }
}
