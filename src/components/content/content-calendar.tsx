"use client";

import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { movePost, setPostStatus } from "@/actions/content";
import {
  byDate,
  dueLabel,
  effectiveStatus,
  monthLabel,
  postName,
  shiftMonth,
  shortDate,
  statusLabel,
  summarize,
} from "@/lib/content/rules";
import { DAY_KINDS, DAY_KIND_LABELS, monthTheme, specialDays } from "@/lib/content/special-days";
import { NETWORKS, NETWORK_LABELS, POST_TYPES, TYPE_LABELS, type ContentCalendar } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BoardView } from "./board-view";
import { GuideEditor } from "./guide-editor";
import { MonthView } from "./month-view";
import { PostCard } from "./post-card";
import { PostSheet } from "./post-sheet";
import { SpecialDayLegend } from "./special-day-list";
import type { SetStatus } from "./status-select";
import { StoryWeeks } from "./story-weeks";
import { TasksPanel } from "./tasks-panel";
import { applyStatus, patchPost, type Change, type Mutate } from "./ui";

type Sheet = { kind: "post"; id: string } | { kind: "new"; date: string | null };

const FILTER =
  "h-11 min-w-0 flex-1 border border-line-focus bg-surface px-2 text-base text-ink outline-none focus:border-signal sm:flex-none lg:h-10 lg:text-sm";
const ARROW = "grid h-11 w-11 place-items-center text-ink-muted hover:text-ink";

