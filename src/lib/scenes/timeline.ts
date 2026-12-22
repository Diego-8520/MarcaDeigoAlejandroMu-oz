/**
 * Cálculo puro de las escenas de servicios: curvas, tramos y el ritmo
 * «detenerse y deslizar» del ancla horizontal. Sin DOM, para poder probarlo.
 */

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Progreso 0–1 de `p` dentro del tramo [a, b]. */
export const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

export const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export type Phase = { at: number; label: string };

/** Índice de la última fase cuyo inicio ya alcanzó `p`. */
export function phaseIndex(p: number, phases: readonly Phase[]): number {
  let idx = 0;
  phases.forEach((ph, i) => {
    if (p >= ph.at) idx = i;
  });
  return idx;
}

/** Tramos en que cada panel se queda quieto mientras corre su escena. */
export const HOLDS: readonly [number, number][] = [
  [0, 0.27],
  [0.35, 0.62],
  [0.7, 1],
];

export type PinState = {
  /** Posición del track en índices de panel (0, 1, 2 y valores intermedios al deslizar). */
  slide: number;
  progress: [number, number, number];
  /** Puente entre paneles, solo mientras se desliza. */
  bridge: { index: 0 | 1; t: number } | null;
};

/** Estado del ancla para un progreso de scroll `s` entre 0 y 1. */
export function pinTimeline(s: number): PinState {
  const p = clamp(s);
  const progress = HOLDS.map(([a, b]) => seg(p, a, b - 0.02)) as [number, number, number];
  let slide = 0;
  let bridge: PinState["bridge"] = null;
  for (let i = 0; i < HOLDS.length - 1; i++) {
    const from = HOLDS[i][1];
    const to = HOLDS[i + 1][0];
    if (p >= to) slide = i + 1;
    else if (p > from) {
      const t = seg(p, from, to);
      slide = i + easeInOut(t);
      bridge = { index: i as 0 | 1, t };
    }
  }
  return { slide, progress, bridge };
}
