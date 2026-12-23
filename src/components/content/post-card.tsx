import { CircleDashed, Clapperboard, Images } from "lucide-react";
import { effectiveStatus, isLate, postName, statusLabel } from "@/lib/content/rules";
import { NETWORK_LABELS, type ContentPost, type PostType } from "@/lib/content/types";
import { cn } from "@/lib/utils";
import { STATUS_DOT, STATUS_EDGE, startDrag } from "./ui";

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

const TYPE_ICONS: Record<PostType, typeof Images> = { video: Clapperboard, carrusel: Images, historia: CircleDashed };

/** Tipo y código: el icono distingue cada tipo de un vistazo. */
export function PostKind({ post }: { post: ContentPost }) {
  const Icon = TYPE_ICONS[post.type];
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Icon size={13} aria-hidden="true" className="flex-none" />
      <span className="truncate">{postName(post)}</span>
    </span>
  );
}

/** Tarjeta de una publicación: se abre con clic o teclado y se arrastra a otro día. */
export function PostCard({
  post,
  today,
  onOpen,
  detailed = false,
}: {
  post: ContentPost;
  today: string;
  onOpen: (id: string) => void;
  /** Con redes y sin recortar tanto el título: semana, lista y panel. */
  detailed?: boolean;
}) {
  return (
    <button
      type="button"
      draggable
      onDragStart={(event) => startDrag(event, "post", post.id)}
      onClick={() => onOpen(post.id)}
      className={cn(
        "relative block w-full cursor-pointer border border-l-2 border-line bg-surface-elevated text-left transition-colors hover:border-line-focus hover:bg-surface-highlight",
        STATUS_EDGE[effectiveStatus(post)],
        detailed ? "p-2" : "p-1.5",
      )}
    >
      <span className="flex flex-wrap items-center justify-between gap-1 text-xs text-ink-muted">
        <PostKind post={post} />
        <LateMark post={post} today={today} />
      </span>
      <span
        className={cn(
          "font-medium leading-tight text-ink [overflow-wrap:anywhere]",
          detailed ? "my-1.5 line-clamp-4 text-sm" : "my-1 line-clamp-2 text-[13px]",
        )}
      >
        {post.title}
      </span>
      <StatusMark post={post} />
      {detailed && post.networks.length > 0 && (
        <span className="mt-1.5 block text-xs text-ink-muted">
          {post.networks.map((n) => `${NETWORK_LABELS[n.network]}${n.publishedAt ? " ✓" : ""}`).join(", ")}
        </span>
      )}
    </button>
  );
}
