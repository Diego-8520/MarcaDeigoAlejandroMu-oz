# Servicios animados Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada panel de «Qué puedo hacer por tu negocio» muestra una escena (web, WhatsApp, sistemas) que se transforma con el scroll, con detenerse/deslizar en escritorio y paneles anclados en celular.

**Architecture:** Lógica pura de tramos y curvas en `src/lib/scenes/timeline.ts` (probada con vitest). Cada escena es un módulo TS sin React (`create(root) → { phases, draw(p, time), destroy() }`) que se importa de forma dinámica. `SceneFrame` (cliente) carga la escena cuando se acerca, expone `setProgress(p)` y redibuja solo si está visible. `CapabilitiesPin` calcula el progreso con ScrollTrigger y se lo pasa a cada marco.

**Tech Stack:** Next.js 16 (App Router, leer `node_modules/next/dist/docs/` antes de tocar APIs de Next), React 19, Tailwind 4, GSAP + ScrollTrigger vía `useMotion`/`loadMotion` de `src/components/motion/gsap.ts`, vitest (entorno node, solo `src/**/*.test.ts`).

**Spec:** `docs/superpowers/specs/2026-12-22-servicios-animados-design.md` · Referencia visual y lógica de las escenas: `docs/superpowers/specs/2026-12-22-servicios-animados-preview.html` (funciones `build1`, `build2`, `build3`; portar desde ahí).

## Global Constraints

- Tramos escritorio: quieto 0–0,27 · desliza 0,27–0,35 · quieto 0,35–0,62 · desliza 0,62–0,70 · quieto 0,70–1. Recorrido anclado ≈ 4,6 alturas de pantalla.
- Puentes: «Nuevo mensaje por WhatsApp» (1→2) y «Solicitud #128 → al sistema» (2→3).
- Celular (<1024 px): cada panel anclado ~280svh; escena arriba, número + eyebrow + título debajo; descripción, entregables y CTA fuera del tramo anclado.
- Colores y fuentes del sitio: `--signal`, `--line`, `--paper`, `--ink*`; Archivo / JetBrains Mono / Instrument Serif vía `--font-archivo`, `--font-jetbrains-mono`, `--font-instrument-serif`.
- Contenido de escenas ficticio («Fogón Caleño», clínica genérica, `tunegocio.app/panel`). Nunca clientes reales.
- `prefers-reduced-motion` o sin `js-motion`: escena en estado final, estática; paneles apilados como hoy.
- Escenas con `aria-hidden="true"`. Textos del servicio sin cambios.
- Escenas fuera del JS inicial (import dinámico al acercarse). Sin redibujar fuera de pantalla. Canvas a lo sumo 2× DPR, puntos de fondo en un solo `fill()` por color.
- `draw(p, time)` es función del progreso: el mismo `p` produce el mismo dibujo (salvo el brillo en reposo que depende de `time`). Así el scroll hacia arriba y los saltos funcionan.
- Antes de commit/push de lo visual: mostrar a Diego en navegador y esperar OK.

## Review Focus

- Salto directo (enlace `/#proyectos`, recarga a mitad de página): la escena debe pintar el estado correcto de ese `p` sin pasar por los anteriores → test de pureza en Task 1 (`pinTimeline` en extremos) y verificación en Task 6.
- Scroll hacia arriba: textos escritos (escena 01) y contadores (02, 03) deben retroceder → `draw` derivado solo de `p`; verificación en Task 3–5.
- Redimensionar ventana o girar el celular a mitad del ancla: desplazamientos del track recalculados (`invalidateOnRefresh`) y escenas re-escaladas → verificación en Task 6–7.
- Desmontar antes de que termine el import dinámico (navegación rápida): sin errores ni rAF huérfano → flag `cancelled` en Task 2.
- Movimiento reducido: estado final estático y sin ancla horizontal → verificación en Task 7.

---

### Task 1: Tramos y curvas puras

**Files:**
- Create: `src/lib/scenes/timeline.ts`
- Test: `src/lib/scenes/timeline.test.ts`

