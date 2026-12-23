import { useEffect, useRef, useState } from "react";
import { deletePost, getVideoUrl, savePost, setNetworkPublished } from "@/actions/content";
import { dueLabel, longDate, nextCode, postName } from "@/lib/content/rules";
import {
  DEFAULT_NETWORKS,
  NETWORKS,
  NETWORK_LABELS,
  POST_TYPES,
  TYPE_LABELS,
  type ContentPost,
  type ContentTask,
  type Network,
  type PostType,
} from "@/lib/content/types";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { StatusSelect, type SetStatus } from "./status-select";
import { TaskForm, TaskList } from "./tasks-panel";
import { FIELD, LABEL, patchPost, type Mutate } from "./ui";

type Draft = {
  code: string;
  type: PostType;
  title: string;
  scheduledOn: string | null;
  scheduleNote: string;
  pillar: string;
  pain: string;
  detail: string;
  cta: string;
  networks: Network[];
};

const publishedLabel = (iso: string) =>
  new Intl.DateTimeFormat("es-CO", { dateStyle: "medium", timeStyle: "short", timeZone: "America/Bogota" }).format(
    new Date(iso),
  );

function initialDraft(post: ContentPost | null, date: string | null, type: PostType, posts: ContentPost[]): Draft {
  return {
    code: post?.code ?? nextCode(type, posts.map((p) => p.code)),
    type: post?.type ?? type,
    title: post?.title ?? "",
    scheduledOn: post ? post.scheduledOn : date,
    scheduleNote: post?.scheduleNote ?? "",
    pillar: post?.pillar ?? "",
    pain: post?.pain ?? "",
    detail: post?.detail ?? "",
    cta: post?.cta ?? "",
    networks: post?.networks.map((n) => n.network) ?? DEFAULT_NETWORKS[type],
  };
}

function VideoPlayer({ post }: { post: ContentPost }) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  if (url)
    return (
      <video
        src={url}
        controls
        autoPlay
        playsInline
        aria-label={`Video terminado: ${post.title}`}
        className="max-h-[55dvh] w-full bg-surface"
      />
    );
  return (
    <div>
      <button
        type="button"
        disabled={loading}
        onClick={async () => {
          setLoading(true);
          setMessage(null);
          const result = await getVideoUrl(post.id).catch(() => ({ message: "Sin conexión. Intenta de nuevo." }));
          setLoading(false);
          if ("url" in result) setUrl(result.url);
          else setMessage(result.message);
        }}
        className={buttonVariants({ variant: "outline" })}
      >
        {loading ? "Abriendo…" : "Ver video"}
      </button>
      {message && (
        <p role="alert" className="mt-2 text-sm text-ink">
          {message}
        </p>
      )}
    </div>
  );
}

