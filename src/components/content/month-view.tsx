import { useState } from "react";
import { Plus } from "lucide-react";
import { longDate, monthGrid, shortDate } from "@/lib/content/rules";
import type { SpecialDay } from "@/lib/content/special-days";
import type { ContentPost } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { PostCard } from "./post-card";
import { SpecialDayList } from "./special-day-list";

const WEEKDAYS = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

export function MonthView({
  month,
  posts,
  specials,
  today,
  onOpen,
  onCreate,
  onMove,
}: {
  month: string;
  posts: ContentPost[];
  specials: SpecialDay[];
  today: string;
  onOpen: (id: string) => void;
  onCreate: (date: string) => void;
  onMove: (id: string, date: string) => void;
}) {
  const [over, setOver] = useState<string | null>(null);
  const cells = monthGrid(month);
  const on = (date: string) => posts.filter((p) => p.scheduledOn === date);
  const specialOn = (date: string) => specials.filter((d) => d.date === date);
  const busy = cells.filter(
    (date): date is string =>
      date !== null && (on(date).length > 0 || specialOn(date).length > 0 || date === today),
  );

  return (
    <>
      <div className="hidden grid-cols-7 border-l border-t border-line md:grid">
        {WEEKDAYS.map((day) => (
          <div key={day} className="border-b border-r border-line px-2 py-2 text-xs text-ink-muted">
            {day}
          </div>
        ))}
        {cells.map((date, i) =>
          date === null ? (
            <div key={`hueco-${i}`} className="border-b border-r border-line bg-surface/60" />
          ) : (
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
                onMove(event.dataTransfer.getData("text/plain"), date);
              }}
              className={cn(
                "group relative flex min-h-32 min-w-0 flex-col gap-1.5 border-b border-r border-line p-1.5",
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
              <span
                aria-current={date === today ? "date" : undefined}
                className={cn(
                  "pointer-events-none relative self-start px-1 font-mono text-xs tabular-nums text-ink-muted",
                  date === today && "bg-signal font-semibold text-signal-ink",
                )}
              >
                {Number(date.slice(-2))}
              </span>
              <SpecialDayList days={specialOn(date)} />
              {on(date).map((post) => (
                <PostCard key={post.id} post={post} today={today} onOpen={onOpen} />
              ))}
            </div>
          ),
        )}
      </div>

      <ul className="border-t border-line md:hidden">
        {busy.map((date) => (
          <li key={date} className="grid grid-cols-[72px_minmax(0,1fr)] gap-3 border-b border-line py-3">
            <span className={cn("text-sm text-ink-muted", date === today && "font-semibold text-signal")}>
              {date === today ? "Hoy" : shortDate(date)}
            </span>
            <div className="space-y-2">
              <SpecialDayList days={specialOn(date)} />
              {on(date).map((post) => (
                <PostCard key={post.id} post={post} today={today} onOpen={onOpen} />
              ))}
              {on(date).length === 0 && specialOn(date).length === 0 && <p className="text-sm text-ink-muted">Nada para hoy.</p>}
            </div>
          </li>
        ))}
        {busy.length === 0 && <li className="py-6 text-sm text-ink-muted">No hay publicaciones este mes.</li>}
      </ul>
    </>
  );
}
