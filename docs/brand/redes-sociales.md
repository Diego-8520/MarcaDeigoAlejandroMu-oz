# Kit de redes sociales — "Ingeniería en tinta"

Fuente de verdad para perfiles y contenido de Diego Alejandro Muñoz en redes.
Todo sale del sitio: `src/app/globals.css` (tokens), `src/app/layout.tsx`
(fuentes), `src/components/brand/brand-mark.tsx` (símbolo) y la voz de las
páginas públicas. Si el sitio cambia, este archivo cambia con él.

Contexto completo de diseño: `../referencias/branding-contexto-diseno.txt`
(carpeta de marca, fuera del repo). Piezas de perfil generadas:
`../logo/redes/{svg,png}` con `python logo/fuente/redes.py logo/redes/svg`.
Fotos de perfil: `../logo/redes/avatares` con `python logo/fuente/avatares.py`.

---

## 1. Regla de armonía

Una persona que pasa de un post al sitio no debe notar el cambio de medio.

| Elemento | Sitio | En redes |
|---|---|---|
| Fondo | `#0B0B0A` + grano 5 % | Igual. Nunca negro puro ni fondo claro |
| Texto | Hueso `#EDEBE6` / muted `#A3A09A` / subtle `#86837C` | Igual. Nunca blanco puro |
| Acento | Lima `#D4FF3A`, escaso | Un solo punto lima por pieza (cursor, índice, CTA) |
| Texto sobre lima | Tinta `#0B0B0A` | Igual. Nunca hueso sobre lima |
| Reglas | 1 px `#2A2926` / `#45433E` | Igual |
| Esquinas | 0 | 0. Ni tarjetas redondeadas ni stickers |
| Titular | Archivo 800, ancho 125 %, MAYÚSCULAS, interlineado 0.86, tracking −0.045em | Igual |
| Contraste | Una palabra en Instrument Serif itálica minúscula | Igual |
| Datos | JetBrains Mono 500, MAYÚSCULAS, tracking +0.08em | Igual |
| Imágenes | Capturas reales de proyectos | Capturas reales, grabaciones de pantalla, código real |
| Movimiento | expo-out `cubic-bezier(0.16,1,0.3,1)`, 500–1100 ms | Texto sube línea a línea, revelados lima de izquierda a derecha, sin rebotes |

Proporción de color por pieza: 85–90 % negro/superficies · 8–12 % hueso · 2–5 % lima.

Prohibido: segundo acento (el naranja `#FF5B1F` se retiró), degradados,
sombras, glassmorphism, emojis en piezas formales, fotos de stock, tipografías
fuera de las tres familias, cifras o credenciales inventadas.

## 2. Fórmula de cada pieza

```
[ETIQUETA MONO · MUTED O LIMA]           ← índice, serie o contexto
TITULAR ENORME EN MAYÚSCULAS
con una palabra en *serif itálica*▪      ← cursor lima opcional: hace de punto final (sin ".")
Entradilla corta en Archivo, color muted (≤ 46 caracteres por línea).
───────────────────────────────── 1px
DATOS MONO · STACK · FECHA      DIEGOALEJANDROMUNOZ.COM
```

## 3. Perfiles

### Identidad común

- **Nombre visible:** Diego Alejandro Muñoz
- **Usuario objetivo:** `dalejandromunoz` (ya usado en LinkedIn). Reservarlo en
  Instagram, X, Threads, TikTok y YouTube. GitHub se queda en `Diego-8520`
  (las URLs de repos ya publicadas dependen de él).
- **Avatar:** archivos de `logo/redes/avatares` (símbolo al 58 %, centrado
  óptico, dentro del círculo que recortan las redes; se lee hasta 32 px).
  `avatar-lima-*` en TikTok e Instagram (su interfaz oscura se come el avatar
  oscuro); `avatar-oscuro-*` en LinkedIn, X, YouTube, Facebook y GitHub, junto a
  los banners oscuros. Si se usa foto, en escala de grises sobre fondo
  `#0B0B0A`, como el retrato de `/sobre-mi`.
- **Enlace:** siempre al sitio con UTM para leerlo en GA4:
  `https://www.diegoalejandromunoz.com/?utm_source=<red>&utm_medium=social&utm_campaign=bio`

### Bios (voz del sitio, sin emojis)

Límites de caracteres: TikTok 80 (cada salto de línea cuenta) · Instagram 150 ·
X 160 · Threads 150 · GitHub 160 · LinkedIn titular 220 · YouTube 1.000. En la columna Bio,
` / ` es un salto de línea; la columna Red lleva las notas y no se copia.

