import { useState } from "react";
import { byDate, dueLabel, effectiveStatus, postName, shortDate } from "@/lib/content/rules";
import { POST_STATUSES, STATUS_LABELS, type ContentPost, type PostStatus } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { LateMark, StatusMark } from "./post-card";
import { StatusSelect, type SetStatus } from "./status-select";
import { STATUS_DOT } from "./ui";

export function BoardView({
  posts,
  today,
  onOpen,
  onStatus,
}: {
  posts: ContentPost[];
  today: string;
  onOpen: (id: string) => void;
  onStatus: SetStatus;
}) {
  const [over, setOver] = useState<PostStatus | null>(null);
  const [tab, setTab] = useState<PostStatus>("pendiente");
  const columns = POST_STATUSES.map((status) => ({
    status,
    items: posts.filter((p) => effectiveStatus(p) === status).sort(byDate),
  }));

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2 lg:hidden" role="group" aria-label="Estado que se muestra">
        {columns.map(({ status, items }) => (
          <button
            key={status}
            type="button"
            aria-pressed={tab === status}
            onClick={() => setTab(status)}
            className={cn(
              "h-11 border px-3 text-sm",
              tab === status ? "border-ink bg-ink text-paper" : "border-line-focus text-ink-muted",
            )}
          >
            {STATUS_LABELS[status]} {items.length}
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-5 lg:gap-3">
        {columns.map(({ status, items }) => (
          <section
            key={status}
            aria-label={STATUS_LABELS[status]}
            onDragOver={(event) => {
              event.preventDefault();
              setOver(status);
            }}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(null);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setOver(null);
              const post = posts.find((p) => p.id === event.dataTransfer.getData("text/plain"));
              if (post && effectiveStatus(post) !== status) onStatus(post, status, post.stage);
            }}
            className={cn(
              "min-w-0 lg:block lg:min-h-80",
              tab === status ? "block" : "hidden",
              over === status && "bg-signal-dim outline-1 outline-signal",
            )}
          >
            <h3 className="hidden items-center gap-2 border-b border-line-focus pb-2 text-sm font-semibold text-ink lg:flex">
              <span aria-hidden="true" className={cn("h-2 w-2", STATUS_DOT[status])} />
              {STATUS_LABELS[status]}
              <span className="ml-auto font-mono text-xs font-normal text-ink-muted">{items.length}</span>
            </h3>
            <ul className="space-y-2 lg:pt-3">
              {items.map((post) => (
                <li
                  key={post.id}
                  draggable
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", post.id);
                    event.dataTransfer.effectAllowed = "move";
                  }}
                  className={cn(
                    "border p-3 lg:cursor-grab",
                    post.type === "carrusel" ? "border-dashed border-line-focus" : "border-line-focus bg-surface-elevated",
                  )}
                >
                  <p className="flex flex-wrap items-center justify-between gap-1 text-xs text-ink-muted">
                    {postName(post)}
                    <LateMark post={post} today={today} />
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpen(post.id)}
                    className="my-2 block w-full text-left text-sm font-medium leading-snug text-ink underline-offset-4 [overflow-wrap:anywhere] hover:underline"
                  >
                    {post.title}
                  </button>
                  <p className="mb-2 text-xs text-ink-muted">
                    {post.scheduledOn
                      ? [shortDate(post.scheduledOn), dueLabel(post, today)].filter(Boolean).join(", ")
                      : "Sin fecha"}
                  </p>
                  {post.networks.some((n) => n.publishedAt) && status !== "publicado" && (
                    <div className="mb-2">
                      <StatusMark post={post} />
                    </div>
                  )}
                  <StatusSelect post={post} onChange={onStatus} className="w-full" />
                </li>
              ))}
              {items.length === 0 && <li className="py-3 text-sm text-ink-muted">Nada aquí.</li>}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
