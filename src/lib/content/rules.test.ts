import { describe, expect, it } from "vitest";
import {
  addDays,
  groupTasks,
  weekLabel,
  weekOf,
  byDone,
  byDue,
  dueLabel,
  effectiveStatus,
  isLate,
  monthGrid,
  nextCode,
  postName,
  publishedDays,
  shiftMonth,
  statusLabel,
  storiesOf,
  summarize,
  todayInBogota,
} from "./rules";
import type { ContentPost, ContentTask } from "./types";

const AT = "2030-01-01T15:00:00Z";
const post = (over: Partial<ContentPost> = {}): ContentPost => ({
  id: "x",
  code: "1",
  type: "video",
  title: "Pieza de prueba",
  scheduledOn: "2030-01-10",
  scheduleNote: null,
  pillar: null,
  pain: null,
  detail: null,
  cta: null,
  status: "pendiente",
  stage: null,
  projectFolder: null,
  hasVideo: false,
  networks: [
    { network: "instagram", publishedAt: null },
    { network: "tiktok", publishedAt: null },
    { network: "youtube", publishedAt: null },
  ],
  ...over,
});
const published = (n: number) => post().networks.map((x, i) => ({ ...x, publishedAt: i < n ? AT : null }));

describe("estado", () => {
  it("es publicado solo con todas las redes marcadas", () => {
    expect(effectiveStatus(post({ status: "programado", networks: published(2) }))).toBe("programado");
    expect(effectiveStatus(post({ status: "programado", networks: published(3) }))).toBe("publicado");
  });
  it("sin redes nunca está publicado", () => {
    expect(effectiveStatus(post({ networks: [] }))).toBe("pendiente");
  });
  it("muestra avance parcial y etapa", () => {
    expect(statusLabel(post({ networks: published(1) }))).toBe("En 1 de 3 redes");
    expect(statusLabel(post({ status: "en_proceso", stage: "guion" }))).toBe("Guion");
    expect(statusLabel(post({ status: "realizado" }))).toBe("Realizado");
  });
});

describe("fechas", () => {
  it("usa el día de Colombia aunque en UTC ya sea mañana", () => {
    expect(todayInBogota(new Date("2027-01-02T03:00:00Z"))).toBe("2027-01-01");
  });
  it("arma el mes de lunes a domingo", () => {
    const cells = monthGrid("2027-01");
    expect(cells.slice(0, 5)).toEqual([null, null, null, null, "2027-01-01"]);
    expect(cells.filter(Boolean)).toHaveLength(31);
    expect(cells.length % 7).toBe(0);
    expect(monthGrid("2028-02").filter(Boolean)).toHaveLength(29);
  });
  it("cambia de año", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
  });
  it("marca lo atrasado y no lo publicado", () => {
    expect(isLate(post(), "2030-01-11")).toBe(true);
    expect(isLate(post(), "2030-01-10")).toBe(false);
    expect(isLate(post({ networks: published(3) }), "2030-01-11")).toBe(false);
    expect(dueLabel(post(), "2030-01-11")).toBe("1 día tarde");
    expect(dueLabel(post(), "2030-01-09")).toBe("mañana");
    expect(dueLabel(post({ scheduledOn: null }), "2030-01-09")).toBeNull();
  });
});

describe("códigos y resumen", () => {
  it("propone el siguiente código e ignora los extra", () => {
    expect(nextCode("carrusel", ["C1", "C2", "9"])).toBe("C3");
    expect(nextCode("video", ["1", "10", "E1", "C20"])).toBe("11");
    expect(nextCode("video", [])).toBe("1");
    expect(nextCode("historia", ["1", "C4", "H2"])).toBe("H3");
  });
  it("nombra las piezas", () => {
    expect(postName({ type: "carrusel", code: "C3" })).toBe("Carrusel 3");
    expect(postName({ type: "video", code: "E1" })).toBe("Video E1");
    expect(postName({ type: "historia", code: "H12" })).toBe("Historia 12");
    expect(postName({ type: "historia", code: "HOLA" })).toBe("Historia HOLA");
  });
  it("encuentra lo actual y lo próximo", () => {
    const s = summarize([
      post({ id: "a", scheduledOn: null }),
      post({ id: "b", code: "2", scheduledOn: "2030-01-20", status: "en_proceso", stage: "idea" }),
      post({ id: "c", code: "3", scheduledOn: "2030-01-05", status: "realizado" }),
    ]);
    expect(s.current?.id).toBe("b");
    expect(s.next?.id).toBe("c");
    expect(s.progress[0]).toEqual({ type: "video", made: 1, out: 0, total: 3 });
    expect(s.progress.map((p) => p.type)).toEqual(["video", "carrusel", "historia"]);
  });
  it("junta las historias de la semana y cuenta días publicados, no piezas", () => {
    const story = (id: string, scheduledOn: string | null, out: boolean) =>
      post({ id, type: "historia", scheduledOn, networks: [{ network: "instagram", publishedAt: out ? AT : null }] });
    const stories = storiesOf({ startsOn: "2030-01-07", endsOn: "2030-01-13" }, [
      story("d", "2030-01-13", false),
      story("a", "2030-01-07", true),
      story("b", "2030-01-07", true),
      story("fuera", "2030-01-14", true),
      story("sin fecha", null, true),
      post({ id: "video" }),
    ]);
    expect(stories.map((p) => p.id)).toEqual(["a", "b", "d"]);
    expect(publishedDays(stories)).toBe(1);
  });
});

describe("orden de las tareas", () => {
  const task = (id: string, over: Partial<ContentTask>): ContentTask => ({
    id, postId: null, text: id, done: false, dueOn: null, doneOn: null, ...over,
  });
  it("por hacer: primero la que vence antes; sin fecha, al final", () => {
    const list = [task("a", {}), task("b", { dueOn: "2030-02-01" }), task("c", { dueOn: "2030-01-01" }), task("d", {})];
    expect(list.sort(byDue).map((t) => t.id)).toEqual(["c", "b", "a", "d"]);
  });
  it("hechas: primero la más reciente; sin fecha, al final", () => {
    const list = [task("a", {}), task("b", { doneOn: "2030-01-01" }), task("c", { doneOn: "2030-02-01" })];
    expect(list.sort(byDone).map((t) => t.id)).toEqual(["c", "b", "a"]);
  });
});

describe("semana y grupos", () => {
  it("la semana va de lunes a domingo y cruza meses y años", () => {
    expect(weekOf("2026-12-30")).toEqual([
      "2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03",
    ]);
    expect(weekOf("2027-01-03")[0]).toBe("2026-12-28");
    expect(weekLabel("2026-12-23")).toBe("21 a 27 de diciembre de 2026");
    expect(weekLabel("2026-12-30")).toBe("28 de diciembre a 3 de enero de 2027");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
  it("agrupa las tareas por urgencia y deja fuera las hechas", () => {
    const task = (id: string, dueOn: string | null, done = false): ContentTask => ({
      id, postId: null, text: id, done, dueOn, doneOn: null,
    });
    const groups = groupTasks(
      [task("n", "2030-01-11"), task("h", "2030-01-10"), task("t", "2030-01-09"), task("s", null), task("x", "2030-01-01", true)],
      "2030-01-10",
    );
    expect(Object.values(groups).map((g) => g.map((t) => t.id))).toEqual([["t"], ["h"], ["n"], ["s"]]);
  });
});
