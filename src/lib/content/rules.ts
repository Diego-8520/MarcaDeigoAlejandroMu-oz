import {
  CODE_PREFIX,
  POST_TYPES,
  STAGE_LABELS,
  STATUS_LABELS,
  TYPE_LABELS,
  type ContentPost,
  type ContentTask,
  type PostStatus,
  type PostType,
  type StoryWeek,
} from "./types";

type StatusFields = Pick<ContentPost, "status" | "stage" | "networks">;

export function effectiveStatus(post: StatusFields): PostStatus {
  const published = post.networks.length > 0 && post.networks.every((n) => n.publishedAt);
  return published ? "publicado" : post.status;
}

export function statusLabel(post: StatusFields): string {
  const status = effectiveStatus(post);
  const done = post.networks.filter((n) => n.publishedAt).length;
  if (status !== "publicado" && done > 0) return `En ${done} de ${post.networks.length} redes`;
  if (status === "en_proceso" && post.stage) return STAGE_LABELS[post.stage];
  return STATUS_LABELS[status];
}

export function postName(post: Pick<ContentPost, "type" | "code">): string {
  const prefix = CODE_PREFIX[post.type];
  const number = prefix && /^\d/.test(post.code.slice(1)) && post.code.startsWith(prefix) ? post.code.slice(1) : post.code;
  return `${TYPE_LABELS[post.type]} ${number}`;
}

/** Día actual en Colombia, como YYYY-MM-DD. */
export function todayInBogota(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

export function isLate(post: ContentPost, today: string): boolean {
  return post.scheduledOn !== null && post.scheduledOn < today && effectiveStatus(post) !== "publicado";
}

export function dueLabel(post: ContentPost, today: string): string | null {
  if (!post.scheduledOn || effectiveStatus(post) === "publicado") return null;
  const days = daysBetween(today, post.scheduledOn);
  if (days < 0) return days === -1 ? "1 día tarde" : `${-days} días tarde`;
  if (days === 0) return "hoy";
  if (days === 1) return "mañana";
  return `en ${days} días`;
}

/** Celdas del mes (YYYY-MM) de lunes a domingo; null son huecos fuera del mes. */
export function monthGrid(month: string): (string | null)[] {
  const [year, m] = month.split("-").map(Number);
  const blanks = (new Date(Date.UTC(year, m - 1, 1)).getUTCDay() + 6) % 7;
  const days = new Date(Date.UTC(year, m, 0)).getUTCDate();
  const cells: (string | null)[] = Array.from({ length: blanks }, () => null);
  for (let d = 1; d <= days; d++) cells.push(`${month}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return cells;
}

export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + delta, 1)).toISOString().slice(0, 7);
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Los siete días, de lunes a domingo, de la semana de esa fecha. */
export function weekOf(date: string): string[] {
  const monday = addDays(date, -((new Date(Date.parse(date)).getUTCDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("es-CO", { ...options, timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

export const monthLabel = (month: string) => {
  const [year] = month.split("-");
  return `${format(`${month}-01`, { month: "long" })} ${year}`;
};
export const shortDate = (date: string) =>
  format(date, { weekday: "short", day: "numeric", month: "short" }).replaceAll(".", "").replace(",", "");
/** "21 a 27 de diciembre de 2026", con los dos meses si la semana los cruza. */
export function weekLabel(date: string): string {
  const days = weekOf(date);
  const [from, to] = [days[0], days[6]];
  const month = (d: string) => format(d, { month: "long" });
  const start = from.slice(0, 7) === to.slice(0, 7) ? "" : ` de ${month(from)}`;
  return `${Number(from.slice(-2))}${start} a ${Number(to.slice(-2))} de ${month(to)} de ${to.slice(0, 4)}`;
}
export const longDate = (date: string) => format(date, { weekday: "long", day: "numeric", month: "long" });

export function nextCode(type: PostType, codes: string[]): string {
  const prefix = CODE_PREFIX[type];
  const pattern = new RegExp(`^${prefix}(\\d+)$`);
  const max = codes.reduce((top, code) => Math.max(top, Number(code.match(pattern)?.[1] ?? 0)), 0);
  return `${prefix}${max + 1}`;
}

/** Por fecha; las piezas sin fecha, al final. */
export function byDate(a: ContentPost, b: ContentPost): number {
  return (
    (a.scheduledOn ?? "9999").localeCompare(b.scheduledOn ?? "9999") ||
    a.code.localeCompare(b.code, "es", { numeric: true })
  );
}

/** Las más próximas a vencer primero; sin fecha, al final en su orden. */
export const byDue = (a: ContentTask, b: ContentTask) => (a.dueOn ?? "9999").localeCompare(b.dueOn ?? "9999");

/** Las cumplidas más recientes primero; sin fecha, al final. */
export const byDone = (a: ContentTask, b: ContentTask) => (b.doneOn ?? "").localeCompare(a.doneOn ?? "");

/** Tareas por hacer, agrupadas por urgencia. */
export function groupTasks(tasks: ContentTask[], today: string) {
  const open = tasks.filter((t) => !t.done).sort(byDue);
  return {
    late: open.filter((t) => t.dueOn !== null && t.dueOn < today),
    today: open.filter((t) => t.dueOn === today),
    next: open.filter((t) => t.dueOn !== null && t.dueOn > today),
    undated: open.filter((t) => t.dueOn === null),
  };
}

export function isReady(post: ContentPost): boolean {
  return ["realizado", "programado", "publicado"].includes(effectiveStatus(post));
}

/** Historias planeadas para esa semana, por fecha. */
export function storiesOf(week: Pick<StoryWeek, "startsOn" | "endsOn">, posts: ContentPost[]): ContentPost[] {
  return posts
    .filter((p) => p.type === "historia" && p.scheduledOn && p.scheduledOn >= week.startsOn && p.scheduledOn <= week.endsOn)
    .sort(byDate);
}

/** Días distintos con alguna historia publicada. */
export function publishedDays(stories: ContentPost[]): number {
  return new Set(stories.filter((p) => effectiveStatus(p) === "publicado").map((p) => p.scheduledOn)).size;
}

/** Resumen de cabecera: avance, en qué estamos y qué sigue. */
export function summarize(posts: ContentPost[]) {
  const sorted = [...posts].sort(byDate);
  const videos = sorted.filter((p) => p.type === "video");
  const published = (p: ContentPost) => effectiveStatus(p) === "publicado";
  return {
    current:
      videos.find((p) => effectiveStatus(p) === "en_proceso") ??
      videos.find((p) => effectiveStatus(p) === "pendiente") ??
      null,
    next: sorted.find((p) => p.scheduledOn && !published(p)) ?? null,
    progress: POST_TYPES.map((type) => {
      const pieces = sorted.filter((p) => p.type === type);
      return {
        type,
        made: pieces.filter(isReady).length,
        out: pieces.filter(published).length,
        total: pieces.length,
      };
    }),
  };
}