| Red | Bio |
|---|---|
| LinkedIn (titular) | Desarrollador de software · Next.js, React, TypeScript y Supabase · Aplicaciones web, paneles administrativos e integraciones · Cali, Colombia |
| LinkedIn (acerca de) | Estudiante de Ingeniería de Sistemas (UNIAJC). Desarrollo aplicaciones web funcionales, paneles administrativos y herramientas con Next.js, React, TypeScript y PostgreSQL. Cada proyecto tiene código y demo verificables en diegoalejandromunoz.com. ¿Tienes un proyecto o una vacante? Respondo en menos de 24 h laborables. |
| Instagram (135 car.; habla al dueño del negocio, no al técnico) | Desarrollo software y sistemas a la medida para tu negocio. / Páginas web · WhatsApp · Automatización · SEO / Cali, CO · Proyectos reales ↓ |
| X / Threads | Desarrollo software con Next.js, TypeScript y Supabase. Comparto casos reales, decisiones técnicas y código. Cali, CO. |
| TikTok (73 car.; sin stack: el público es amplio y lo muestran los videos) | Construyo apps web en público / Proyectos reales, código y proceso / Cali, CO |
| TikTok sin enlace (63 car.; mientras TikTok no habilite el campo de enlace) | Apps web reales, construidas en público / diegoalejandromunoz.com |
| YouTube (381 car.) | Ver el bloque debajo de la tabla |
| GitHub | Desarrollador de software · Next.js, React, TypeScript, Supabase · Cali, CO · diegoalejandromunoz.com |

**Descripción del canal de YouTube** (copiar tal cual, con sus saltos de línea):

```
Desarrollo software y sistemas a la medida para tu negocio: páginas web, WhatsApp, automatización y SEO.

Soy Diego Alejandro Muñoz, desarrollador de software. En este canal muestro problemas que frenan a los negocios y cómo se resuelven con software.

¿Tienes un proyecto en mente? Escríbeme: respondo en menos de 24 horas.
contacto@diegoalejandromunoz.com
diegoalejandromunoz.com
```

### Piezas de perfil (en `logo/redes/png`)

| Archivo | Medida | Uso |
|---|---|---|
| `../avatares/avatar-{lima,oscuro}-1080.png` | 1080×1080 | Foto de perfil: TikTok, Instagram, Facebook |
| `../avatares/avatar-{lima,oscuro}-800.png` | 800×800 | Foto de perfil: LinkedIn, YouTube |
| `../avatares/avatar-{lima,oscuro}-400.png` | 400×400 | Foto de perfil: X, GitHub |
| `../avatares/prueba-recorte-circular.png` | 1100×560 | Control: recorte circular a 220/110/56/40/32 px |
| `avatar-oscuro.png` / `avatar-lima.png` | 1080×1080 | Versión anterior (símbolo al 46 %); reemplazada por `../avatares` |
| `banner-linkedin.png` | 1584×396 | Portada LinkedIn. Texto a la derecha: la foto tapa la esquina inferior izquierda |
| `banner-x.png` | 1500×500 | Cabecera X |
| `banner-facebook.png` | 1640×624 | Portada Facebook |
| `banner-youtube.png` | 2560×1440 | Arte del canal; texto dentro de la zona segura 1546×423 |
| `github-social-preview.png` | 1280×640 | Settings → Social preview de cada repo destacado |
| `destacada-01…05-*.png` | 1080×1920 | Portadas de historias destacadas de Instagram (Proyectos, Código, Proceso, Servicios, Sobre mí) |

## 4. Rol de cada red

| Red | Público | Objetivo | Ritmo sugerido |
|---|---|---|---|
| LinkedIn | Reclutadores y empresas | Vacantes y clientes B2B | 3 posts/semana |
| Instagram | Negocios locales y comunidad | Portafolio visual y clientes | 3 posts + historias diarias |
| GitHub | Técnicos que evalúan | Evidencia: README de perfil, repos fijados | Con cada proyecto |
| X / Threads | Comunidad dev | Construir en público | 3–5 posts cortos/semana |
| TikTok / Shorts / Reels | Público amplio | Alcance con demos | 1–2 videos/semana |

## 5. Pilares de contenido (espejo del sitio)

Cada pilar lleva a una página concreta del sitio. Así redes y web se refuerzan.

