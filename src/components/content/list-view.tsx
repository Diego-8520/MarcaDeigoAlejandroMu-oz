import { Square } from "lucide-react";
import { byDate, longDate, shortDate } from "@/lib/content/rules";
import type { ContentPost } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import type { DayContent } from "./month-view";
import { PostCard } from "./post-card";
import { SpecialDayList } from "./special-day-list";

/** Solo los días con algo, en orden. */
export function ListView({
  dates,
  content,
  today,
  onOpen,
  onDay,
}: {
  dates: string[];
  content: (date: string) => DayContent;
  today: string;
  onOpen: (id: string) => void;
  onDay: (date: string) => void;
}) {
  const busy = dates
    .map((date) => ({ date, ...content(date) }))
    .filter((d) => d.posts.length + d.tasks.length + d.specials.length > 0 || d.date === today);
  if (busy.length === 0) return <p className="border-t border-line py-6 text-sm text-ink-muted">No hay nada este mes.</p>;
  return (
    <ul className="border-t border-line">
      {busy.map(({ date, posts, tasks, specials }) => (
        <li key={date} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 border-b border-line py-3">
          <button
            type="button"
            onClick={() => onDay(date)}
            aria-label={`Ver el ${longDate(date)}`}
            className={cn(
              "self-start text-left text-sm underline-offset-4 hover:underline",
              date === today ? "font-semibold text-signal" : "text-ink-muted",
            )}
          >
            {date === today ? "Hoy" : shortDate(date)}
          </button>
          <div className="space-y-2">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} today={today} onOpen={onOpen} detailed />
            ))}
            {tasks.map((task) => (
              <p key={task.id} className="flex items-start gap-2 text-sm text-ink">
                <Square size={13} aria-label="Tarea:" className="mt-1 flex-none text-ink-muted" />
                {task.text}
              </p>
            ))}
            <SpecialDayList days={specials} />
            {posts.length + tasks.length + specials.length === 0 && (
              <p className="text-sm text-ink-muted">Nada para hoy.</p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** Resultados de la búsqueda, en todas las fechas. */
export function SearchResults({
  posts,
  today,
  onOpen,
}: {
  posts: ContentPost[];
  today: string;
  onOpen: (id: string) => void;
}) {
  return (
    <section aria-label="Resultados de la búsqueda">
      <p role="status" className="mb-3 text-sm text-ink-muted">
        {posts.length === 0
          ? "Ninguna publicación coincide. Prueba con otra palabra o quita filtros."
          : `${posts.length} ${posts.length === 1 ? "publicación" : "publicaciones"} en todas las fechas`}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {[...posts].sort(byDate).map((post) => (
          <li key={post.id}>
            <p className="mb-1 text-xs text-ink-muted">{post.scheduledOn ? shortDate(post.scheduledOn) : "Sin fecha"}</p>
            <PostCard post={post} today={today} onOpen={onOpen} detailed />
          </li>
        ))}
      </ul>
    </section>
  );
}
