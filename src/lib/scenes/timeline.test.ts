import { describe, expect, it } from "vitest";
import { phaseIndex, pinTimeline, seg } from "./timeline";

describe("pinTimeline", () => {
  it("empieza en el panel 1 sin progreso", () => {
    expect(pinTimeline(0)).toEqual({ slide: 0, progress: [0, 0, 0], bridge: null });
  });

  it("termina en el panel 3 con todo completo", () => {
    expect(pinTimeline(1)).toEqual({ slide: 2, progress: [1, 1, 1], bridge: null });
  });

  it("desliza del panel 1 al 2 con puente", () => {
    const t = pinTimeline(0.31);
    expect(t.bridge?.index).toBe(0);
    expect(t.slide).toBeGreaterThan(0);
    expect(t.slide).toBeLessThan(1);
    expect(t.progress[0]).toBe(1);
    expect(t.progress[1]).toBe(0);
  });

  it("se queda quieto en el panel 2 mientras avanza su escena", () => {
    const t = pinTimeline(0.5);
    expect(t.slide).toBe(1);
    expect(t.progress[1]).toBeGreaterThan(0);
    expect(t.progress[1]).toBeLessThan(1);
    expect(t.bridge).toBeNull();
  });

  it("usa el segundo puente entre el panel 2 y el 3", () => {
    expect(pinTimeline(0.66).bridge?.index).toBe(1);
  });

  it("nunca retrocede al avanzar", () => {
    let prev = pinTimeline(0);
    for (let i = 1; i <= 100; i++) {
      const cur = pinTimeline(i / 100);
      expect(cur.slide).toBeGreaterThanOrEqual(prev.slide);
      cur.progress.forEach((p, k) => expect(p).toBeGreaterThanOrEqual(prev.progress[k]));
      prev = cur;
    }
  });
});

describe("phaseIndex y seg", () => {
  const phases = [
    { at: 0, label: "a" },
    { at: 0.3, label: "b" },
    { at: 0.6, label: "c" },
  ];
  it("elige la última fase alcanzada", () => {
    expect(phaseIndex(0, phases)).toBe(0);
    expect(phaseIndex(0.5, phases)).toBe(1);
    expect(phaseIndex(1, phases)).toBe(2);
  });
  it("acota fuera del tramo", () => {
    expect(seg(-1, 0, 1)).toBe(0);
    expect(seg(2, 0, 1)).toBe(1);
  });
});
