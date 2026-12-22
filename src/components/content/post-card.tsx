import { effectiveStatus, isLate, postName, statusLabel } from "@/lib/content/rules";
import type { ContentPost } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { STATUS_DOT } from "./ui";

export function StatusMark({ post }: { post: ContentPost }) {
  return (
    <span className="flex items-center gap-1.5 text-xs text-ink-muted">
      <span aria-hidden="true" className={cn("h-2 w-2 flex-none", STATUS_DOT[effectiveStatus(post)])} />
      {statusLabel(post)}
    </span>
  );
}

export function LateMark({ post, today }: { post: ContentPost; today: string }) {
  return isLate(post, today) ? <span className="bg-ink px-1.5 text-xs font-semibold text-paper">Tarde</span> : null;
}

/** Tarjeta compacta del mes: se abre con clic o teclado y se arrastra a otro día. */
export function PostCard({
  post,
  today,
  onOpen,
}: {
  post: ContentPost;
  today: string;
  onOpen: (id: string) => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData("text/plain", post.id);
        event.dataTransfer.effectAllowed = "move";
      }}
      onClick={() => onOpen(post.id)}
      onKeyDown={(event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        onOpen(post.id);
      }}
      className={cn(
        "relative w-full cursor-pointer border p-2 text-left transition-colors hover:border-ink",
        post.type === "carrusel" ? "border-dashed border-line-focus bg-paper" : "border-line-focus bg-surface-elevated",
      )}
    >
      <span className="flex items-center justify-between gap-1 text-xs text-ink-muted">
        {postName(post)}
        <LateMark post={post} today={today} />
      </span>
      <span className="my-1.5 line-clamp-3 text-[13px] font-medium leading-tight text-ink [overflow-wrap:anywhere]">
        {post.title}
      </span>
      <StatusMark post={post} />
    </div>
  );
}
