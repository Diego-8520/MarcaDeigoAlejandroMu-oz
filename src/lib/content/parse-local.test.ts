import { describe, expect, it } from "vitest";
import { parseLocal, type LocalTracking } from "./parse-local";

const PLAN = `# Calendario de prueba — Marzo 2030

> Aviso del panel local.

**Proyecto:** Ejemplo.

## 1. Reglas

* Regla de ejemplo.

## 4. Calendario Editorial

### Semana 1 (1 al 10 de marzo) — Inicio

*Objetivo: Probar el lector.*

| # | Fecha | Pilar | Dolor | CTA | Gancho | Horario |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Vie 1 mar | A (Uno) | Dolor uno | Guardar ("Guarda") | **Gancho:** "Título uno." Detalle \`uno\`. | IG 10:00 / TT 18:00 |
| E1 | Por definir | B (Dos) | Dolor extra | Enviar | **Gancho:** "Título extra." | IG 10:00 |

| Fecha | Formato | Pilar | Tema | CTA |
| :--- | :--- | :--- | :--- | :--- |
| Mar 5 mar | Carrusel 1 | B (Dos) | "Carrusel uno" (\`6\` láminas) | Guardados |
| 3–4 días | Historias | Mixto | Detalle de historias | Enlace |

## 5. Auditoría

Criterio de ejemplo.
`;
const TRACKING: LocalTracking = {
  carpetaVideos: "x",
  piezas: {
    "1": { proyecto: "carpeta-uno", publicado: { instagram: "2030-03-01T15:00:00Z" } },
    C1: { hecho: true },
    H1: { dias: 2 },
  },
  tareas: [
    { id: "a", pieza: "1", texto: "Tarea ligada", hecha: true },
    { id: "b", pieza: null, texto: "Tarea suelta", hecha: false },
  ],
};
const parse = (tracking = TRACKING) => parseLocal(PLAN, tracking, () => ({ status: "en_proceso", stage: "guion" }));

describe("parseLocal", () => {
  it("lee videos con todos sus campos", () => {
    expect(parse().posts[0]).toEqual({
      code: "1",
      type: "video",
      title: "Título uno.",
      scheduledOn: "2030-03-01",
      scheduleNote: "Instagram 10:00 / TikTok 18:00",
      pillar: "A (Uno)",
      pain: "Dolor uno",
      detail: "Detalle uno.",
      cta: 'Guardar ("Guarda")',
      status: "en_proceso",
      stage: "guion",
      projectFolder: "carpeta-uno",
      networks: [
        { network: "instagram", publishedAt: "2030-03-01T15:00:00Z" },
        { network: "tiktok", publishedAt: null },
        { network: "youtube", publishedAt: null },
      ],
    });
  });
  it("admite piezas sin fecha y carruseles listos", () => {
    const { posts } = parse();
    expect(posts[1]).toMatchObject({ code: "E1", scheduledOn: null, status: "pendiente", detail: null });
    expect(posts[2]).toMatchObject({ code: "C1", type: "carrusel", status: "realizado", scheduledOn: "2030-03-05", detail: "(6 láminas)" });
  });
  it("lee historias y su semana", () => {
    expect(parse().weeks).toEqual([
      {
        label: "Semana 1",
        startsOn: "2030-03-01",
        endsOn: "2030-03-10",
        goal: "Probar el lector.",
        minDays: 3,
        maxDays: 4,
        detail: "Detalle de historias",
        cta: "Enlace",
        doneDays: 2,
      },
    ]);
  });
  it("conserva tareas y guía, sin la parrilla", () => {
    const { tasks, guide } = parse();
    expect(tasks).toEqual([
      { postCode: "1", text: "Tarea ligada", done: true },
      { postCode: null, text: "Tarea suelta", done: false },
    ]);
    expect(guide).toContain("Regla de ejemplo.");
    expect(guide).toContain("Criterio de ejemplo.");
    expect(guide).not.toContain("Título uno");
    expect(guide).not.toContain("Aviso del panel local");
  });
  it("avisa si una tarea apunta a una pieza inexistente", () => {
    expect(() => parse({ ...TRACKING, tareas: [{ id: "z", pieza: "99", texto: "x", hecha: false }] })).toThrow("99");
  });
});