**Interfaces:**
- Produces:
  - `clamp(v: number, a?: number, b?: number): number`, `seg(p: number, a: number, b: number): number`, `lerp(a: number, b: number, t: number): number`, `easeOut(t: number): number` (cúbica), `easeInOut(t: number): number` (cúbica).
  - `type Phase = { at: number; label: string }`; `phaseIndex(p: number, phases: readonly Phase[]): number`.
  - `HOLDS: readonly [number, number][]` = `[[0, 0.27], [0.35, 0.62], [0.7, 1]]`.
  - `pinTimeline(s: number): { slide: number; progress: [number, number, number]; bridge: { index: 0 | 1; t: number } | null }` — `slide` es la posición del track en «índices de panel» (0, 1, 2 y valores intermedios con `easeInOut` durante los deslizamientos); `progress[i] = seg(s, HOLDS[i][0], HOLDS[i][1] - 0.02)`; `bridge` solo dentro de un deslizamiento, `t` de 0 a 1.

- [ ] **Step 1: Write the failing test** — `timeline.test.ts` con:
  - `pinTimeline(0)` → `{ slide: 0, progress: [0, 0, 0], bridge: null }`.
  - `pinTimeline(1)` → `slide 2`, `progress [1, 1, 1]`, `bridge null`.
  - `pinTimeline(0.31)` → `bridge.index 0`, `0 < slide < 1`, `progress[0] === 1`, `progress[1] === 0`.
  - `pinTimeline(0.5).slide === 1` y `progress[1]` entre 0 y 1.
  - `pinTimeline(0.66).bridge.index === 1`.
  - Monotonía: para `s` de 0 a 1 en pasos de 0,01, `slide` y cada `progress[i]` nunca bajan.
  - `phaseIndex(0.5, [{at:0},{at:0.3},{at:0.6}])` → 1; `phaseIndex(0, …)` → 0; `phaseIndex(1, …)` → 2.
  - `seg(-1, 0, 1) === 0`, `seg(2, 0, 1) === 1`.
