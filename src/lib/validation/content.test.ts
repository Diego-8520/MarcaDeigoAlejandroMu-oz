import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { doneOnSchema } from "./content";

describe("fecha en que se cumplió una tarea", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    // 9:00 p. m. del 10 de enero en Colombia; en UTC ya es 11.
    vi.setSystemTime(new Date("2030-01-11T02:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it.each(["2030-01-10", "2030-01-09", "2028-05-01"])("acepta hoy o antes: %s", (date) =>
    expect(doneOnSchema.safeParse(date).success).toBe(true),
  );
  it.each(["2030-01-11", "2031-01-01", "no-es-fecha", ""])("rechaza futuras o inválidas: %s", (date) =>
    expect(doneOnSchema.safeParse(date).success).toBe(false),
  );
});
