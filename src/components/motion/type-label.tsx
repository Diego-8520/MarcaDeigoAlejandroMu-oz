import type { CSSProperties } from "react";

const MAX_TYPED = 32;

/**
 * Rótulo mono que se escribe letra a letra con el cursor lima al entrar en
 * vista (MonoType del kit de video). El texto completo está siempre en el
 * HTML: solo se recorta mientras se escribe. `useRuleDraw` marca
 * `data-drawn`; el resto es CSS (`.type-on` en globals.css).
 */
export function TypeLabel({ children, className }: { children: string; className?: string }) {
  // Se escribe en una sola línea: los rótulos largos no cabrían en móvil y
  // tardarían demasiado, así que se muestran tal cual.
  if (children.length > MAX_TYPED) return <span className={className}>{children}</span>;

  return (
    <span
      className={["type-on", className].filter(Boolean).join(" ")}
      style={{ "--n": children.length } as CSSProperties}
    >
      <span className="type-on__text">{children}</span>
      <span aria-hidden="true" className="type-on__cursor" />
    </span>
  );
}
