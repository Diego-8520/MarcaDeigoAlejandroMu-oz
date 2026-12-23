"use client";

import { startTransition, useEffect, useOptimistic, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Keyboard, PanelRight, Plus, Search, SlidersHorizontal } from "lucide-react";
import { movePost, setPostStatus, setTaskDue } from "@/actions/content";
import {
  addDays,
  byDate,
  effectiveStatus,
  monthGrid,
  monthLabel,
  postName,
  shiftMonth,
  shortDate,
  summarize,
  weekLabel,
  weekOf,
} from "@/lib/content/rules";
import { DAY_KINDS, DAY_KIND_LABELS, monthTheme, specialDaysIn } from "@/lib/content/special-days";
import {
  NETWORKS,
  NETWORK_LABELS,
  POST_TYPES,
  TYPE_LABELS,
  type ContentCalendar,
  type ContentPost,
  type PostType,
} from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BoardView } from "./board-view";
import { GuideEditor } from "./guide-editor";
import { ListView, SearchResults } from "./list-view";
import { CalendarGrid, type DayContent } from "./month-view";
import { Overview } from "./overview";
import { PostSheet } from "./post-sheet";
import { ShortcutsDialog, useShortcuts } from "./shortcuts";
import { DayPanel, PendingPosts } from "./side-panel";
import { DAY_MARK } from "./special-day-list";
import type { SetStatus } from "./status-select";
import { StoryWeeks } from "./story-weeks";
import { TasksPanel } from "./tasks-panel";
import { applyStatus, patchPost, patchTask, usePreference, type Change, type Mutate, type Notice } from "./ui";

type Sheet = { kind: "post"; id: string } | { kind: "new"; date: string | null; type: PostType };

const VIEWS = [
  { id: "mes", label: "Mes" },
  { id: "semana", label: "Semana" },
  { id: "lista", label: "Lista" },
  { id: "tablero", label: "Tablero" },
] as const;
const NO_FILTERS = { type: "", pillar: "", network: "" };

const FILTER =
  "h-11 min-w-0 flex-1 border border-line-focus bg-surface px-2 text-base text-ink outline-none focus:border-signal sm:flex-none lg:h-10 lg:text-sm";
