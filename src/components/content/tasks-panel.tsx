import { useState } from "react";
import { X } from "lucide-react";
import { createTask, deleteTask, moveTasks, setTaskDone, setTaskDue } from "@/actions/content";
import { addDays, byDate, byDone, groupTasks, postName, shortDate, todayInBogota } from "@/lib/content/rules";
import { parseQuickDate } from "@/lib/content/quick-date";
import type { ContentPost, ContentTask } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FIELD, patchTask, startDrag, type Mutate } from "./ui";

const CHIP = "min-h-10 border border-line-focus px-3 text-sm text-ink-muted hover:border-ink hover:text-ink lg:min-h-8";

/** Con año solo si no es el actual. */
const dayLabel = (date: string, today: string) =>
  date.slice(0, 4) === today.slice(0, 4) ? shortDate(date) : `${shortDate(date)} de ${date.slice(0, 4)}`;

/** Fecha límite si está por hacer; fecha en que se cumplió si está hecha. Se toca para cambiarla. */
function TaskDate({ task, mutate }: { task: ContentTask; mutate: Mutate }) {
  const [draft, setDraft] = useState<string | null>(null);
  const today = todayInBogota();
  const value = task.done ? task.doneOn : task.dueOn;
  const late = !task.done && value !== null && value < today;
  const label = task.done
    ? value
      ? `Cumplida el ${dayLabel(value, today)}`
      : "Poner fecha en que se cumplió"
    : value
      ? `Para el ${dayLabel(value, today)}`
      : "Poner fecha límite";

  if (draft === null)
    return (
      <button
        type="button"
        aria-label={`${label}${late ? ", tarde" : ""}. Cambiar fecha de: ${task.text}`}
        onClick={() => setDraft(value ?? today)}
        className="min-h-11 text-left text-xs text-ink-muted underline underline-offset-4 hover:text-ink lg:min-h-8"
      >
        {label}
        {late && <span className="ml-2 inline-block bg-ink px-1.5 font-semibold text-paper">Tarde</span>}
      </button>
    );

  const save = (date: string | null) => {
    setDraft(null);
    if (date === value) return;
    void mutate(patchTask(task.id, task.done ? { doneOn: date } : { dueOn: date }), () =>
      task.done ? setTaskDone(task.id, date) : setTaskDue(task.id, date),
    );
  };
  return (
    <form
      className="flex flex-wrap items-center gap-2 pb-3 pt-1"
      onSubmit={(event) => {
        event.preventDefault();
        save(draft);
      }}
    >
      <input
        type="date"
        autoFocus
        required
        aria-label={task.done ? "Fecha en que se cumplió" : "Fecha límite"}
        max={task.done ? today : undefined}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        className={cn(FIELD, "mt-0 w-auto")}
      />
      <button type="submit" className={buttonVariants({ variant: "outline" })}>
        Guardar
      </button>
      {!task.done &&
        [
          { name: "Hoy", date: today },
          { name: "Mañana", date: addDays(today, 1) },
          { name: "En una semana", date: addDays(today, 7) },
        ].map(({ name, date }) => (
          <button key={name} type="button" onClick={() => save(date)} className={CHIP}>
            {name}
          </button>
        ))}
      {!task.done && value && (
        <button type="button" onClick={() => save(null)} className={buttonVariants({ variant: "ghost" })}>
          Quitar fecha
        </button>
      )}
      <button type="button" onClick={() => setDraft(null)} className={buttonVariants({ variant: "ghost" })}>
        Cancelar
      </button>
    </form>
  );
}