| # | Pilar | Lleva a | Peso | Ejemplos |
|---|---|---|---|---|
| 01 | Casos de estudio | `/proyectos/[slug]` | 35 % | Carrusel Problema → Solución → Resultados de un proyecto publicado |
| 02 | Código y decisiones | `/arquitectura` | 25 % | Por qué RLS en Supabase; cómo se generan las capturas; un fragmento de código comentado |
| 03 | Servicios para negocios | `/servicios` | 20 % | Qué incluye un panel administrativo; antes/después de automatizar un proceso |
| 04 | Trayectoria y aprendizaje | `/experiencia` | 10 % | Lo que aprendí en un semestre; certificación nueva |
| 05 | Proceso / detrás de la marca | `/sobre-mi` | 10 % | Cómo trabajo, mi escritorio, el sistema de diseño del sitio |

Series fijas con índice mono (refuerzan los `01 —` del sitio):
`CASO 01`, `DECISIÓN 01`, `SNIPPET 01`, `SERVICIO 01`.

## 6. Plantillas

Todas con márgenes de 80 px (1080 de ancho), grano 5 %, esquinas rectas.

1. **Post de portada** — 1080×1350 (4:5, sirve en Instagram y LinkedIn).
   Eyebrow mono arriba, titular abajo-izquierda, regla y pie mono.
2. **Carrusel de caso** — 1080×1350, 6–8 láminas:
   portada (titular + captura) → `01 Problema` → `02 Solución` → captura a
   sangre → `03 Resultados` → stack y enlace → cierre `¿CONSTRUIMOS algo?`.
   Índice mono `03/08` en la esquina superior derecha de cada lámina.
3. **Snippet de código** — 1080×1350. Bloque `#121210` con borde 1 px
   `#2A2926`, código en JetBrains Mono 28–32 px, una línea resaltada con fondo
   lima al 13 %. Titular corto arriba.
4. **Testimonio** — 1080×1350. Cita en Instrument Serif itálica grande, nombre
   y cargo en mono. Solo testimonios reales (los mismos del sitio).
5. **Historia / Reel / TikTok** — 1080×1920. Zona segura: 250 px arriba,
   340 px abajo, 120 px a la derecha (botones). Rótulos en la franja central.
6. **Cierre de video** — 2 s: símbolo D·Cursor, el cursor parpadea 4 veces
   (como en el sitio) y aparece `DIEGOALEJANDROMUNOZ.COM` en mono.

### Video

Identidad para video en `../video-kit/` (fuera del repo): tokens
(`brand/brand.json`), fuentes, logos y elementos animados de la marca para
Remotion (`src/brand`). No trae guiones ni plantillas: quien hace el video
(persona o agente) decide contenido, formato y estructura, y usa estos
elementos para que se reconozca la marca. Reglas en `video-kit/AGENTS.md`.

El cursor lima **es** el punto final (como en "D." del logo): no se escribe un
punto junto a él.

## 7. Texto de las publicaciones

Idioma español de Colombia, tuteo. Nombres técnicos en su forma original.

Estructura:
1. Gancho de una línea con un hecho concreto (no una pregunta genérica).
2. Contexto: el problema real en 1–2 frases.
3. Qué hice y con qué, en lista corta.
4. Resultado verificable (enlace a demo o repo). Sin inventar cifras.
5. CTA de la marca: "¿Tienes un proyecto o una vacante?", "¿Construimos algo?",
   "Caso completo en diegoalejandromunoz.com/proyectos/…".

Hashtags: 3–5, al final, técnicos y locales: `#NextJS #TypeScript #Supabase
#DesarrolloWeb #Cali`. En LinkedIn, máximo 3.

Evitar: "soluciones innovadoras de vanguardia", superlativos sin prueba,
"🚀🔥", hilos con relleno, prometer plazos o resultados no medidos.

## 8. Lista antes de publicar

- [ ] Fondo tinta, texto hueso, un solo punto lima.
- [ ] Solo Archivo, Instrument Serif itálica y JetBrains Mono.
- [ ] Titular en mayúsculas con, como mucho, una palabra en serif.
- [ ] Esquinas rectas, reglas de 1 px, sin sombras ni degradados.
- [ ] Imagen real del proyecto (no stock, no mockup genérico).
- [ ] El dato o resultado se puede comprobar en el sitio o en GitHub.
- [ ] Enlace con UTM de la red.
- [ ] El texto se lee en móvil a 360 px (mínimo 28 px en piezas 1080).