- [ ] **Step 2: Run** `npx vitest run src/lib/scenes/timeline.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3: Implement** las funciones en `timeline.ts`.
- [ ] **Step 4: Run** `npx vitest run src/lib/scenes/timeline.test.ts` → PASS.
- [ ] **Step 5: Commit** `feat(servicios): tramos del ancla y curvas para las escenas`.

### Task 2: Contrato de escena y `SceneFrame`

**Files:**
- Create: `src/components/scenes/types.ts`
- Create: `src/components/scenes/scene-frame.tsx`

**Interfaces:**
- Consumes: `Phase`, `phaseIndex` (Task 1); `motionEnabled` de `@/components/motion/gsap`.
- Produces:
  - `types.ts`: `interface Scene { phases: readonly Phase[]; draw(p: number, time: number): void; destroy(): void }`; `type SceneFactory = (root: HTMLElement, env: SceneEnv) => Scene`; `type SceneEnv = { fonts: { display: string; mono: string; serif: string }; colors: { signal: string; ink: string; muted: string; subtle: string; line: string; paper: string }; compact: boolean }` (`compact` es `false` hasta Task 7); `readSceneEnv(el: Element): SceneEnv` (lee las variables CSS con `getComputedStyle`).
  - `type SceneKind = "web" | "whatsapp" | "sistemas"`; `loadScene(kind: SceneKind): Promise<SceneFactory>` con `import("./web-scene")`, `import("./whatsapp-scene")` e `import("./sistemas-scene")` (cada módulo `export default` su `SceneFactory`).
  - `scene-frame.tsx`: `SceneFrame` con `forwardRef<SceneFrameHandle, { kind: SceneKind; className?: string }>`, donde `SceneFrameHandle = { setProgress(p: number): void }`.

Comportamiento de `SceneFrame`:
- Marco `relative overflow-hidden border border-line` con fondo `radial-gradient` como el preview. Barra superior en mono 11 px: «NN · Etapa» y los puntos de avance (un `<i>` por fase, lima hasta la fase actual). Todo `aria-hidden`.
- Escenario interno de 800×520 px, escalado con `transform: scale(k)` para caber (`k = min(w/800, h/520)`). Se recalcula con `ResizeObserver`.
- Carga la escena con `IntersectionObserver` (`rootMargin: "0px 0px 50% 0px"`). Flag `cancelled`: si se desmonta antes de que resuelva el import, no crea la escena.
- Sin movimiento (`!motionEnabled()`): crea la escena y llama `draw(1, 0)` una sola vez.
- Con movimiento: un bucle rAF que corre solo mientras el marco intersecta el viewport. Redibuja si cambió `p` y, en reposo, a lo sumo cada 33 ms (brillos). `setProgress` guarda `p` y actualiza la etiqueta de fase solo cuando cambia el índice.
- Al desmontar: `destroy()` de la escena, cancelar rAF y desconectar observadores.

- [ ] **Step 1:** Crear `types.ts` y `scene-frame.tsx` con los tres `import()` apuntando a módulos que aún no existen. Para compilar, añadir en cada uno un stub `export default (() => ({ phases: [{ at: 0, label: "…" }], draw() {}, destroy() {} })) satisfies SceneFactory`.
- [ ] **Step 2: Run** `npx tsc --noEmit` → sin errores.
- [ ] **Step 3: Commit** `feat(servicios): marco de escena con carga diferida y progreso`.

### Task 3: Escena 01 · Tu página web (SVG)

**Files:**
- Modify: `src/components/scenes/web-scene.ts` (reemplaza el stub)

**Interfaces:**
- Consumes: `SceneFactory`, `SceneEnv` (Task 2); `seg`, `lerp`, `easeOut`, `easeInOut` (Task 1).
- Produces: `export default createWebScene: SceneFactory`.

Portar `build1` del preview con un SVG `viewBox="0 0 800 520"` dentro de `root`:
- Fases: `Boceto 0`, `Plano .16`, `Código .32`, `En vivo .48`, `Te escriben .64`, `La editas tú .82`.
- Tiempos, coordenadas (`BOX`), textos (Fogón Caleño, platos y precios, avisos «Te encontraron» / «Nuevo mensaje» / «Reserva recibida», edición «Sabor del Pacífico» → «Hoy hay sancocho», «✓ GUARDADO · LO HICISTE TÚ») tal cual el preview.
- Fuentes y colores desde `env`. Los colores del restaurante ficticio quedan fijos. Los IDs de gradientes llevan un sufijo único por instancia.
- `destroy()` vacía `root`.

- [ ] **Step 1:** Implementar portando `build1`.
- [ ] **Step 2:** `npx tsc --noEmit` y `npx eslint src/components/scenes` → limpio.
- [ ] **Step 3: Verificar** con un harness temporal: `src/app/(public)/scene-lab/page.tsx` (sin enlazar, `robots: noindex`, se borra en Task 7; no usar prefijo `_`: en App Router esas carpetas no son rutas) que monta `SceneFrame` web con un `<input type="range">` que llama `setProgress`. En el dev server (puerto 3001), mover el slider de 0→1→0: el título debe volver a «Sabor del Pacífico» al regresar y no debe haber errores en consola.
- [ ] **Step 4: Commit** `feat(servicios): escena de página web`.

### Task 4: Escena 02 · WhatsApp (canvas)

**Files:**
- Modify: `src/components/scenes/whatsapp-scene.ts`

**Interfaces:**
- Consumes: igual que Task 3.
- Produces: `export default createWhatsappScene: SceneFactory`.

Portar `build2`:
- Fases: `Llegan mensajes 0`, `Atiende solo .3`, `Organiza .55`, `Pasa a una persona .82`.
- Canvas de 800×520 lógicos a `min(2, devicePixelRatio)`.
- Puntos de fondo en un solo `beginPath`/`fill()` (con un alfa global por frame) en lugar de un `fillRect` con su propio alfa por punto.
- Ciudades: Bogotá, Medellín, Pasto, Cali y Barranquilla.
- Conversación, nombres de tarjetas, columnas (NUEVAS / EN REVISIÓN / LISTAS) y «Ana, de tu equipo, toma el caso» como en el preview.
- Contador «N SIN RESPONDER» en `#ff6b5a` mientras N > 0.
- Fuentes: `env.fonts.*` ya resueltas en el string de `ctx.font`.

