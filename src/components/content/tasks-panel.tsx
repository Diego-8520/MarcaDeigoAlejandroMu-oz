import { useState } from "react";
import { X } from "lucide-react";
import { createTask, deleteTask, setTaskDone } from "@/actions/content";
import { byDate, postName } from "@/lib/content/rules";
import type { ContentPost, ContentTask } from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FIELD, type Mutate } from "./ui";

export function TaskList({ tasks, posts, mutate }: { tasks: ContentTask[]; posts?: ContentPost[]; mutate: Mutate }) {
  return (
    <ul>
      {tasks.map((task) => {
        const post = posts?.find((p) => p.id === task.postId);
        return (
          <li key={task.id} className="flex items-start gap-1 border-b border-line">
            <label className="flex min-h-11 flex-1 cursor-pointer items-start gap-3 py-3 text-sm leading-snug">
              <input
                type="checkbox"
                checked={task.done}
                onChange={(event) => {
                  const done = event.target.checked;
                  void mutate(
                    (d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === task.id ? { ...t, done } : t)) }),
                    () => setTaskDone(task.id, done),
                  );
                }}
                className="mt-0.5 h-4 w-4 flex-none accent-[var(--signal)]"
              />
              <span className={cn(task.done ? "text-ink-muted line-through" : "text-ink")}>
                {task.text}
                {post && <span className="mt-0.5 block text-xs text-ink-muted">{postName(post)}</span>}
              </span>
            </label>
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
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mt-3 flex flex-wrap gap-2"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        const saved = await mutate(null, () => createTask(text, postId ?? (target || null)));
        setBusy(false);
        if (saved) setText("");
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
      <button type="submit" disabled={busy} className={buttonVariants({ variant: "outline", className: "h-auto min-h-10" })}>
        Añadir
      </button>
    </form>
  );
}

export function TasksPanel({ tasks, posts, mutate }: { tasks: ContentTask[]; posts: ContentPost[]; mutate: Mutate }) {
  const open = tasks.filter((t) => !t.done);
  const done = tasks.filter((t) => t.done);
  return (
    <section id="tareas" aria-labelledby="tareas-titulo" className="scroll-mt-20 border border-line p-5">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="tareas-titulo" className="text-lg font-semibold text-ink">
          Tareas
        </h2>
        {open.length > 0 && <span className="text-sm text-ink-muted">{open.length} por hacer</span>}
      </div>
      {open.length > 0 ? (
        <TaskList tasks={open} posts={posts} mutate={mutate} />
      ) : (
        <p className="mt-3 text-sm text-ink-muted">No hay tareas por hacer.</p>
      )}
      <TaskForm posts={posts} mutate={mutate} />
      {done.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer py-2 text-sm text-ink-muted hover:text-ink">Hechas ({done.length})</summary>
          <TaskList tasks={done} posts={posts} mutate={mutate} />
        </details>
      )}
    </section>
  );
}
