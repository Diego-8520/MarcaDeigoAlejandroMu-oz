import { describe, expect, it } from "vitest";
import { parseQuickDate } from "./quick-date";

const TODAY = "2026-12-23"; // miércoles

describe("fecha escrita en la tarea", () => {
  it.each([
    ["Grabar video hoy", "Grabar video", "2026-12-23"],
    ["Grabar video Mañana", "Grabar video", "2026-12-24"],
    ["Grabar video pasado mañana", "Grabar video", "2026-12-25"],
    ["Editar para el viernes", "Editar", "2026-12-25"],
    ["Editar el sábado", "Editar", "2026-12-26"],
    ["Editar miércoles", "Editar", "2026-12-30"],
    ["Revisar métricas en 10 días", "Revisar métricas", "2027-01-02"],
    ["Publicar 15 de enero", "Publicar", "2027-01-15"],
    ["Publicar el 31 dic", "Publicar", "2026-12-31"],
  ])("%s", (input, text, dueOn) => expect(parseQuickDate(input, TODAY)).toEqual({ text, dueOn }));

  it.each([
    "Medir los resultados del lunes",
    "Grabar por la mañana",
    "Mañana",
    "Hacer lista de lunes a viernes",
    "Publicar 31 de febrero",
    "Comprar 2 luces",
    "Mañana grabar el video",
  ])("no inventa fecha: %s", (input) => expect(parseQuickDate(input, TODAY)).toBeNull());
});
