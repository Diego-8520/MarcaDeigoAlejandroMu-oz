import { describe, expect, it } from "vitest";
import { formatCaliTime } from "./cali-time";

const intl = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
  timeZone: "America/Bogota",
});

describe("formatCaliTime", () => {
  it("coincide con America/Bogota a lo largo del año", () => {
    const start = Date.UTC(2026, 0, 1);
    // Cada 7 h 13 min durante un año: cubre todas las horas y ambos "veranos".
    for (let t = start; t < start + 366 * 864e5; t += 26_000_000) {
      expect(formatCaliTime(t)).toBe(intl.format(t));
    }
  });

  it("cruza la medianoche hacia atrás", () => {
    expect(formatCaliTime(Date.UTC(2026, 11, 22, 3, 7))).toBe("22:07");
  });
});
