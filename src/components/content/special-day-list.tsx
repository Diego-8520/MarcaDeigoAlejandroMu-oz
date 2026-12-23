import { DAY_KINDS, DAY_KIND_LABELS, type DayKind, type SpecialDay } from "@/lib/content/special-days";
import { cn } from "@/lib/utils";

const MARK: Record<DayKind, string> = {
  festivo: "border-signal",
  comercial: "border-amber",
  celebracion: "border-ink",
  profesion: "border-ink-subtle",
  mundial: "border-dotted border-ink-subtle",
};

/** Fechas especiales de un día. Son texto: el clic pasa a la celda, que crea una publicación. */
export function SpecialDayList({ days }: { days: SpecialDay[] }) {
  if (days.length === 0) return null;
  return (
    <ul className="pointer-events-none relative space-y-1">
      {days.map((day) => (
        <li
          key={day.name}
          className={cn(
            "border-l-2 pl-1.5 text-xs leading-tight [overflow-wrap:anywhere]",
            MARK[day.kind],
            day.kind === "festivo" ? "font-semibold text-ink" : "text-ink-muted",
          )}
        >
          {day.name}
          {day.kind === "festivo" && <span className="sr-only"> (festivo)</span>}
        </li>
      ))}
    </ul>
  );
}

export function SpecialDayLegend() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-muted">
      {DAY_KINDS.map((kind) => (
        <li key={kind} className={cn("border-l-2 pl-1.5", MARK[kind])}>
          {DAY_KIND_LABELS[kind]}
        </li>
      ))}
    </ul>
  );
}
