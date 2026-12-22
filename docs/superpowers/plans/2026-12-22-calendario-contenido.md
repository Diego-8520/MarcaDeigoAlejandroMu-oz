# Calendario de contenido — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Calendario y tablero de publicaciones en `/dashboard/calendario`, con toda la información del panel local.

**Architecture:** Tablas privadas en Supabase, leídas por un Server Component y cambiadas con Server Actions. Las reglas (estado, fechas, mes) son funciones puras compartidas por página, acciones y scripts. Un cliente con estado optimista pinta mes, tablero, ficha y tareas.

**Tech Stack:** Next.js 16.3.4, React 19, Supabase, zod, Tailwind 4, vitest, tsx, ffmpeg (solo en el PC).

**Spec:** `docs/superpowers/specs/2026-12-22-calendario-contenido-design.md`

## Global Constraints

- El repo es público: ningún título, guion ni tarea real en código, migraciones, pruebas o capturas.
- RLS activado y sin políticas; toda acción empieza con `requireDashboardUser()`.
- "Hoy" en `America/Bogota`. Fechas como texto `YYYY-MM-DD`.
- Sin dependencias nuevas. Textos en español.
- Sin commit, push ni PR hasta que Diego vea la página y dé su OK. Un solo grupo de commits al final.

## Decisión de estado

`content_posts.status` guarda `pendiente | en_proceso | realizado | programado`. **Publicado no se guarda: se deduce** de que todas las redes tengan `published_at`. Así estado y redes no pueden contradecirse.

## Review Focus

1. Marcar dos redes seguidas muy rápido: quedan las dos marcadas (una fila por red).
2. Abrir de noche en Colombia (ya es mañana en UTC): "hoy" sigue siendo el día colombiano.
3. Importar por segunda vez: se detiene y no pisa nada.
4. Falla la red al arrastrar: la pieza vuelve a su día y sale un aviso.
5. Código repetido al crear una pieza: mensaje claro y el formulario conserva lo escrito.

---

### Task 1: Tablas y reglas

**Files:** Create `supabase/migrations/0022_content_calendar.sql`, `src/lib/content/types.ts`, `src/lib/content/rules.ts`, `src/lib/content/rules.test.ts`, `src/lib/validation/content.ts`

**Produces:**
- `effectiveStatus(post: ContentPost): PostStatus`, `statusLabel(post): string`, `isLate(post, today): boolean`, `dueLabel(post, today): string | null`
- `todayInBogota(now?: Date): string`, `monthGrid(month: string): (string | null)[]`, `shiftMonth(month, delta): string`
- `nextCode(type, codes: string[]): string`, `summarize(posts, today)`
- `postSchema`, `taskSchema`, `storyWeekSchema`

- [ ] Pruebas: publicado solo con todas las redes; "En 1 de 3 redes"; `todayInBogota(new Date("2027-01-02T03:00:00Z")) === "2027-01-01"`; enero de 2027 empieza en viernes (4 huecos); diciembre → enero cambia de año; `nextCode("carrusel", ["C1","C2"]) === "C3"`.
- [ ] Verlas fallar, implementar, `npx vitest run src/lib/content` en verde.
- [ ] Aplicar la migración y comprobar con la clave pública que no se lee nada.

### Task 2: Importar y scripts

**Files:** Create `src/lib/content/parse-local.ts`, `src/lib/content/parse-local.test.ts`, `scripts/calendario/{importar,ver,actualizar}.ts`; Modify `package.json`

**Produces:** `parseLocal(plan: string, tracking: LocalTracking, stageOf: (project: string) => LocalStage, year: number): ImportData`

- [ ] Prueba con un plan ficticio: video, carrusel, historias, objetivo de semana, extra sin fecha y tarea ligada.
- [ ] `calendario:importar -- <carpeta> [--aplicar]`: resumen, freno si hay datos, inserción y comparación campo por campo.
- [ ] Copias livianas con ffmpeg a una carpeta temporal y subida al espacio privado `content-videos`.
- [ ] `calendario:ver` y `calendario:actualizar -- <código> [--estado] [--etapa] [--fecha] [--proyecto] [--video] [--tarea] [--tarea-hecha]`.

### Task 3: Lectura y acciones

**Files:** Create `src/lib/data/content-queries.ts`, `src/actions/content.ts`

**Produces:** `getContentCalendar(): Promise<ContentCalendar>`; acciones que devuelven `{ ok: true } | { ok: false; message: string }`: `savePost`, `movePost`, `setPostStatus`, `setNetworkPublished`, `deletePost`, `createTask`, `setTaskDone`, `deleteTask`, `saveStoryWeek`, `saveGuide`, `getVideoUrl`.

- [ ] Implementar con validación zod y mensaje propio para código repetido (`23505`).

### Task 4: Pantalla

**Files:** Create `src/app/dashboard/calendario/page.tsx`, `src/components/content/{content-calendar,month-view,board-view,post-sheet,tasks-panel,story-weeks,guide-editor,post-card}.tsx`; Modify `src/components/layout/dashboard-nav.tsx`

- [ ] Mes, tablero, ficha, tareas, historias, guía, filtros y resumen según la sección "Pantalla" del diseño.
- [ ] Arrastre nativo del navegador en PC; en celular, fecha y estado se cambian con controles.

### Task 5: Verificación

- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build`.
- [ ] Navegador: crear, editar, mover, estado, redes, tareas y eliminar con una pieza de prueba; PC y celular; teclado; sin sesión redirige a login.
- [ ] Revisar el diff por contenido privado. `graphify update .`
- [ ] Mostrar a Diego y esperar su OK para commit, push y PR.

### Task 6: Tras su OK y con la página en línea

- [ ] Archivar panel, `CALENDARIO.md` y `seguimiento.json` en `calendario/archivo/`; actualizar la nota de memoria del calendario.
