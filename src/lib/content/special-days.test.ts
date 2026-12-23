import { describe, expect, it } from "vitest";
import { monthTheme, specialDays } from "./special-days";

const holidays = (year: number) =>
  specialDays(year)
    .filter((d) => d.kind === "festivo")
    .map((d) => d.date.slice(5));
const dateOf = (year: number, name: string) => specialDays(year).find((d) => d.name === name)?.date;

describe("festivos de Colombia", () => {
  it("2026: 19 festivos, con el nuevo de Chiquinquirá", () => {
    expect(holidays(2026)).toEqual([
      "01-01", "01-12", "03-23", "04-02", "04-03", "05-01", "05-18", "06-08", "06-15", "06-29",
      "07-13", "07-20", "08-07", "08-17", "10-12", "11-02", "11-16", "12-08", "12-25",
    ]);
  });
  it("2027: 19 festivos", () => {
    expect(holidays(2027)).toEqual([
      "01-01", "01-11", "03-22", "03-25", "03-26", "05-01", "05-10", "05-31", "06-07", "07-05",
      "07-12", "07-20", "08-07", "08-16", "10-18", "11-01", "11-15", "12-08", "12-25",
    ]);
  });
  it("antes de 2026 no existe el de Chiquinquirá", () => {
    expect(holidays(2025)).toHaveLength(18);
  });
});

describe("fechas especiales", () => {
  it.each([
    [2026, "Black Friday", "2026-11-27"],
    [2026, "Cyber Monday (Cyberlunes)", "2026-11-30"],
    [2026, "Día del Niño", "2026-04-25"],
    [2026, "Día del Padre", "2026-06-14"],
    [2026, "Día del Amor y la Amistad", "2026-09-19"],
    [2026, "Carnaval de Barranquilla (hasta el martes)", "2026-02-14"],
    [2027, "Día de la Madre", "2027-05-09"],
    [2027, "Día del Padre", "2027-06-20"],
    [2027, "Día del Amor y la Amistad", "2027-09-18"],
    [2027, "Día del Programador", "2027-09-13"],
    [2028, "Día del Programador", "2028-09-12"],
  ])("%i: %s", (year, name, date) => expect(dateOf(year, name)).toBe(date));

  it("van en orden, sin repetidos y dentro del año", () => {
    for (let year = 2024; year <= 2040; year++) {
      const days = specialDays(year);
      expect(days.map((d) => d.date)).toEqual(days.map((d) => d.date).sort());
      expect(new Set(days.map((d) => d.date + d.name)).size).toBe(days.length);
      expect(days.every((d) => d.date.startsWith(`${year}-`))).toBe(true);
    }
  });
  it("agosto es el mes de las cometas", () => {
    expect(monthTheme("2026-08")).toContain("cometas");
  });
});
