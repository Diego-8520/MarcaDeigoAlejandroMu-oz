import { dueLabel, postName, shortDate, statusLabel, type summarize } from "@/lib/content/rules";
import type { ContentPost, PostType } from "@/lib/content/types";

const PROGRESS: Record<PostType, { label: string; made: [string, string]; out: [string, string] }> = {
  video: { label: "Videos", made: ["creado", "creados"], out: ["publicado", "publicados"] },
  carrusel: { label: "Carruseles", made: ["creado", "creados"], out: ["publicado", "publicados"] },
  historia: { label: "Historias", made: ["creada", "creadas"], out: ["publicada", "publicadas"] },
};

/** Avance y lo que sigue, en una sola franja. */
export function Overview({
  summary,
  today,
  onOpen,
}: {
  summary: ReturnType<typeof summarize>;
  today: string;
  onOpen: (id: string) => void;
}) {
  const next = summary.next;
  const highlights: { label: string; post: ContentPost | null; empty: string; detail: string }[] = [
    {
      label: "En qué estamos",
      post: summary.current,
      empty: "Todos los videos están hechos.",
      detail: summary.current ? statusLabel(summary.current) : "",
    },
    {
      label: "Próxima publicación",
      post: next,
      empty: "Nada pendiente.",
      detail: next?.scheduledOn ? [shortDate(next.scheduledOn), dueLabel(next, today)].filter(Boolean).join(", ") : "",
    },
  ];
  return (
    <div className="mt-5 grid grid-cols-6 gap-px border border-line bg-line xl:grid-cols-[1.4fr_1.4fr_1fr_1fr_1fr]">
      {highlights.map(({ label, post, empty, detail }) => (
        <div key={label} className="col-span-6 min-w-0 bg-paper px-4 py-3 sm:col-span-3 xl:col-span-1">
          <p className="text-xs text-ink-muted">
            {label}
            {detail && `: ${detail}`}
          </p>
          {post ? (
            <button
              type="button"
              onClick={() => onOpen(post.id)}
              className="mt-0.5 block w-full truncate text-left text-sm font-semibold text-ink underline-offset-4 hover:underline"
            >
              {postName(post)}: {post.title}
            </button>
          ) : (
            <p className="mt-0.5 text-sm text-ink">{empty}</p>
          )}
        </div>
      ))}
      {summary.progress.map(({ type, made, out, total }) => (
        <div key={type} className="col-span-2 min-w-0 bg-paper px-3 py-3 sm:px-4 xl:col-span-1">
          <p className="text-xs text-ink-muted">
            {PROGRESS[type].label}: {total} en total
          </p>
          <p className="mt-0.5 text-sm text-ink">
            <span className="font-semibold tabular-nums">{made}</span> {PROGRESS[type].made[made === 1 ? 0 : 1]},{" "}
            <span className="font-semibold tabular-nums">{out}</span> {PROGRESS[type].out[out === 1 ? 0 : 1]}
          </p>
          <span aria-hidden="true" className="relative mt-2 block h-1 bg-line">
            <span className="absolute inset-y-0 left-0 bg-ink" style={{ width: `${total ? (made / total) * 100 : 0}%` }} />
            <span className="absolute inset-y-0 left-0 bg-emerald" style={{ width: `${total ? (out / total) * 100 : 0}%` }} />
          </span>
        </div>
      ))}
    </div>
  );
}
