import { useSyncExternalStore, type DragEvent } from "react";
import type { ContentActionResult } from "@/actions/content";
import type { ContentCalendar, ContentPost, ContentTask, PostStatus, Stage } from "@/lib/content/types";

export type Change = (data: ContentCalendar) => ContentCalendar;
/** Aviso tras guardar. Con `undo`, ofrece deshacer. */
export type Notice = { message: string; undo?: () => void };
/** Aplica el cambio en pantalla al instante, lo guarda y avisa si falla. Devuelve si se guardó. */
export type Mutate = (
  change: Change | null,
  action: () => Promise<ContentActionResult>,
  success?: string | Notice,
) => Promise<boolean>;

export const FIELD =
  "mt-1.5 w-full border border-line-focus bg-surface px-3 py-2 font-body text-base text-ink outline-none focus:border-signal lg:text-sm";
export const LABEL = "block font-body text-sm text-ink-muted";

export const STATUS_DOT: Record<PostStatus, string> = {
  pendiente: "border border-ink-subtle",
  en_proceso: "bg-amber",
  realizado: "bg-ink",
  programado: "bg-signal",
  publicado: "bg-emerald",
};

/** Borde de color de cada estado; el texto siempre lo acompaña. */
export const STATUS_EDGE: Record<PostStatus, string> = {
  pendiente: "border-l-ink-subtle",
  en_proceso: "border-l-amber",
  realizado: "border-l-ink",
  programado: "border-l-signal",
  publicado: "border-l-emerald",
};

/** Lo que se arrastra: una publicación o una tarea. */
type Dragged = { kind: "post" | "task"; id: string };
export function startDrag(event: DragEvent, kind: Dragged["kind"], id: string) {
  event.dataTransfer.setData("text/plain", `${kind}:${id}`);
  event.dataTransfer.effectAllowed = "move";
}
export function readDrag(event: DragEvent): Dragged | null {
  const [kind, id] = event.dataTransfer.getData("text/plain").split(":");
  return id && (kind === "post" || kind === "task") ? { kind, id } : null;
}

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
/** Preferencia recordada en este navegador. Si no se puede guardar, vale hasta recargar. */
const memory = new Map<string, string>();
export function usePreference(name: string, fallback: string): [string, (value: string) => void] {
  const key = `calendario:${name}`;
  const read = () => {
    try {
      return memory.get(key) ?? window.localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const value = useSyncExternalStore(subscribe, read, () => fallback);
  return [
    value,
    (next) => {
      memory.set(key, next);
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Almacenamiento bloqueado: queda en memoria.
      }
      listeners.forEach((listener) => listener());
    },
  ];
}

export const patchTask =
  (id: string, patch: Partial<ContentTask>): Change =>
  (data) => ({ ...data, tasks: data.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) });

export const patchPost =
  (id: string, patch: (post: ContentPost) => Partial<ContentPost>): Change =>
  (data) => ({ ...data, posts: data.posts.map((p) => (p.id === id ? { ...p, ...patch(p) } : p)) });

/** Mismo efecto que `changeStatus` en el servidor, para verlo al instante. */
export function applyStatus(post: ContentPost, status: PostStatus, stage: Stage | null): Partial<ContentPost> {
  if (status === "publicado") {
    const now = new Date().toISOString();
    return { networks: post.networks.map((n) => ({ ...n, publishedAt: n.publishedAt ?? now })) };
  }
  const wasPublished = post.networks.length > 0 && post.networks.every((n) => n.publishedAt);
  return {
    status,
    stage: status === "en_proceso" ? (stage ?? "idea") : null,
    ...(wasPublished && { networks: post.networks.map((n) => ({ ...n, publishedAt: null })) }),
  };
}