- [ ] **Step 1:** Implementar portando `build2`.
- [ ] **Step 2:** `npx tsc --noEmit`, `npx eslint src/components/scenes` → limpio.
- [ ] **Step 3: Verificar** en `/scene-lab` (añadir el selector de escena): slider 0→1→0. El contador sube, baja a 0 y vuelve a subir al regresar. Las tarjetas regresan al centro.
- [ ] **Step 4: Commit** `feat(servicios): escena de WhatsApp`.

### Task 5: Escena 03 · Sistemas (DOM)

**Files:**
- Modify: `src/components/scenes/sistemas-scene.ts`

**Interfaces:**
- Consumes: igual que Task 3.
- Produces: `export default createSistemasScene: SceneFactory`.

Portar `build3`:
- Fases: `Todo regado 0`, `Se reúne .3`, `Un solo sistema .55`, `Cada quien ve lo suyo .82`.
- 11 piezas (`FILES`) con destinos `row` y `DASH` del preview.
- Cifras 48, $24,6 M, 12 y 312. 12 barras, «STOCK BAJO», 4 filas de pedidos, «VIENDO COMO: BODEGA» y candados en la cifra 2 y en la gráfica, con el texto 20 px sobre el borde inferior.
- Las piezas usan `transform` más `width`/`height`. Nada más cambia el layout por frame.

- [ ] **Step 1:** Implementar portando `build3`.
- [ ] **Step 2:** `npx tsc --noEmit`, `npx eslint src/components/scenes` → limpio.
- [ ] **Step 3: Verificar** en `/scene-lab`: slider 0→1→0. Las cifras cuentan y regresan a 0, y las piezas vuelven a flotar giradas.
- [ ] **Step 4: Commit** `feat(servicios): escena de sistemas`.

### Task 6: Integración en `CapabilitiesPin` (escritorio)

**Files:**
- Modify: `src/components/site/capabilities-pin.tsx`
- Modify: `src/app/(public)/page.tsx` (solo si hace falta pasar `kind` por capacidad: `web` → `"web"`, `whatsapp` → `"whatsapp"`, `sistemas` → `"sistemas"`, mapeado por `cap.id` dentro del pin)

**Interfaces:**
- Consumes: `pinTimeline`, `HOLDS` (Task 1); `SceneFrame`, `SceneFrameHandle`, `SceneKind` (Task 2).

Cambios:
- **Layout del panel (lg):** grid de 12 columnas. `SceneFrame` va en `lg:col-span-7` con alto completo del panel. El texto va en `lg:col-span-5`: número reducido a `clamp(2.6rem,5vw,4.4rem)`, eyebrow, título, descripción, entregables, stack y CTA (sin cambiar textos). El panel pasa de `w-[min(78vw,72rem)]` a `w-[min(84vw,80rem)]` y de alto `68vh` a `72vh`.
- **Animación (dentro de `mm.add("(min-width: 1024px)")`):** reemplaza `gsap.to(track, { x })`. Un proxy `{ s: 0 }` se anima con `gsap.to(proxy, { s: 1, ease: "none", scrollTrigger: { trigger: section, start: "top top", end: () => "+=" + innerHeight * 4.6, pin: true, scrub: 0.8, invalidateOnRefresh: true }, onUpdate })`. En cada actualización:
  - `x = -lerp` entre los `offsetLeft` de los paneles según `slide`, acotado a `track.scrollWidth - innerWidth`.
  - Barra `[data-cap-progress]` con `scaleX(s)`.
  - `frames[i].setProgress(progress[i])`.
  - Puente: los offsets se recalculan en `ScrollTrigger` `refresh`.
