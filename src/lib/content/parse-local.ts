/**
 * Lee el calendario local (CALENDARIO.md + seguimiento.json) para importarlo.
 * Función pura: el script entrega los textos y la etapa que ve en cada carpeta.
 */
import { DEFAULT_NETWORKS, type Network, type PostType, type Stage, type StoredStatus } from "./types";

export type LocalTracking = {
  carpetaVideos: string;
  piezas: Record<
    string,
    { proyecto?: string; hecho?: boolean; dias?: number; publicado?: Partial<Record<Network, string>> }
  >;
  tareas: { id: string; pieza: string | null; texto: string; hecha: boolean }[];
};
export type LocalStage = { status: StoredStatus; stage: Stage | null };

export type ImportPost = {
  code: string;
  type: PostType;
  title: string;
  scheduledOn: string | null;
  scheduleNote: string | null;
  pillar: string | null;
  pain: string | null;
  detail: string | null;
  cta: string | null;
  status: StoredStatus;
  stage: Stage | null;
  projectFolder: string | null;
  networks: { network: Network; publishedAt: string | null }[];
};
export type ImportWeek = {
  label: string;
  startsOn: string;
  endsOn: string;
  goal: string | null;
  minDays: number;
  maxDays: number;
  detail: string | null;
  cta: string | null;
  doneDays: number;
};
export type ImportData = {
  posts: ImportPost[];
  weeks: ImportWeek[];
  tasks: { postCode: string | null; text: string; done: boolean }[];
  guide: string;
};

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const clean = (text: string) => text.replace(/\*\*|\*/g, "").replaceAll("`", "").trim();
const orNull = (text: string | undefined) => clean(text ?? "") || null;

function isoDate(day: string, month: string, year: number): string | null {
  const index = MONTHS.indexOf(month.slice(0, 3).toLowerCase());
  return index < 0 ? null : `${year}-${String(index + 1).padStart(2, "0")}-${day.padStart(2, "0")}`;
}

function cellDate(text: string, year: number): string | null {
  const match = text.match(/(\d{1,2}) (\p{L}{3})$/u);
  return match ? isoDate(match[1], match[2], year) : null;
}

/** Título = primera frase entre comillas; el resto es el detalle. */
function titleAndDetail(cell: string) {
  const quote = cell.match(/"([^"]+)"/);
  if (!quote) return { title: clean(cell), detail: null };
  return { title: quote[1], detail: orNull(cell.slice(quote.index! + quote[0].length)) };
}

export function parseLocal(
  plan: string,
  tracking: LocalTracking,
  stageOf: (project: string) => LocalStage,
): ImportData {
  const year = Number(plan.match(/^# .*\b(20\d{2})\b/m)?.[1]);
  if (!year) throw new Error("No encuentro el año en el título del plan.");
  const PENDING: LocalStage = { status: "pendiente", stage: null };
  const posts: ImportPost[] = [];
  const weeks: ImportWeek[] = [];
  let week: Pick<ImportWeek, "label" | "startsOn" | "endsOn" | "goal"> & { number: string } | null = null;

  const add = (type: PostType, post: Omit<ImportPost, "type" | "networks" | "projectFolder" | keyof LocalStage>) => {
    const track = tracking.piezas[post.code] ?? {};
    const local =
      type === "video"
        ? track.proyecto
          ? stageOf(track.proyecto)
          : PENDING
        : track.hecho
          ? { status: "realizado" as const, stage: null }
          : PENDING;
    posts.push({
      ...post,
      ...local,
      type,
      projectFolder: track.proyecto ?? null,
      networks: DEFAULT_NETWORKS[type].map((network) => ({
        network,
        publishedAt: track.publicado?.[network] ?? null,
      })),
    });
  };

  for (const line of plan.split(/\r?\n/)) {
    const header = line.match(/^### (Semana (\d+)) \((\d{1,2}) al (\d{1,2}) de (\p{L}+)\)/u);
    if (header) {
      week = {
        number: header[2],
        label: header[1],
        startsOn: isoDate(header[3], header[5], year)!,
        endsOn: isoDate(header[4], header[5], year)!,
        goal: null,
      };
      continue;
    }
    const goal = line.match(/^\*Objetivo: (.+)\*$/);
    if (goal && week) week.goal = clean(goal[1]);
    if (!line.startsWith("|")) continue;

    const c = line.split("|").slice(1, -1).map((cell) => cell.trim());
    if (/^E?\d+$/.test(c[0])) {
      add("video", {
        code: c[0],
        scheduledOn: cellDate(c[1], year),
        pillar: orNull(c[2]),
        pain: orNull(c[3]),
        cta: orNull(c[4]),
        ...titleAndDetail(c[5]),
        scheduleNote: orNull(c[6]?.replace("IG", "Instagram").replace("TT", "TikTok")),
      });
    } else if (/^Carrusel \d+$/.test(c[1] ?? "")) {
      add("carrusel", {
        code: `C${c[1].match(/\d+/)![0]}`,
        scheduledOn: cellDate(c[0], year),
        pillar: orNull(c[2]),
        pain: null,
        ...titleAndDetail(c[3]),
        cta: orNull(c[4]),
        scheduleNote: null,
      });
    } else if (c[1] === "Historias" && week) {
      const [min, max = min] = (c[0].match(/\d+/g) ?? ["3", "4"]).map(Number) as [number, number?];
      const { number, ...rest } = week;
      weeks.push({
        ...rest,
        minDays: min,
        maxDays: max,
        detail: orNull(c[3]),
        cta: orNull(c[4]),
        doneDays: tracking.piezas[`H${number}`]?.dias ?? 0,
      });
    }
  }

  const codes = new Set(posts.map((p) => p.code));
  return {
    posts,
    weeks,
    tasks: tracking.tareas.map((t) => {
      if (t.pieza && !codes.has(t.pieza)) throw new Error(`La tarea ${t.id} apunta a una pieza que no existe: ${t.pieza}.`);
      return { postCode: t.pieza, text: t.texto, done: t.hecha };
    }),
    // Todo menos la sección 4 (la parrilla ya son filas) y el aviso inicial sobre el panel local.
    guide: plan
      .split(/^(?=## )/m)
      .filter((section) => !/^## 4\./.test(section))
      .join("")
      .split(/\r?\n/)
      .filter((line) => !line.startsWith(">"))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  };
}
