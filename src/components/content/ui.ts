import type { ContentActionResult } from "@/actions/content";
import type { ContentCalendar, ContentPost, PostStatus, Stage } from "@/lib/content/types";

export type Change = (data: ContentCalendar) => ContentCalendar;
/** Aplica el cambio en pantalla al instante, lo guarda y avisa si falla. Devuelve si se guardó. */
export type Mutate = (
  change: Change | null,
  action: () => Promise<ContentActionResult>,
  success?: string,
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