- **Puente:** `<div aria-hidden data-cap-bridge>` dentro de la sección (oculto bajo lg). Opacidad `sin(π·t)`. `left` va de 62 % a 22 % del ancho con `easeInOut(t)` y `top` es `50% − 60px·sin(π·t)`. Usa los textos de Global Constraints y el estilo del preview (`.bridge`).

- [ ] **Step 1:** Implementar.
- [ ] **Step 2:** `npx tsc --noEmit`, `npx eslint src/components/site/capabilities-pin.tsx src/components/scenes` y `npx vitest run` → todo limpio.
- [ ] **Step 3: Verificar** en el dev server a 1440×900:
  - Recorrer el ancla hacia abajo y hacia arriba: los paneles se detienen, deslizan, aparecen los puentes y las escenas avanzan y retroceden.
  - Abrir `/#proyectos` y subir hasta servicios: el panel 3 aparece en su estado final.
  - Redimensionar a 1100 px a mitad del ancla: sin saltos raros.
- [ ] **Step 4: Commit** `feat(servicios): escenas en el ancla horizontal con puentes`.

### Task 7: Celular, movimiento reducido, rendimiento y entrega

**Files:**
- Modify: `src/components/site/capabilities-pin.tsx`
- Modify: `src/app/globals.css` (clases del ancla móvil)
- Delete: `src/app/(public)/scene-lab/`

Cambios:
- **Celular (<1024 px, con `js-motion` y sin movimiento reducido):**
  - Cada `article` lleva un envoltorio `.cap-pinwrap` de `280svh` con un bloque `.cap-sticky` (`position: sticky; top: 0; height: 100svh`).
  - Dentro del bloque fijo: `SceneFrame` arriba (`46svh`) y número, eyebrow y título debajo.
  - La descripción, los entregables, el stack y el CTA van después del envoltorio.
  - Las reglas CSS van bajo `.js-motion` y `@media (max-width: 1023px) and (prefers-reduced-motion: no-preference)`, para que sin JS o con movimiento reducido todo quede apilado y sin alturas vacías.
  - En `useMotion` con `mm.add("(max-width: 1023px)")`: un ScrollTrigger por envoltorio (`start: "top top"`, `end: "bottom bottom"`, `onUpdate`) que pasa `clamp(self.progress / 0.92)` a `setProgress`.
- **Textos de escena en celular:** si el escalado `k` es menor que 0,6, los textos clave de cada escena (títulos de la página ficticia, avisos, columnas, cifras) se dibujan 1,4 veces más grandes. Para eso `SceneFrame` pasa `compact: k < 0.6` en `SceneEnv`.
- **Movimiento reducido:** verificar con `resize_window` y emulación (`prefers-reduced-motion: reduce`) que cada escena se ve en su estado final y que los paneles quedan apilados.
- **Rendimiento:** con `perf.mjs` y `trace.mjs` del scratchpad, a CPU 4×, comparar contra `main` la carga de la home (TBT, long tasks) y un barrido de scroll por servicios.
  - Criterio: la carga no empeora más del ruido medido (±10 %) y no aparecen long tasks de más de 100 ms causadas por las escenas.
- **Limpieza:** borrar `scene-lab`.

- [ ] **Step 1:** Implementar el ancla móvil y `compact`.
- [ ] **Step 2:** Correr `npx tsc --noEmit`, `npx eslint` sobre los archivos tocados y `npx vitest run`. Todo debe salir limpio.
- [ ] **Step 3: Verificar** a 390×844:
  - Cada panel se ancla, su escena avanza y retrocede, y el texto completo aparece después.
  - Girar a 844×390: sin cortes.
- [ ] **Step 4: Verificar** el movimiento reducido y medir el rendimiento. Anotar las cifras.
- [ ] **Step 5:** Ejecutar `graphify update .`.
- [ ] **Step 6: Commit** `feat(servicios): ancla móvil, textos compactos y limpieza`.
- [ ] **Step 7:** Mostrarle a Diego capturas o el navegador (escritorio y celular) y esperar su OK antes de cualquier push o PR.
