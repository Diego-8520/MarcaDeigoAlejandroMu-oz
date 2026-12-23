import { useState } from "react";
import { Plus } from "lucide-react";
import { byDate, dueLabel, isLate, longDate } from "@/lib/content/rules";
import type { ContentPost } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { DayContent } from "./month-view";
import { PostCard } from "./post-card";
import { SpecialDayList } from "./special-day-list";
import { TaskList } from "./tasks-panel";
import { readDrag, type Mutate } from "./ui";

/** Todo lo del día elegido. */
export function DayPanel({
  day,
  today,
  content,
  mutate,
  onOpen,
  onCreate,
}: {
  day: string;
  today: string;
  content: DayContent;
  mutate: Mutate;
  onOpen: (id: string) => void;
  onCreate: (date: string) => void;
}) {
  const { posts, tasks, specials } = content;
  return (
    <section aria-labelledby="dia-titulo" className="border border-line p-4">
      <div className="flex items-start justify-between gap-3">
        <h2 id="dia-titulo" aria-live="polite" className="font-semibold text-ink first-letter:uppercase">
          {day === today && "Hoy, "}
          {longDate(day)}
        </h2>
        <button
          type="button"
          onClick={() => onCreate(day)}
          aria-label={`Nueva publicación el ${longDate(day)}`}
          className={buttonVariants({ variant: "outline", size: "icon", className: "flex-none" })}
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 space-y-3">
        <SpecialDayList days={specials} large />
        {posts.map((post) => (
          <PostCard key={post.id} post={post} today={today} onOpen={onOpen} detailed />
        ))}
        {tasks.length > 0 && <TaskList tasks={tasks} mutate={mutate} />}
        {posts.length + tasks.length + specials.length === 0 && (
          <p className="text-sm text-ink-muted">Nada programado este día.</p>
        )}
      </div>
    </section>
  );
}

/** Publicaciones que necesitan una fecha: las atrasadas y las que no tienen. Soltar aquí quita la fecha. */
export function PendingPosts({
  posts,
  today,
  onOpen,
  onMove,
}: {
  posts: ContentPost[];
  today: string;
  onOpen: (id: string) => void;
  onMove: (kind: "post" | "task", id: string, date: string | null) => void;
}) {
  const [over, setOver] = useState(false);
  const late = posts.filter((p) => isLate(p, today)).sort(byDate);
  const undated = posts.filter((p) => !p.scheduledOn).sort(byDate);
  return (
    <>
      {late.length > 0 && (
        <section aria-labelledby="atrasadas-titulo" className="border border-line p-4">
          <h2 id="atrasadas-titulo" className="font-semibold text-ink">
            Publicaciones atrasadas <span className="font-normal text-ink-muted">{late.length}</span>
          </h2>
          <ul className="mt-3 space-y-3">
            {late.map((post) => (
              <li key={post.id}>
                <PostCard post={post} today={today} onOpen={onOpen} />
                <div className="mt-1 flex items-center justify-between gap-2 text-sm text-ink-muted">
                  {dueLabel(post, today)}
                  <button
                    type="button"
                    onClick={() => onMove("post", post.id, today)}
                    className="tap underline underline-offset-4 hover:text-ink"
                  >
                    Pasar a hoy
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section
        aria-labelledby="sin-fecha-titulo"
        onDragOver={(event) => {
          event.preventDefault();
          setOver(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setOver(false);
          const item = readDrag(event);
          if (item) onMove(item.kind, item.id, null);
        }}
        className={cn("border border-line p-4", over && "border-signal bg-signal-dim")}
      >
        <h2 id="sin-fecha-titulo" className="font-semibold text-ink">
          Publicaciones sin fecha <span className="font-normal text-ink-muted">{undated.length}</span>
        </h2>
        {undated.length === 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            Todas tienen fecha.<span className="hidden md:inline"> Arrastra una aquí para quitársela.</span>
          </p>
        ) : (
          <ul className="mt-3 max-h-72 space-y-2 overflow-y-auto">
            {undated.map((post) => (
              <li key={post.id}>
                <PostCard post={post} today={today} onOpen={onOpen} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
