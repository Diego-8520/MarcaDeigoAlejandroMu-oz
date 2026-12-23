import type { DayKind, SpecialDay } from "@/lib/content/special-days";
import { cn } from "@/lib/utils";

export const DAY_MARK: Record<DayKind, string> = {
  festivo: "border-signal",
  comercial: "border-amber",
  celebracion: "border-ink",
  profesion: "border-ink-subtle",
  mundial: "border-dotted border-ink-subtle",
};

/** Fechas especiales de un día. En la cuadrícula el clic pasa a la celda. */
export function SpecialDayList({ days, large = false }: { days: SpecialDay[]; large?: boolean }) {
  if (days.length === 0) return null;
  return (
    <ul className={cn("relative", large ? "space-y-2" : "pointer-events-none space-y-1")}>
      {days.map((day) => (
        <li
          key={day.name}
          className={cn(
            "border-l-2 pl-1.5 [overflow-wrap:anywhere]",
            large ? "text-sm leading-snug" : "text-xs leading-tight",
            DAY_MARK[day.kind],
            day.kind === "festivo" ? "font-semibold text-ink" : "text-ink-muted",
          )}
        >
          <span className={cn(!large && "line-clamp-2")}>
            {day.name}
            {day.kind === "festivo" && (large ? " (festivo)" : <span className="sr-only"> (festivo)</span>)}
          </span>
        </li>
      ))}
    </ul>
  );
}
