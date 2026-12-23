import { useState } from "react";
import { X } from "lucide-react";
import { createTask, deleteTask, setTaskDone, setTaskDue } from "@/actions/content";
import { byDate, byDone, byDue, postName, shortDate, todayInBogota } from "@/lib/content/rules";
import type { ContentPost, ContentTask } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FIELD, LABEL, type Change, type Mutate } from "./ui";

const patchTask =
  (id: string, patch: Partial<ContentTask>): Change =>
  (data) => ({ ...data, tasks: data.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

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
      className="flex flex-wrap items-center gap-2 pb-3"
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
          <li key={task.id} className="flex items-start gap-1 border-b border-line">
            <div className="min-w-0 flex-1">
              <label className="flex min-h-8 cursor-pointer items-start gap-3 pt-3 text-sm leading-snug">
                <input
                  type="checkbox"
                  checked={task.done}
                  onChange={(event) => {
                    const doneOn = event.target.checked ? todayInBogota() : null;
                    void mutate(patchTask(task.id, { done: doneOn !== null, doneOn }), () => setTaskDone(task.id, doneOn));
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
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const saved = await mutate(null, () => createTask(text, postId ?? (target || null), dueOn || null));
        setBusy(false);
        if (!saved) return;
        setText("");
        setDueOn("");
      }}
    >
      <input
        aria-label="Nueva tarea"
        placeholder="Nueva tarea"
        required
        maxLength={300}
        value={text}
        onChange={(event) => setText(event.target.value)}
        className={cn(FIELD, "mt-0 min-w-0 flex-1 basis-48")}
      />
      {posts && (
        <select
          aria-label="Publicación de la tarea"
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          className={cn(FIELD, "mt-0 w-auto")}
        >
          <option value="">General</option>
          {[...posts].sort(byDate).map((p) => (
            <option key={p.id} value={p.id}>
              {postName(p)}
            </option>
          ))}
        </select>
      )}
      <label className={cn(LABEL, "flex items-center gap-2")}>
        Para el
        <input
          type="date"
          value={dueOn}
          onChange={(event) => setDueOn(event.target.value)}
          className={cn(FIELD, "mt-0 w-auto")}
        />
      </label>
      <button type="submit" disabled={busy} className={buttonVariants({ variant: "outline", className: "h-auto min-h-10" })}>
        Añadir
      </button>
    </form>
  );
}

export function TasksPanel({ tasks, posts, mutate }: { tasks: ContentTask[]; posts: ContentPost[]; mutate: Mutate }) {
  // Se abre al cumplir una tarea, para ver su fecha y poder cambiarla.
  const [showDone, setShowDone] = useState(false);
  const open = tasks.filter((t) => !t.done).sort(byDue);
  const done = tasks.filter((t) => t.done).sort(byDone);
  return (
    <section id="tareas" aria-labelledby="tareas-titulo" className="scroll-mt-20 border border-line p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="tareas-titulo" className="text-lg font-semibold text-ink">
          Tareas
        </h2>
        {open.length > 0 && <span className="text-sm text-ink-muted">{open.length} por hacer</span>}
      </div>
      {open.length > 0 ? (
        <TaskList tasks={open} posts={posts} mutate={mutate} onDone={() => setShowDone(true)} />
      ) : (
        <p className="mt-3 text-sm text-ink-muted">No hay tareas por hacer.</p>
      )}
      <TaskForm posts={posts} mutate={mutate} />
      {done.length > 0 && (
        <details className="mt-4" open={showDone} onToggle={(event) => setShowDone(event.currentTarget.open)}>
          <summary className="cursor-pointer py-2 text-sm text-ink-muted hover:text-ink">Hechas ({done.length})</summary>
          <TaskList tasks={done} posts={posts} mutate={mutate} />
        </details>
      )}
    </section>
  );
}
