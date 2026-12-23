import { useState } from "react";
import { Plus, Square } from "lucide-react";
import { longDate } from "@/lib/content/rules";
import type { SpecialDay } from "@/lib/content/special-days";
import type { ContentPost, ContentTask } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { PostCard } from "./post-card";
import { SpecialDayList } from "./special-day-list";
import { readDrag, startDrag } from "./ui";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];
/** Elementos por día en el mes; lo demás queda en "+N más". */
const MAX_ITEMS = 4;

export type DayContent = { posts: ContentPost[]; tasks: ContentTask[]; specials: SpecialDay[] };

/** Cuadrícula de lunes a domingo para el mes o la semana. En celular es un mapa para elegir el día. */
export function CalendarGrid({
  cells,
  content,
  day,
  today,
  roomy = false,
  onDay,
  onOpen,
  onCreate,
  onMove,
}: {
  /** null = hueco fuera del mes */
  cells: (string | null)[];
  content: (date: string) => DayContent;
  /** Día elegido, el que muestra el panel. */
  day: string;
  today: string;
  /** Semana: celdas altas, sin recortar. */
  roomy?: boolean;
  onDay: (date: string) => void;
  onOpen: (id: string) => void;
  onCreate: (date: string) => void;
  onMove: (kind: "post" | "task", id: string, date: string) => void;
}) {
  const [over, setOver] = useState<string | null>(null);

  return (
    <>
      <div className="hidden grid-cols-7 border-l border-t border-line md:grid">
        {WEEKDAYS.map((name) => (
          <div key={name} className="border-b border-r border-line px-2 py-1.5 text-xs text-ink-muted">
            {name}
          </div>
        ))}
        {cells.map((date, i) => {
          if (date === null)
            return <div key={`hueco-${i}`} className="border-b border-r border-line bg-surface/60" />;
          const { posts, tasks, specials } = content(date);
          const total = posts.length + tasks.length + specials.length;
          const room = roomy || total <= MAX_ITEMS ? total : MAX_ITEMS - 1;
          const shownPosts = posts.slice(0, room);
          // Los festivos vienen primero, así que nunca los tapa otra fecha especial.
          const holidays = specials.filter((d) => d.kind === "festivo");
          const shownHolidays = holidays.slice(0, Math.max(0, room - shownPosts.length));
          const shownTasks = tasks.slice(0, Math.max(0, room - shownPosts.length - shownHolidays.length));
          const shownSpecials = specials
            .slice(holidays.length)
            .slice(0, Math.max(0, room - shownPosts.length - shownHolidays.length - shownTasks.length));
          const hidden =
            total - shownPosts.length - shownHolidays.length - shownTasks.length - shownSpecials.length;
          return (
            <div
              key={date}
              onDragOver={(event) => {
                event.preventDefault();
                setOver(date);
              }}
              onDragLeave={(event) => {
                if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
              }}
              onDrop={(event) => {
                event.preventDefault();
                setOver(null);
                const item = readDrag(event);
                if (item) onMove(item.kind, item.id, date);
              }}
              className={cn(
                "group relative flex min-w-0 flex-col gap-1.5 border-b border-r border-line p-1.5",
                roomy ? "min-h-96" : "min-h-28",
                date < today && "bg-surface/40",
                date === day && "outline-1 -outline-offset-1 outline-line-focus",
                over === date && "bg-signal-dim outline-1 -outline-offset-1 outline-signal",
              )}
            >
              <button
                type="button"
                onClick={() => onCreate(date)}
                aria-label={`Nueva publicación el ${longDate(date)}`}
                className="absolute inset-0 flex items-start justify-end p-2 text-ink-muted -outline-offset-2"
              >
                <Plus
                  size={14}
                  aria-hidden="true"
                  className="opacity-0 transition-opacity group-focus-within:opacity-100 group-hover:opacity-100"
                />
              </button>
              <button
                type="button"
                onClick={() => onDay(date)}
                aria-label={`Ver el ${longDate(date)}`}
                aria-current={date === today ? "date" : undefined}
                aria-pressed={date === day}
                className={cn(
                  "relative grid h-6 min-w-6 place-items-center self-start px-1 font-mono text-xs tabular-nums hover:bg-surface-highlight hover:text-ink",
                  date === today ? "bg-signal font-semibold text-signal-ink" : "text-ink-muted",
                )}
              >
                {Number(date.slice(-2))}
              </button>
              <SpecialDayList days={shownHolidays} />
              {shownPosts.map((post) => (
                <PostCard key={post.id} post={post} today={today} onOpen={onOpen} detailed={roomy} />
              ))}
              {shownTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  draggable
                  onDragStart={(event) => startDrag(event, "task", task.id)}
                  onClick={() => onDay(date)}
                  className="relative flex w-full items-start gap-1.5 text-left text-xs leading-tight text-ink hover:underline"
                >
                  <Square size={11} aria-label="Tarea:" className="mt-px flex-none text-ink-muted" />
                  <span className={cn("[overflow-wrap:anywhere]", !roomy && "line-clamp-2")}>{task.text}</span>
                </button>
              ))}
              <SpecialDayList days={shownSpecials} />
              {hidden > 0 && (
                <button
                  type="button"
                  onClick={() => onDay(date)}
                  aria-label={`Ver ${hidden} más del ${longDate(date)}`}
                  className="relative min-h-6 self-start px-1 text-xs text-ink-muted hover:text-ink hover:underline"
                >
                  +{hidden} más
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 border border-line md:hidden">
        {WEEKDAYS.map((name) => (
          <div key={name} aria-hidden="true" className="py-1.5 text-center text-xs text-ink-muted">
            {name}
          </div>
        ))}
        {cells.map((date, i) => {
          if (date === null) return <div key={`hueco-${i}`} />;
          const { posts, tasks, specials } = content(date);
          const holiday = specials.some((d) => d.kind === "festivo");
          const summary = [
            posts.length > 0 && (posts.length === 1 ? "1 publicación" : `${posts.length} publicaciones`),
            tasks.length > 0 && (tasks.length === 1 ? "1 tarea" : `${tasks.length} tareas`),
            ...specials.map((d) => (d.kind === "festivo" ? `${d.name}, festivo` : d.name)),
          ].filter(Boolean);
          return (
            <button
              key={date}
              type="button"
              onClick={() => onDay(date)}
              aria-pressed={date === day}
              aria-current={date === today ? "date" : undefined}
              aria-label={[longDate(date), ...summary].join(", ")}
              className={cn(
                "flex h-12 flex-col items-center justify-center gap-1 text-sm tabular-nums",
                date === day ? "bg-ink font-semibold text-paper" : holiday ? "text-signal" : "text-ink",
                date === today && date !== day && "font-semibold underline underline-offset-4",
              )}
            >
              {Number(date.slice(-2))}
              <span aria-hidden="true" className="flex h-1.5 gap-0.5">
                {posts.length > 0 && <span className={cn("h-1.5 w-3", date === day ? "bg-paper" : "bg-ink")} />}
                {tasks.length > 0 && (
                  <span className={cn("h-1.5 w-1.5 border", date === day ? "border-paper" : "border-ink")} />
                )}
                {specials.length > 0 && (
                  <span className={cn("h-1.5 w-0.5", date === day ? "bg-paper" : "bg-ink-subtle")} />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </>
  );
}