export function PostSheet({
  post,
  date,
  type: newType,
  posts,
  tasks,
  today,
  notice,
  mutate,
  onStatus,
  onClose,
}: {
  /** null = publicación nueva */
  post: ContentPost | null;
  date: string | null;
  /** Tipo con el que empieza una publicación nueva. */
  type: PostType;
  posts: ContentPost[];
  tasks: ContentTask[];
  today: string;
  notice: string | null;
  mutate: Mutate;
  onStatus: SetStatus;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [initial] = useState(() => initialDraft(post, date, newType, posts));
  const [draft, setDraft] = useState(initial);
  const [busy, setBusy] = useState(false);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));
  const [more, setMore] = useState(newType === "historia");
  const codes = posts.map((p) => p.code);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  const tryClose = () => {
    if (!dirty || window.confirm("Hay cambios sin guardar. ¿Cerrar y perderlos?")) onClose();
  };

  const remove = (target: ContentPost) => {
    const extra = [
      tasks.length > 0 && (tasks.length === 1 ? "1 tarea" : `${tasks.length} tareas`),
      target.hasVideo && "su copia del video",
    ].filter(Boolean);
    const detail = extra.length ? `\n\nTambién se elimina: ${extra.join(" y ")}.` : "";
    if (!window.confirm(`¿Eliminar "${target.title}"?${detail}\n\nNo se puede deshacer.`)) return;
    onClose();
    void mutate(
      (d) => ({
        ...d,
        posts: d.posts.filter((p) => p.id !== target.id),
        tasks: d.tasks.filter((t) => t.postId !== target.id),
      }),
      () => deletePost(target.id),
      "Publicación eliminada.",
    );
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="ficha-titulo"
      onCancel={(event) => {
        event.preventDefault();
        tryClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) tryClose();
      }}
      className="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-xl border-l border-line-focus bg-paper p-0 font-body text-ink backdrop:bg-black/70"
    >
      <div className="min-h-full px-5 pb-24 pt-5 sm:px-7">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-ink-muted">{post ? postName(post) : "Publicación nueva"}</p>
          <button type="button" onClick={tryClose} className={buttonVariants({ variant: "ghost" })}>
            Cerrar
          </button>
        </div>
        <h2 id="ficha-titulo" className="mt-2 text-2xl font-semibold leading-tight text-ink [overflow-wrap:anywhere]">
          {post?.title ?? "Nueva publicación"}
        </h2>
        {post && (
          <p className="mt-2 text-sm text-ink-muted">
            {post.scheduledOn
              ? [longDate(post.scheduledOn), dueLabel(post, today)].filter(Boolean).join(", ")
              : "Sin fecha"}
          </p>
        )}

        {post && (
          <div className="mt-6 space-y-6 border-b border-line pb-6">
            {post.hasVideo && <VideoPlayer post={post} />}
            <div>
              <p className="mb-1.5 text-sm text-ink-muted">Estado</p>
              <StatusSelect post={post} onChange={onStatus} className="w-full" />
            </div>
            <div>
              <p className="mb-1.5 text-sm text-ink-muted">Marca dónde ya se publicó</p>
              <div className="flex flex-wrap gap-2">
                {post.networks.map(({ network, publishedAt }) => (
                  <button
                    key={network}
                    type="button"
                    aria-pressed={publishedAt !== null}
                    onClick={() => {
                      const next = publishedAt ? null : new Date().toISOString();
                      void mutate(
                        patchPost(post.id, (p) => ({
                          networks: p.networks.map((n) => (n.network === network ? { ...n, publishedAt: next } : n)),
                        })),
                        () => setNetworkPublished(post.id, network, next !== null),
                      );
                    }}
                    className={cn(
                      "min-h-11 border px-3 py-1.5 text-left text-sm text-ink",
                      publishedAt ? "border-emerald bg-emerald-dim" : "border-line-focus hover:border-ink",
                    )}
                  >
                    {publishedAt && <span aria-hidden="true">✓ </span>}
                    {NETWORK_LABELS[network]}
                    {publishedAt && <span className="block text-xs text-ink-muted">{publishedLabel(publishedAt)}</span>}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className="text-sm text-ink-muted">Tareas</p>
              <TaskList tasks={tasks} mutate={mutate} />
              <TaskForm postId={post.id} mutate={mutate} />
            </div>
          </div>
        )}

        <form
          className="mt-6 grid grid-cols-2 gap-4"
          // Un campo obligatorio plegado no se puede enfocar: se despliega.
          onInvalidCapture={() => setMore(true)}
          onSubmit={async (event) => {
            event.preventDefault();
            setBusy(true);
            const saved = await mutate(
              null,
              () => savePost(post?.id ?? null, draft),
              post ? "Cambios guardados." : "Publicación creada.",
            );
            setBusy(false);
            if (saved) onClose();
          }}
        >
          <label className={cn(LABEL, "col-span-2")}>
            Título o gancho
            <textarea
              required
              rows={2}
              maxLength={300}
              value={draft.title}
              onChange={(event) => set({ title: event.target.value })}
              className={FIELD}
            />
          </label>
          <label className={LABEL}>
            Tipo
            <select
              value={draft.type}
              onChange={(event) => {
                const type = event.target.value as PostType;
                // El texto de una historia va en "Contenido": se deja a la vista.
                if (type === "historia") setMore(true);
                set(post ? { type } : { type, networks: DEFAULT_NETWORKS[type], code: nextCode(type, codes) });
              }}
              className={FIELD}
            >
              {POST_TYPES.map((type) => (
                <option key={type} value={type}>
                  {TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            Fecha
            <input
              type="date"
              value={draft.scheduledOn ?? ""}
              onChange={(event) => set({ scheduledOn: event.target.value || null })}
              className={FIELD}
            />
          </label>
          <fieldset className="col-span-2">
            <legend className="text-sm text-ink-muted">Redes donde sale</legend>
            <div className="mt-1 flex flex-wrap gap-x-5">
              {NETWORKS.map((network) => (
                <label key={network} className="flex min-h-11 items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={draft.networks.includes(network)}
                    onChange={(event) => {
                      const { checked } = event.target;
                      set({ networks: NETWORKS.filter((n) => (n === network ? checked : draft.networks.includes(n))) });
                    }}
                    className="h-4 w-4 accent-[var(--signal)]"
                  />
                  {NETWORK_LABELS[network]}
                </label>
              ))}
            </div>
          </fieldset>
          <details
            open={post !== null || more}
            onToggle={(event) => post === null && setMore(event.currentTarget.open)}
            className="col-span-2"
          >
            <summary className={cn("cursor-pointer py-2 text-sm text-ink-muted hover:text-ink", post && "hidden")}>
              Más detalles: horario, pilar, contenido y código
            </summary>
            <div className={cn("grid grid-cols-2 gap-4", !post && "pt-3")}>
              <label className={LABEL}>
                Horario
                <input
                  value={draft.scheduleNote}
                  maxLength={200}
                  placeholder="Instagram 10:00"
                  onChange={(event) => set({ scheduleNote: event.target.value })}
                  className={FIELD}
                />
              </label>
              <label className={LABEL}>
                Código
                <input
                  required
                  maxLength={12}
                  value={draft.code}
                  onChange={(event) => set({ code: event.target.value })}
                  className={FIELD}
                />
              </label>
              <label className={cn(LABEL, "col-span-2")}>
                Pilar
                <input
                  list="pilares"
                  maxLength={100}
                  value={draft.pillar}
                  onChange={(event) => set({ pillar: event.target.value })}
                  className={FIELD}
                />
                <datalist id="pilares">
                  {[...new Set(posts.flatMap((p) => p.pillar ?? []))].sort().map((pillar) => (
                    <option key={pillar} value={pillar} />
                  ))}
                </datalist>
              </label>
              <label className={cn(LABEL, "col-span-2")}>
                Dolor que ataca
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={draft.pain}
                  onChange={(event) => set({ pain: event.target.value })}
                  className={FIELD}
                />
              </label>
              <label className={cn(LABEL, "col-span-2")}>
                Contenido
                <textarea
                  rows={4}
                  maxLength={5000}
                  value={draft.detail}
                  onChange={(event) => set({ detail: event.target.value })}
                  className={FIELD}
                />
              </label>
              <label className={cn(LABEL, "col-span-2")}>
                Llamado a la acción
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={draft.cta}
                  onChange={(event) => set({ cta: event.target.value })}
                  className={FIELD}
                />
              </label>
            </div>
          </details>
          {post?.projectFolder && (
            <p className="col-span-2 text-xs text-ink-muted [overflow-wrap:anywhere]">
              Carpeta del proyecto: {post.projectFolder}
            </p>
          )}
          <div className="col-span-2 flex flex-wrap items-center gap-2 border-t border-line pt-5">
            <button type="submit" disabled={busy || (post !== null && !dirty)} className={buttonVariants()}>
              {busy ? "Guardando…" : post ? "Guardar cambios" : "Crear publicación"}
            </button>
            {post && (
              <button
                type="button"
                onClick={() => remove(post)}
                className={buttonVariants({ variant: "ghost", className: "ml-auto" })}
              >
                Eliminar
              </button>
            )}
          </div>
        </form>
      </div>
      {notice && (
        <p role="status" className="sticky bottom-4 mx-5 bg-ink px-4 py-3 text-sm text-paper">
          {notice}
        </p>
      )}
    </dialog>
  );
}
