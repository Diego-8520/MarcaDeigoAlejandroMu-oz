import { Fragment, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

const LINES = ["Diego", "Alejandro", "Muñoz"];

/** Retraso por carácter del nacimiento del nombre (sincronizado con globals.css). */
export const BIRTH_CHAR_STEP_MS = 38;
/** Caracteres del nombre: el cursor aterriza después del último. */
export const BIRTH_CHAR_COUNT = LINES.join("").length;

const charStyle = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * Nombre del hero que "nace" letra a letra desde su máscara mientras el
 * titular se ensancha; el cursor lima aterriza al final (SplitChars +
 * WidthBreath + CursorTurn del video-kit). Animación en CSS: sin JS o con
 * movimiento reducido el nombre se pinta tal cual.
 */
export function HeroName({ className }: { className?: string }) {
  let i = 0;
  return (
    <span className={cn("display display-xl birth-name block", className)}>
      {LINES.map((word, line) => (
        <Fragment key={word}>
          {line > 0 && " "}
          <span className="birth-line block">
            {/* Una máscara por palabra (overflow, recortado en la GPU) y no por letra. */}
            <span className="birth-word">
              {Array.from(word).map((ch) => {
                const k = i++;
                return (
                  <span key={k} className="birth-char" style={charStyle(k)}>
                    {ch}
                  </span>
                );
              })}
            </span>
            {line === LINES.length - 1 && (
              // El punto final es el cursor del logo D·Cursor: aterriza y parpadea.
              <span aria-hidden="true" data-birth-origin="" className="brand-cursor brand-cursor--land" style={charStyle(i)} />
            )}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