const ICON =
  "grid h-11 w-11 flex-none place-items-center text-ink-muted hover:bg-surface-elevated hover:text-ink lg:h-10 lg:w-10";

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function ContentCalendarView({ data: saved, today }: { data: ContentCalendar; today: string }) {
  const [data, apply] = useOptimistic(saved, (state, change: Change) => change(state));
  const [savedView, setView] = usePreference("vista", "mes");
  const view = VIEWS.find((v) => v.id === savedView)?.id ?? "mes";
  const [panel, setPanel] = usePreference("panel", "si");
  const [showFilters, setShowFilters] = usePreference("filtros", "no");
  const [hiddenKinds, setHiddenKinds] = usePreference("fechas-ocultas", "");
  const [shortcuts, setShortcuts] = usePreference("atajos", "si");
  /** Un solo día elegido: decide el mes, la semana y lo que muestra el panel. */
  const [day, setDay] = useState(today);
  const [filters, setFilters] = useState(NO_FILTERS);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [help, setHelp] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const notify = (next: Notice) => {
    setNotice(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setNotice(null), 8000);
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
        if (!result.ok) notify({ message: result.message });
        else if (success) notify(typeof success === "string" ? { message: success } : success);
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

  /** Cambia de día una publicación o la fecha límite de una tarea; null la deja sin fecha. */
  const onMove = (kind: "post" | "task", id: string, date: string | null) => {
    if (kind === "task") {
      const task = data.tasks.find((t) => t.id === id);
      if (!task || task.dueOn === date) return;
      const move = (to: string | null, success?: Notice) =>
        void mutate(patchTask(id, { dueOn: to }), () => setTaskDue(id, to), success);
      return move(date, {
        message: date ? `La tarea quedó para el ${shortDate(date)}.` : "La tarea quedó sin fecha.",
        undo: () => move(task.dueOn),
      });
    }
    const post = data.posts.find((p) => p.id === id);
    if (!post || post.scheduledOn === date) return;
    if (date === null && effectiveStatus(post) === "publicado")
      return notify({ message: `${postName(post)} ya se publicó: conserva su fecha.` });
    const move = (to: string | null, success?: Notice) =>
      void mutate(
        patchPost(id, () => ({ scheduledOn: to })),
        () => movePost(id, to),
        success,
      );
    move(date, {
      message: date ? `${postName(post)} pasó al ${shortDate(date)}.` : `${postName(post)} quedó sin fecha.`,
      undo: () => move(post.scheduledOn),
    });
  };

  const month = day.slice(0, 7);
  const words = fold(query).split(/\s+/).filter(Boolean);
  const matches = (p: ContentPost) => {
    const text = fold([postName(p), p.code, p.title, p.pillar, p.pain, p.detail, p.cta].filter(Boolean).join(" "));
    return (
      (!filters.type || p.type === filters.type) &&
      (!filters.pillar || p.pillar === filters.pillar) &&
      (!filters.network || p.networks.some((n) => n.network === filters.network)) &&
      words.every((word) => text.includes(word))
    );
  };
  const matching = data.posts.filter(matches);
  const activeFilters = Object.values(filters).filter(Boolean).length;
  const pillars = [...new Set(data.posts.flatMap((p) => p.pillar ?? []))].sort();
  const openTasks = data.tasks.filter((t) => !t.done).length;

  const cells = view === "semana" ? weekOf(day) : monthGrid(month);
  const dates = cells.filter((d) => d !== null);
  const hidden = hiddenKinds.split(",");
  const specials = specialDaysIn(dates).filter((d) => !hidden.includes(d.kind));
  const content = (date: string): DayContent => ({
    posts: matching.filter((p) => p.scheduledOn === date).sort(byDate),
    tasks: data.tasks.filter((t) => !t.done && t.dueOn === date),
    specials: specials.filter((d) => d.date === date),
  });

  const go = (step: 1 | -1) => {
    if (view === "semana") return setDay(addDays(day, step * 7));
    const next = shiftMonth(month, step);
    setDay(next === today.slice(0, 7) ? today : `${next}-01`);
  };
  const open = (id: string) => setSheet({ kind: "post", id });
  const create = (date: string | null, type: PostType = "video") => setSheet({ kind: "new", date, type });
  const sheetPost = sheet?.kind === "post" ? data.posts.find((p) => p.id === sheet.id) : undefined;
  const changeView = (next: string) => {
    setQuery("");
    setView(next);
  };

  useShortcuts(shortcuts === "si", {
    n: () => create(null),
    h: () => setDay(today),
    j: () => go(1),
    k: () => go(-1),
    m: () => changeView("mes"),
    s: () => changeView("semana"),
    l: () => changeView("lista"),
    t: () => changeView("tablero"),
    "/": () => search.current?.focus(),
    "?": () => setHelp(true),
  });

  const searching = words.length > 0;
  // El tablero necesita todo el ancho: el panel pasa abajo, nunca desaparece.
  const beside = panel === "si" && (view !== "tablero" || searching);
  const period = view === "semana" ? "semana" : "mes";

  return (
    <div className="font-body">
      <header className="flex flex-wrap items-center justify-between gap-4">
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
        <button type="button" onClick={() => create(null)} className={buttonVariants({ variant: "signal", className: "h-11" })}>
          <Plus size={14} aria-hidden="true" />
          Nueva publicación
        </button>
      </header>

      <Overview summary={summarize(data.posts)} today={today} onOpen={open} />

      <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-3">
        <div className="flex w-full items-center sm:w-auto">
          <button type="button" aria-label={`${period === "mes" ? "Mes" : "Semana"} anterior`} onClick={() => go(-1)} className={ICON}>
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button type="button" aria-label={`${period === "mes" ? "Mes" : "Semana"} siguiente`} onClick={() => go(1)} className={ICON}>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
          <h2 aria-live="polite" className="px-2 text-lg font-semibold leading-tight text-ink first-letter:uppercase">
            {view === "semana" ? weekLabel(day) : monthLabel(month)}
          </h2>
          <button
            type="button"
            onClick={() => setDay(today)}
            className={buttonVariants({ variant: "outline", size: "sm", className: "ml-auto h-11 sm:ml-1 lg:h-8" })}
          >
            Hoy
          </button>
        </div>
        <div className="flex w-full sm:w-auto xl:ml-auto" role="group" aria-label="Vista">
          {VIEWS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={view === id}
              onClick={() => changeView(id)}
              className={cn(
                "-ml-px h-11 flex-1 border px-3 text-sm first:ml-0 sm:flex-none lg:h-10",
                view === id
                  ? "relative border-ink bg-ink text-paper"
                  : "border-line-focus text-ink-muted hover:bg-surface-elevated hover:text-ink",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex w-full items-center gap-1 sm:w-auto">
          <label className="relative min-w-0 flex-1 sm:w-44 sm:flex-none">
            <span className="sr-only">Buscar publicaciones</span>
            <Search size={14} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              ref={search}
              type="search"
              placeholder="Buscar"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Escape") return;
                setQuery("");
                event.currentTarget.blur();
              }}
              className={cn(FILTER, "w-full pl-8 sm:w-full")}
            />
          </label>
          <button
            type="button"
            aria-expanded={showFilters === "si"}
            aria-controls="filtros"
            onClick={() => setShowFilters(showFilters === "si" ? "no" : "si")}
            className="flex h-11 flex-none items-center gap-2 px-3 text-sm text-ink-muted hover:bg-surface-elevated hover:text-ink lg:h-10"
          >
            <SlidersHorizontal size={15} aria-hidden="true" />
            Filtros
            {activeFilters > 0 && (
              <span className="bg-signal px-1.5 text-xs font-semibold text-signal-ink">
                {activeFilters}
                <span className="sr-only"> activos</span>
              </span>
            )}
          </button>
          <button
            type="button"
            aria-pressed={panel === "si"}
            aria-label="Panel del día y tareas al lado"
            title="Panel al lado"
            onClick={() => setPanel(panel === "si" ? "no" : "si")}
            className={cn(ICON, "hidden xl:grid", panel === "si" && "text-ink")}
          >
            <PanelRight size={17} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Atajos de teclado"
            title="Atajos de teclado"
            onClick={() => setHelp(true)}
            className={cn(ICON, "hidden lg:grid")}
          >
            <Keyboard size={17} aria-hidden="true" />
          </button>
        </div>
      </div>

      {showFilters === "si" && (
        <div id="filtros" className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-3 border border-line p-3">
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <select
              aria-label="Filtrar por tipo"
              value={filters.type}
              onChange={(event) => setFilters({ ...filters, type: event.target.value })}
              className={FILTER}
            >
              <option value="">Todos los tipos</option>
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
              className={cn(FILTER, "sm:max-w-52")}
            >
              <option value="">Todos los pilares</option>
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
              <option value="">Todas las redes</option>
              {NETWORKS.map((network) => (
                <option key={network} value={network}>
                  {NETWORK_LABELS[network]}
                </option>
              ))}
            </select>
          </div>
          <fieldset className="flex flex-wrap items-center gap-x-4">
            <legend className="sr-only">Fechas especiales que se muestran</legend>
            {DAY_KINDS.map((kind) => (
              <label key={kind} className="flex min-h-11 items-center gap-2 text-sm text-ink lg:min-h-8">
                <input
                  type="checkbox"
                  checked={!hidden.includes(kind)}
                  onChange={(event) =>
                    setHiddenKinds(
                      DAY_KINDS.filter((k) => (k === kind ? !event.target.checked : hidden.includes(k))).join(","),
                    )
                  }
                  className="h-4 w-4 accent-[var(--signal)]"
                />
                <span className={cn("border-l-2 pl-1.5", DAY_MARK[kind])}>{DAY_KIND_LABELS[kind]}</span>
              </label>
            ))}
          </fieldset>
        </div>
      )}
      {activeFilters > 0 && (
        <p className="mt-3 text-sm text-ink-muted">
          Hay publicaciones ocultas por los filtros.{" "}
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="tap text-ink underline underline-offset-4 hover:text-signal"
          >
            Quitar filtros
          </button>
        </p>
      )}

      <div className={cn("mt-4 grid items-start gap-6", beside && "xl:grid-cols-[minmax(0,1fr)_19rem] xl:grid-rows-[auto_1fr] xl:gap-x-5")}>
        <div className="min-w-0">
          {searching ? (
            <SearchResults posts={matching} today={today} onOpen={open} />
          ) : view === "tablero" ? (
            <BoardView
              posts={matching.filter((p) => !p.scheduledOn || p.scheduledOn.startsWith(month))}
              today={today}
              onOpen={open}
              onStatus={onStatus}
            />
          ) : (
            <>
              <p className="mb-2 text-sm text-ink-muted">{monthTheme(month)}</p>
              {view === "lista" ? (
                <ListView dates={dates} content={content} today={today} onOpen={open} onDay={setDay} />
              ) : (
                <CalendarGrid
                  cells={cells}
                  content={content}
                  day={day}
                  today={today}
                  roomy={view === "semana"}
                  onDay={setDay}
                  onOpen={open}
                  onCreate={create}
                  onMove={onMove}
                />
              )}
            </>
          )}
        </div>
        <aside
          aria-label="Día, pendientes y tareas"
          className={cn("grid min-w-0 items-start gap-4", beside ? "md:max-xl:grid-cols-3 xl:row-span-2" : "md:grid-cols-3")}
        >
          <DayPanel
            day={day}
            today={today}
            content={content(day)}
            mutate={mutate}
            onOpen={open}
            onCreate={create}
          />
          <div className="grid min-w-0 gap-4">
            <PendingPosts posts={matching} today={today} onOpen={open} onMove={onMove} />
          </div>
          <TasksPanel tasks={data.tasks} posts={data.posts} mutate={mutate} />
        </aside>
        <div className="min-w-0">
          <StoryWeeks
            weeks={data.storyWeeks}
            posts={data.posts}
            month={month}
            mutate={mutate}
            onOpen={open}
            onCreate={() => create(null, "historia")}
          />
          <GuideEditor guide={data.guide} mutate={mutate} />
        </div>
      </div>

      {sheet && (sheet.kind === "new" || sheetPost) && (
        <PostSheet
          key={sheet.kind === "post" ? sheet.id : "nueva"}
          post={sheetPost ?? null}
          date={sheet.kind === "new" ? sheet.date : null}
          type={sheet.kind === "new" ? sheet.type : "video"}
          posts={data.posts}
          tasks={sheetPost ? data.tasks.filter((t) => t.postId === sheetPost.id) : []}
          today={today}
          notice={notice?.message ?? null}
          mutate={mutate}
          onStatus={onStatus}
          onClose={() => setSheet(null)}
        />
      )}
      {help && (
        <ShortcutsDialog
          enabled={shortcuts === "si"}
          onEnabled={(on) => setShortcuts(on ? "si" : "no")}
          onClose={() => setHelp(false)}
        />
      )}
      {notice && !sheet && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-4 z-50 mx-auto flex max-w-lg items-center justify-between gap-4 bg-ink px-4 py-3 text-sm text-paper"
        >
          {notice.message}
          {notice.undo && (
            <button
              type="button"
              onClick={() => {
                notice.undo?.();
                setNotice(null);
              }}
              className="tap flex-none font-semibold underline underline-offset-4"
            >
              Deshacer
            </button>
          )}
        </div>
      )}
    </div>
  );
}
