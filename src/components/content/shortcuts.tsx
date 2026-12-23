import { useEffect, useRef } from "react";
import { buttonVariants } from "@/components/ui/button";

const HELP: [string, string][] = [
  ["N", "Nueva publicación"],
  ["H", "Ir a hoy"],
  ["J y K", "Siguiente y anterior"],
  ["M, S, L, T", "Ver mes, semana, lista o tablero"],
  ["/", "Buscar"],
  ["?", "Ver estos atajos"],
];

/** Teclas sueltas, como en Notion Calendar. No actúan al escribir ni con una ficha abierta. */
export function useShortcuts(enabled: boolean, actions: Record<string, () => void>) {
  const latest = useRef(actions);
  useEffect(() => {
    latest.current = actions;
  });
  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      if (target.closest("input, textarea, select, [contenteditable]") || document.querySelector("dialog[open]")) return;
      const action = latest.current[event.key.toLowerCase()];
      if (!action) return;
      event.preventDefault();
      action();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [enabled]);
}

export function ShortcutsDialog({
  enabled,
  onEnabled,
  onClose,
}: {
  enabled: boolean;
  onEnabled: (enabled: boolean) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="atajos-titulo"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm border border-line-focus bg-paper p-0 font-body text-ink backdrop:bg-black/70"
    >
      <div className="p-6">
        <h2 id="atajos-titulo" className="text-lg font-semibold">
          Atajos de teclado
        </h2>
        <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
          {HELP.map(([keys, label]) => (
            <div key={keys} className="flex justify-between gap-4 py-2.5">
              <dt className="font-mono text-ink">{keys}</dt>
              <dd className="text-right text-ink-muted">{label}</dd>
            </div>
          ))}
        </dl>
        <label className="mt-4 flex min-h-11 items-center gap-3 text-sm">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => onEnabled(event.target.checked)}
            className="h-4 w-4 accent-[var(--signal)]"
          />
          Usar atajos de teclado
        </label>
        <button type="button" onClick={onClose} className={buttonVariants({ variant: "outline", className: "mt-3" })}>
          Cerrar
        </button>
      </div>
    </dialog>
  );
}
