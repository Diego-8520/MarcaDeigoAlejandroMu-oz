# Franja de palabras clave en el hero — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Franja mono pequeña con palabras clave que avanza lentamente al pie del hero de la home.

**Architecture:** Se extiende el `Marquee` existente (GSAP + respaldo CSS) con una variante `mono`, duración y tope de aceleración configurables; la home lo usa al pie del hero.

**Tech Stack:** Next.js 16, React 19, GSAP 3, Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-09-hero-marquee-design.md`

## Global Constraints
- Variante por defecto (`display`) sin cambios de comportamiento.
- Movimiento reducido: franja quieta (regla CSS existente + `useMotion`).
- Palabras: Páginas web · Automatizaciones · WhatsApp · Sistemas a la medida · Next.js · Supabase · Cali, Colombia.

## Review Focus
- Móvil/táctil: solo animación CSS; debe ir lenta (misma duración que GSAP), no 38 s fijos.
- Sin JS: franja visible y desplazándose con CSS.
- `prefers-reduced-motion`: quieta, legible.
- Lector de pantalla: lista leída una vez (`sr-only`), pista `aria-hidden`.
- El hero en `min-h-[100dvh]`: la franja no debe empujar el contenido fuera de la primera pantalla en móvil.

El proyecto no tiene pruebas de componentes (vitest solo `src/**/*.test.ts`, entorno node): la verificación es visual en el navegador + lint + build de tipos.

---

### Task 1: Variante mono del Marquee

**Files:** Modify `src/components/motion/marquee.tsx`

**Interfaces — Produces:**
`Marquee({ items: string[]; separator?: string; variant?: "display" | "mono"; duration?: number; maxBoost?: number; label?: string })`
- `duration` por defecto 42 (s/vuelta, GSAP) y se pasa al CSS vía `--marquee-duration`.
- `maxBoost` por defecto 7 (actual).
- `label` por defecto "Stack" (texto `sr-only`).
- `mono`: separador cuadrado `bg-signal` (≈0.6em), clases `font-mono text-xs sm:text-sm uppercase tracking-[0.08em] text-ink-muted`, padding `py-3 sm:py-4`.

- [ ] Implementar; en `globals.css` `.marquee-track` usa `animation-duration: var(--marquee-duration, 38s)`.
- [ ] `npm run lint` sin errores nuevos.

### Task 2: Franja en el hero

**Files:** Modify `src/app/(public)/page.tsx`

- [ ] Constante `HERO_KEYWORDS` con las 7 palabras; `<Marquee variant="mono" items={HERO_KEYWORDS} duration={60} maxBoost={1.5} label="Lo que hago" />` dentro de la `<section>` del hero, tras el contenedor, con borde superior `border-line` (relativo, sobre el `DotField`).
- [ ] Verificar en navegador (escritorio y móvil): visible en primera pantalla, lenta, separadores lima.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm test`.
- [ ] Commit `feat(home): franja de palabras clave en el hero`; `graphify update .`.
