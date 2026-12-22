import { useState } from "react";
import { saveGuide } from "@/actions/content";
import { buttonVariants } from "@/components/ui/button";
import { FIELD, type Mutate } from "./ui";

/** Reglas, pilares y criterios del plan, como texto editable. */
export function GuideEditor({ guide, mutate }: { guide: string; mutate: Mutate }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <details className="mt-12 border-y border-line">
      <summary className="cursor-pointer py-4 text-lg font-semibold text-ink">Guía de contenido</summary>
      <div className="pb-6">
        {draft === null ? (
          <>
            <button type="button" onClick={() => setDraft(guide)} className={buttonVariants({ variant: "outline", size: "sm" })}>
              Editar guía
            </button>
            <p className="mt-4 max-w-[80ch] whitespace-pre-wrap text-sm leading-relaxed text-ink-muted [overflow-wrap:anywhere]">
              {guide.replace(/\*\*|`/g, "").replace(/^#+ /gm, "").replace(/^\* /gm, "• ") || "La guía está vacía."}
            </p>
          </>
        ) : (
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy(true);
              const saved = await mutate((d) => ({ ...d, guide: draft }), () => saveGuide(draft), "Guía guardada.");
              setBusy(false);
              if (saved) setDraft(null);
            }}
          >
            <textarea
              aria-label="Guía de contenido"
              rows={24}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              className={FIELD}
            />
            <div className="mt-3 flex gap-2">
              <button type="submit" disabled={busy} className={buttonVariants()}>
                Guardar guía
              </button>
              <button type="button" onClick={() => setDraft(null)} className={buttonVariants({ variant: "ghost" })}>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </details>
  );
}
