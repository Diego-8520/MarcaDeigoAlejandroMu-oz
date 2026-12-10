# Franja de palabras clave en el hero (diseño corto)

## Intención
Reforzar la marca en el hero de la home con una franja horizontal de palabras
clave que avanza lentamente, llevada desde el `Marquee` del video-kit (Remotion)
a la web con GSAP.

## Objetivos / no objetivos
- Sí: franja al pie del hero, visible en la primera pantalla, en mono pequeña
  mayúscula, separador = cuadrado lima del cursor D·Cursor.
- Sí: movimiento lento y continuo; con movimiento reducido queda quieta.
- No: competir con el nombre (el H1 sigue siendo protagonista).
- No: aceleración fuerte con el scroll (contradice "lentamente").

## Enfoques considerados
1. **Reutilizar `src/components/motion/marquee.tsx`** (GSAP + respaldo CSS, hoy
   sin uso) añadiéndole una variante mono y un tope de aceleración. — Elegido:
   ya resuelve bucle, respaldo sin JS y movimiento reducido.
2. Componente nuevo solo CSS. — Descartado: duplica lo que ya existe.
3. Dos franjas en sentidos opuestos. — Descartado: más ruido, va contra "lento".

## Diseño
- `Marquee` gana props `variant: "display" | "mono"` (por defecto `display`,
  comportamiento actual intacto), `duration` (segundos por vuelta) y
  `maxBoost` (tope de aceleración por scroll).
- Variante mono: `font-mono text-xs/sm uppercase tracking-[0.08em]`, color
  `text-ink-muted`, padding vertical reducido, separador = cuadrado `bg-signal`
  de ~0.5em en lugar de "/".
- Hero: la franja va dentro de la `<section>` del hero, debajo del contenedor,
  con `border-t border-line`. Duración ~60 s por vuelta, `maxBoost` 1.5.
- Texto accesible: `sr-only` con la lista; la pista visual `aria-hidden`.

## Palabras (decisión mía, corregible)
Páginas web · Automatizaciones · WhatsApp · Sistemas a la medida · Next.js ·
Supabase · Cali, Colombia

## Queda al constructor
Ajuste fino de tamaño/espaciado tras verlo en el navegador.
