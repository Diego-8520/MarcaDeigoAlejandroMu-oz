import { effectiveStatus, postName } from "@/lib/content/rules";
import {
  STAGES,
  STAGE_LABELS,
  STATUS_LABELS,
  type ContentPost,
  type PostStatus,
  type Stage,
} from "@/lib/content/types";
import { cn } from "@/lib/utils";

export type SetStatus = (post: ContentPost, status: PostStatus, stage: Stage | null) => void;

/** Un solo control para estado y etapa. */
export function StatusSelect({
  post,
  onChange,
  className,
}: {
  post: ContentPost;
  onChange: SetStatus;
  className?: string;
}) {
  const status = effectiveStatus(post);
  return (
    <select
      aria-label={`Estado de ${postName(post)}`}
      value={status === "en_proceso" ? `en_proceso:${post.stage}` : status}
      onChange={(event) => {
        const [next, stage] = event.target.value.split(":") as [PostStatus, Stage?];
        onChange(post, next, stage ?? null);
      }}
      className={cn(
        "border border-line-focus bg-surface px-2 py-2 font-body text-base text-ink outline-none focus:border-signal lg:text-sm",
        className,
      )}
    >
      <option value="pendiente">{STATUS_LABELS.pendiente}</option>
      {STAGES.map((stage) => (
        <option key={stage} value={`en_proceso:${stage}`}>
          {STATUS_LABELS.en_proceso}: {STAGE_LABELS[stage]}
        </option>
      ))}
      <option value="realizado">{STATUS_LABELS.realizado}</option>
      <option value="programado">{STATUS_LABELS.programado}</option>
      <option value="publicado">{STATUS_LABELS.publicado}</option>
    </select>
  );
}
