import { useState } from "react";
import { deleteStoryWeek, saveStoryWeek, setStoryDays } from "@/actions/content";
import { publishedDays, shortDate, storiesOf } from "@/lib/content/rules";
import type { ContentPost, StoryWeek } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatusMark } from "./post-card";
import { FIELD, LABEL, type Mutate } from "./ui";

function WeekForm({
  week,
  month,
  mutate,
  onDone,
}: {
  week: StoryWeek | null;
  month: string;
  mutate: Mutate;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="grid gap-3 border border-line-focus p-4 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const text = (name: string) => String(form.get(name) ?? "");
        setBusy(true);
        const saved = await mutate(null, () =>
          saveStoryWeek(week?.id ?? null, {
            label: text("label"),
            startsOn: text("startsOn"),
            endsOn: text("endsOn"),
            goal: text("goal"),
            minDays: Number(text("minDays")),
            maxDays: Number(text("maxDays")),
            detail: text("detail"),
            cta: text("cta"),
          }),
        );
        setBusy(false);
        if (saved) onDone();
      }}
    >
      <label className={cn(LABEL, "sm:col-span-2")}>
        Nombre
        <input name="label" required maxLength={60} defaultValue={week?.label} placeholder="Semana 1" className={FIELD} />
      </label>
      <label className={LABEL}>
        Desde
        <input name="startsOn" type="date" required defaultValue={week?.startsOn ?? `${month}-01`} className={FIELD} />
      </label>
      <label className={LABEL}>
        Hasta
        <input name="endsOn" type="date" required defaultValue={week?.endsOn ?? `${month}-07`} className={FIELD} />
      </label>
      <label className={LABEL}>
        Días mínimos
        <input name="minDays" type="number" min={1} max={14} required defaultValue={week?.minDays ?? 3} className={FIELD} />
      </label>
      <label className={LABEL}>
        Días máximos
        <input name="maxDays" type="number" min={1} max={14} required defaultValue={week?.maxDays ?? 4} className={FIELD} />
      </label>
      <label className={cn(LABEL, "sm:col-span-2")}>
        Objetivo de la semana
        <textarea name="goal" rows={2} maxLength={1000} defaultValue={week?.goal ?? ""} className={FIELD} />
      </label>
      <label className={cn(LABEL, "sm:col-span-2")}>
        Qué publicar en historias
        <textarea name="detail" rows={3} maxLength={2000} defaultValue={week?.detail ?? ""} className={FIELD} />
      </label>
      <label className={cn(LABEL, "sm:col-span-2")}>
        Llamado
        <input name="cta" maxLength={500} defaultValue={week?.cta ?? ""} className={FIELD} />
      </label>
      <div className="flex flex-wrap gap-2 sm:col-span-2">
        <button type="submit" disabled={busy} className={buttonVariants()}>
          Guardar semana
        </button>
        <button type="button" onClick={onDone} className={buttonVariants({ variant: "ghost" })}>
          Cancelar
        </button>
        {week && (
          <button
            type="button"
            onClick={() => {
              if (!window.confirm(`¿Eliminar "${week.label}" y sus días marcados? No se puede deshacer.`)) return;
              onDone();
              void mutate(
                (d) => ({ ...d, storyWeeks: d.storyWeeks.filter((w) => w.id !== week.id) }),
                () => deleteStoryWeek(week.id),
              );
            }}
            className={buttonVariants({ variant: "ghost", className: "ml-auto" })}
          >
            Eliminar
          </button>
        )}
      </div>
    </form>
  );
}

export function StoryWeeks({
  weeks,
  posts,
  month,
  mutate,
  onOpen,
  onCreate,
}: {
  weeks: StoryWeek[];
  posts: ContentPost[];
  month: string;
  mutate: Mutate;
  onOpen: (id: string) => void;
  onCreate: () => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const visible = weeks.filter((w) => w.startsOn.slice(0, 7) <= month && w.endsOn.slice(0, 7) >= month);

  return (
    <section aria-labelledby="historias-titulo" className="mt-2">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="historias-titulo" className="text-lg font-semibold text-ink">
          Historias de Instagram
        </h2>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onCreate} className={buttonVariants({ variant: "outline", size: "sm" })}>
            Nueva historia
          </button>
          <button type="button" onClick={() => setEditing("nueva")} className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Nueva semana
          </button>
        </div>
      </div>
      {editing === "nueva" && <WeekForm week={null} month={month} mutate={mutate} onDone={() => setEditing(null)} />}
      {visible.length === 0 && editing !== "nueva" && (
        <p className="text-sm text-ink-muted">No hay semanas de historias este mes.</p>
      )}
      <div className="grid gap-x-6 border-t border-line md:grid-cols-2 2xl:grid-cols-4">
        {visible.map((week) => {
          const stories = storiesOf(week, posts);
          // Una historia publicada ya cuenta como día; a mano se suman las que no se planearon.
          const counted = publishedDays(stories);
          const doneDays = Math.max(week.doneDays, counted);
          return editing === week.id ? (
            <div key={week.id} className="py-4 md:col-span-2">
              <WeekForm week={week} month={month} mutate={mutate} onDone={() => setEditing(null)} />
            </div>
          ) : (
            <article key={week.id} className="border-b border-line py-4 2xl:border-b-0">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="font-semibold text-ink">{week.label}</h3>
                <button
                  type="button"
                  aria-label={`Editar ${week.label}`}
                  onClick={() => setEditing(week.id)}
                  className="tap text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
                >
                  Editar
                </button>
              </div>
              <p className="text-xs text-ink-muted">
                {shortDate(week.startsOn)} a {shortDate(week.endsOn)}. Meta: {week.minDays}
                {week.maxDays > week.minDays && ` a ${week.maxDays}`} días
              </p>
              <div className="my-3 flex flex-wrap gap-1.5" role="group" aria-label={`Días con historias, ${week.label}`}>
                {Array.from({ length: Math.max(week.maxDays, doneDays) }, (_, i) => {
                  const day = i + 1;
                  const on = day <= doneDays;
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={on}
                      disabled={day <= counted}
                      title={day <= counted ? "Cuenta por una historia publicada" : undefined}
                      aria-label={`Día ${day}`}
                      onClick={() => {
                        const days = doneDays === day ? i : day;
                        void mutate(
                          (d) => ({
                            ...d,
                            storyWeeks: d.storyWeeks.map((w) => (w.id === week.id ? { ...w, doneDays: days } : w)),
                          }),
                          () => setStoryDays(week.id, days),
                        );
                      }}
                      className={cn(
                        "h-11 w-11 border font-mono text-sm",
                        on ? "border-ink bg-ink text-paper" : "border-line-focus text-ink-muted hover:border-ink",
                      )}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              {stories.length > 0 && (
                <ul className="mb-3 divide-y divide-line border-y border-line">
                  {stories.map((story) => (
                    <li key={story.id}>
                      <button
                        type="button"
                        onClick={() => onOpen(story.id)}
                        className="block w-full py-2 text-left text-sm text-ink underline-offset-4 hover:underline"
                      >
                        <span className="flex items-center justify-between gap-2 text-xs text-ink-muted">
                          {shortDate(story.scheduledOn!)}
                          <StatusMark post={story} />
                        </span>
                        {story.title}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {week.goal && <p className="mb-2 text-sm text-ink">{week.goal}</p>}
              {week.detail && <p className="text-sm text-ink-muted">{week.detail}</p>}
              {week.cta && <p className="mt-2 text-sm text-ink-muted">Llamado: {week.cta}</p>}
            </article>
          );
        })}
      </div>
    </section>
  );
}