export function ContentCalendarView({ data: saved, today }: { data: ContentCalendar; today: string }) {
  const [data, apply] = useOptimistic(saved, (state, change: Change) => change(state));
  const summary = summarize(data.posts);
  const [view, setView] = useState<"mes" | "tablero">("mes");
  // Abre en el mes actual; si está vacío, en el de la próxima publicación.
  const [month, setMonth] = useState(() => {
    const current = today.slice(0, 7);
    return saved.posts.some((p) => p.scheduledOn?.startsWith(current))
      ? current
      : (summary.next?.scheduledOn?.slice(0, 7) ?? current);
  });
  const [filters, setFilters] = useState({ type: "", pillar: "", network: "" });
  /** "" = todas, "ninguna" = ocultas, o una clase de fecha. */
  const [dayKind, setDayKind] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const notify = (message: string) => {
    setNotice(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 6000);
  };

  // Si el guardado falla, useOptimistic vuelve solo a lo guardado.
  const mutate: Mutate = (change, action, success) =>
    new Promise((resolve) => {
      startTransition(async () => {
        if (change) apply(change);
        const result = await action().catch(() => ({
          ok: false as const,
          message: "Sin conexión: el cambio no se guardó. Intenta de nuevo.",
        }));
        if (!result.ok) notify(result.message);
        else if (success) notify(success);
        resolve(result.ok);
      });
    });

  const onStatus: SetStatus = (post, status, stage) => {
    if (
      effectiveStatus(post) === "publicado" &&
      status !== "publicado" &&
      !window.confirm(`${postName(post)} dejará de estar publicado y se borran las fechas de cada red. ¿Seguir?`)
    )
      return;
    void mutate(
      patchPost(post.id, (p) => applyStatus(p, status, stage)),
      () => setPostStatus(post.id, status, stage),
    );
  };

  const onMove = (id: string, date: string) => {
    const post = data.posts.find((p) => p.id === id);
    if (!post || post.scheduledOn === date) return;
    void mutate(
      patchPost(id, () => ({ scheduledOn: date })),
      () => movePost(id, date),
      `${postName(post)} pasó al ${shortDate(date)}.`,
    );
  };

  const matching = data.posts.filter(
    (p) =>
      (!filters.type || p.type === filters.type) &&
      (!filters.pillar || p.pillar === filters.pillar) &&
      (!filters.network || p.networks.some((n) => n.network === filters.network)),
  );
  const inMonth = matching.filter((p) => p.scheduledOn?.startsWith(month)).sort(byDate);
  const specials = specialDays(Number(month.slice(0, 4))).filter(
    (d) => d.date.startsWith(month) && (!dayKind || d.kind === dayKind),
  );
  const undated = matching.filter((p) => !p.scheduledOn).sort(byDate);
  const pillars = [...new Set(data.posts.flatMap((p) => p.pillar ?? []))].sort();
  const openTasks = data.tasks.filter((t) => !t.done).length;
  const open = (id: string) => setSheet({ kind: "post", id });
  const sheetPost = sheet?.kind === "post" ? data.posts.find((p) => p.id === sheet.id) : undefined;

  const highlights = [
    {
      label: "En qué estamos",
      post: summary.current,
      empty: "Todos los videos están hechos.",
      detail: summary.current && statusLabel(summary.current),
    },
    {
      label: "Próxima publicación",
      post: summary.next,
      empty: "Nada pendiente.",
      detail:
        summary.next?.scheduledOn &&
        [shortDate(summary.next.scheduledOn), dueLabel(summary.next, today), statusLabel(summary.next)].join(", "),
    },
  ];

  return (
    <div className="font-body">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Calendario</h1>
          <p className="mt-1 text-sm text-ink-muted">
            Tus videos, carruseles e historias.{" "}
            {openTasks > 0 && (
              <a href="#tareas" className="text-ink underline underline-offset-4 hover:text-signal">
                {openTasks === 1 ? "1 tarea por hacer" : `${openTasks} tareas por hacer`}
              </a>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSheet({ kind: "new", date: null })}
          className={buttonVariants({ variant: "signal", className: "h-11" })}
        >
          <Plus size={14} aria-hidden="true" />
          Nueva publicación
        </button>
      </header>

      <div className="mt-6 grid gap-px border border-line bg-line lg:grid-cols-2">
        {highlights.map(({ label, post, empty, detail }) => (
          <div key={label} className="bg-paper p-4">
            <p className="text-sm text-ink-muted">{label}</p>
            {post ? (
              <button
                type="button"
                onClick={() => open(post.id)}
                className="mt-1 block text-left underline-offset-4 hover:underline"
              >
                <span className="font-semibold text-ink">
                  {postName(post)}: {post.title}
                </span>
                <span className="block text-sm text-ink-muted">{detail}</span>
              </button>
            ) : (
              <p className="mt-1 text-ink">{empty}</p>
            )}
          </div>
        ))}
      </div>
      <dl className="grid grid-cols-2 gap-px border border-t-0 border-line bg-line lg:grid-cols-4">
        {summary.progress.map(({ label, done, total }) => (
          <div key={label} className="bg-paper p-4">
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="mt-1 text-ink">
              <span className="text-2xl font-semibold tabular-nums">{done}</span> de {total}
              <span aria-hidden="true" className="mt-2 block h-1 bg-line">
                <span className="block h-full bg-ink" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </span>
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <div className="flex" role="group" aria-label="Vista">
          {(["mes", "tablero"] as const).map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={view === option}
              onClick={() => setView(option)}
              className={cn(
                "h-11 border px-4 text-sm lg:h-10",
                view === option ? "border-ink bg-ink text-paper" : "border-line-focus text-ink-muted hover:text-ink",
              )}
            >
              {option === "mes" ? "Mes" : "Tablero"}
            </button>
          ))}
        </div>
        <div className="flex items-center">
          <button type="button" aria-label="Mes anterior" onClick={() => setMonth(shiftMonth(month, -1))} className={ARROW}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <h2 aria-live="polite" className="min-w-36 text-center text-lg font-semibold text-ink first-letter:uppercase">
            {monthLabel(month)}
          </h2>
          <button type="button" aria-label="Mes siguiente" onClick={() => setMonth(shiftMonth(month, 1))} className={ARROW}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setMonth(today.slice(0, 7))}
            className="h-11 px-2 text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
          >
            Hoy
          </button>
        </div>
        <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:flex sm:w-auto">
          <select
            aria-label="Filtrar por tipo"
            value={filters.type}
            onChange={(event) => setFilters({ ...filters, type: event.target.value })}
            className={FILTER}
          >
            <option value="">Tipo</option>
            {POST_TYPES.map((type) => (
              <option key={type} value={type}>
                {TYPE_LABELS[type]}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por pilar"
            value={filters.pillar}
            onChange={(event) => setFilters({ ...filters, pillar: event.target.value })}
            className={FILTER}
          >
            <option value="">Pilar</option>
            {pillars.map((pillar) => (
              <option key={pillar}>{pillar}</option>
            ))}
          </select>
          <select
            aria-label="Filtrar por red"
            value={filters.network}
            onChange={(event) => setFilters({ ...filters, network: event.target.value })}
            className={FILTER}
          >
            <option value="">Red</option>
            {NETWORKS.map((network) => (
              <option key={network} value={network}>
                {NETWORK_LABELS[network]}
              </option>
            ))}
          </select>
          {view === "mes" && (
            <select
              aria-label="Fechas especiales"
              value={dayKind}
              onChange={(event) => setDayKind(event.target.value)}
              className={FILTER}
            >
              <option value="">Todas las fechas</option>
              {DAY_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {DAY_KIND_LABELS[kind]}
                </option>
              ))}
              <option value="ninguna">Sin fechas especiales</option>
            </select>
          )}
        </div>
      </div>

      <div className="mt-4">
        {view === "mes" ? (
          <>
            {dayKind !== "ninguna" && (
              <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
                <p className="text-sm text-ink">{monthTheme(month)}</p>
                <SpecialDayLegend />
              </div>
            )}
            <MonthView
              month={month}
              posts={inMonth}
              specials={specials}
              today={today}
              onOpen={open}
              onCreate={(date) => setSheet({ kind: "new", date })}
              onMove={onMove}
            />
            {undated.length > 0 && (
              <div className="mt-6">
                <h3 className="mb-2 text-sm text-ink-muted">Sin fecha todavía</h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {undated.map((post) => (
                    <PostCard key={post.id} post={post} today={today} onOpen={open} />
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <BoardView posts={[...inMonth, ...undated]} today={today} onOpen={open} onStatus={onStatus} />
        )}
      </div>

      <div className="mt-12">
        <TasksPanel tasks={data.tasks} posts={data.posts} mutate={mutate} />
      </div>
      <StoryWeeks weeks={data.storyWeeks} month={month} mutate={mutate} />
      <GuideEditor guide={data.guide} mutate={mutate} />

      {sheet && (sheet.kind === "new" || sheetPost) && (
        <PostSheet
          key={sheet.kind === "post" ? sheet.id : "nueva"}
          post={sheetPost ?? null}
          date={sheet.kind === "new" ? sheet.date : null}
          posts={data.posts}
          tasks={sheetPost ? data.tasks.filter((t) => t.postId === sheetPost.id) : []}
          today={today}
          notice={notice}
          mutate={mutate}
          onStatus={onStatus}
          onClose={() => setSheet(null)}
        />
      )}
      {notice && !sheet && (
        <p
          role="status"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-lg bg-ink px-4 py-3 text-sm text-paper"
        >
          {notice}
        </p>
      )}
    </div>
  );
}