export function TaskList({
  tasks,
  posts,
  mutate,
  onDone,
}: {
  tasks: ContentTask[];
  posts?: ContentPost[];
  mutate: Mutate;
  onDone?: () => void;
}) {
  return (
    <ul>
      {tasks.map((task) => {
        const post = posts?.find((p) => p.id === task.postId);
        return (
          <li
            key={task.id}
            draggable={!task.done}
            onDragStart={(event) => startDrag(event, "task", task.id)}
            className="flex items-start gap-1 border-b border-line"
          >
            <div className="min-w-0 flex-1">
              <label className="flex min-h-8 cursor-pointer items-start gap-3 pt-3 text-sm leading-snug">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={(event) => {
                    const doneOn = event.target.checked ? todayInBogota() : null;
                    void mutate(patchTask(task.id, { done: doneOn !== null, doneOn }), () => setTaskDone(task.id, doneOn), {
                      message: doneOn ? "Tarea cumplida hoy." : "La tarea volvió a quedar por hacer.",
                      undo: () =>
                        void mutate(patchTask(task.id, { done: task.done, doneOn: task.doneOn }), () =>
                          setTaskDone(task.id, task.doneOn),
                        ),
                    });
                    if (doneOn) onDone?.();
                  }}
                  className="mt-0.5 h-4 w-4 flex-none accent-[var(--signal)]"
                />
                <span className={cn(task.done ? "text-ink-muted line-through" : "text-ink")}>
                  {task.text}
                  {post && <span className="mt-0.5 block text-xs text-ink-muted">{postName(post)}</span>}
                </span>
              </label>
              <div className="pl-7">
                <TaskDate key={String(task.done)} task={task} mutate={mutate} />
              </div>
            </div>
            <button
              type="button"
              aria-label={`Eliminar tarea: ${task.text}`}
              onClick={() => {
                if (!window.confirm(`¿Eliminar esta tarea?\n\n${task.text}`)) return;
                void mutate(
                  (d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== task.id) }),
                  () => deleteTask(task.id),
                );
              }}
              className="grid h-11 w-11 flex-none place-items-center text-ink-muted hover:text-ink"
            >
              <X size={14} aria-hidden="true" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** Formulario corto. Con `postId` fijo, la tarea queda ligada a esa publicación. */
export function TaskForm({ posts, postId, mutate }: { posts?: ContentPost[]; postId?: string; mutate: Mutate }) {
  const [text, setText] = useState("");
  const [target, setTarget] = useState("");
  const [dueOn, setDueOn] = useState("");
  /** Texto cuya fecha escrita se descartó a mano. */
  const [ignored, setIgnored] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayInBogota();
  const typed = dueOn || ignored === text ? null : parseQuickDate(text, today);
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const saved = await mutate(null, () =>
          createTask(typed?.text ?? text, postId ?? (target || null), typed?.dueOn ?? (dueOn || null)),
        );
        setBusy(false);
        if (!saved) return;
        setText("");
        setDueOn("");
      }}
    >
      <input
        aria-label="Nueva tarea"
        placeholder="Nueva tarea: editar video mañana"
        required
        maxLength={300}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={cn(FIELD, "mt-0 min-w-0 flex-1 basis-full")}
      />
      <p role="status" className={cn("basis-full text-sm text-ink", !typed && "sr-only")}>
        {typed && (
          <>
            Quedará para el {dayLabel(typed.dueOn, today)}.{" "}
            <button
              type="button"
              onClick={() => setIgnored(text)}
              className="text-ink-muted underline underline-offset-4 hover:text-ink"
            >
              No es una fecha
            </button>
          </>
        )}
      </p>
      <input
        type="date"
        aria-label="Fecha límite de la tarea nueva"
        value={typed?.dueOn ?? dueOn}
        onChange={(event) => {
          setIgnored(text);
          setDueOn(event.target.value);
        }}
        className={cn(FIELD, "mt-0 w-auto min-w-38 flex-1")}
      />
      {posts && (
        <select
          aria-label="Publicación de la tarea"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className={cn(FIELD, "mt-0 w-auto min-w-26 flex-1")}
        >
          <option value="">General</option>
          {[...posts].sort(byDate).map((p) => (
            <option key={p.id} value={p.id}>
              {postName(p)}
            </option>
          ))}
        </select>
      )}
      <button type="submit" disabled={busy} className={buttonVariants({ variant: "outline", className: "h-auto min-h-10" })}>
        Añadir
      </button>
    </form>
  );
}

export function TasksPanel({ tasks, posts, mutate }: { tasks: ContentTask[]; posts: ContentPost[]; mutate: Mutate }) {
  // Se abre al cumplir una tarea, para ver su fecha y poder cambiarla.
  const [showDone, setShowDone] = useState(false);
  const today = todayInBogota();
  const groups = groupTasks(tasks, today);
  const done = tasks.filter((t) => t.done).sort(byDone);
  const total = tasks.length - done.length;

  const moveLate = () => {
    const before = groups.late;
    const ids = before.map((t) => t.id);
    void mutate(
      (d) => ({ ...d, tasks: d.tasks.map((t) => (ids.includes(t.id) ? { ...t, dueOn: today } : t)) }),
      () => moveTasks(ids, today),
      {
        message: ids.length === 1 ? "La tarea pasó a hoy." : `${ids.length} tareas pasaron a hoy.`,
        undo: () => before.forEach((t) => void mutate(patchTask(t.id, { dueOn: t.dueOn }), () => setTaskDue(t.id, t.dueOn))),
      },
    );
  };

  return (
    <section id="tareas" aria-labelledby="tareas-titulo" className="scroll-mt-20 border border-line p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="tareas-titulo" className="font-semibold text-ink">
          Tareas
        </h2>
        {total > 0 && <span className="text-sm text-ink-muted">{total} por hacer</span>}
      </div>
      <TaskForm posts={posts} mutate={mutate} />
      {total === 0 && <p className="mt-4 text-sm text-ink-muted">No hay tareas por hacer.</p>}
      {(
        [
          ["Atrasadas", groups.late],
          ["Hoy", groups.today],
          ["Próximas", groups.next],
          ["Sin fecha", groups.undated],
        ] as const
      ).map(
        ([label, items]) =>
          items.length > 0 && (
            <div key={label} className="mt-5">
              <div className="flex min-h-8 items-center justify-between gap-3 border-b border-line-focus">
                <h3 className="text-sm font-semibold text-ink">
                  {label} <span className="font-normal text-ink-muted">{items.length}</span>
                </h3>
                {items === groups.late && (
                  <button
                    type="button"
                    onClick={moveLate}
                    className="tap text-sm text-ink-muted underline underline-offset-4 hover:text-ink"
                  >
                    {items.length === 1 ? "Pasar a hoy" : "Pasar todas a hoy"}
                  </button>
                )}
              </div>
              <TaskList tasks={items} posts={posts} mutate={mutate} onDone={() => setShowDone(true)} />
            </div>
          ),
      )}
      {done.length > 0 && (
        <details className="mt-4" open={showDone} onToggle={(event) => setShowDone(event.currentTarget.open)}>
          <summary className="cursor-pointer py-2 text-sm text-ink-muted hover:text-ink">Hechas ({done.length})</summary>
          <TaskList tasks={done} posts={posts} mutate={mutate} />
        </details>
      )}
    </section>
  );
}
