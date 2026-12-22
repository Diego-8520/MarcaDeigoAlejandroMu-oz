# Calendario de contenido en el panel

Fecha: 2026-12-22 · Estado: aprobado

## Intención

Diego quiere ver y manejar su calendario de publicaciones desde su página, con una interfaz agradable e intuitiva: un calendario y, a la vez, una lista de trabajo con estados. Hoy usa un panel local que solo abre en su PC y no permite crear ni eliminar publicaciones.

**Decidido por Diego**
- Vista de calendario y vista de tareas con estados (pendiente, realizado, publicado, etc.).
- Ver todas las publicaciones, agregarlas y eliminarlas.
- Solo queda el calendario de la página. Debe contener la misma información que el local.

Lo demás son propuestas de este documento.

## Objetivos

- `/dashboard/calendario`, privado, usable en PC y celular.
- Un solo lugar con los datos. Nada se edita en dos sitios.
- Toda la información del panel local, verificada pieza por pieza.
- Sirve para cualquier mes, no solo enero de 2027.

## Fuera de alcance

- Publicar automáticamente en las redes.
- Métricas de las publicaciones.
- Mostrar el calendario en la web pública.
- Subir videos desde el navegador (los sube el script, ver "Videos").

**Sería un fracaso si:** se pierde información al importar, el contenido queda visible en el repo público, o cambiar un estado cuesta más de dos toques.

## Restricciones

- El repo es público: ni el plan, ni los guiones, ni las tareas entran en el código, las migraciones, las pruebas o las capturas. Los datos llegan con un script que lee la carpeta local.
- Tablas con RLS activado y sin políticas, como el buscador de empleo: solo el servidor accede, tras `requireDashboardUser()`.
- Fechas y "hoy" en hora de Colombia (`America/Bogota`).
- Next.js 16: leer la guía en `node_modules/next/dist/docs/` antes de programar.

## Enfoques

1. **Sección propia del panel con tablas en Supabase (elegido).** Reutiliza login, estilo y patrones existentes. Es el que más código nuevo requiere.
2. **Subir el panel local tal cual.** Rápido, pero está fijo en enero de 2027, saca los datos de un archivo Markdown y no crea ni elimina piezas.
3. **Notion o Google Calendar incrustado.** Poco código, pero otra cuenta, otro diseño y no refleja etapas por red.

Diego dejó en nuestras manos cómo construirlo; se eligió el 1.

## Pantalla

Orden, de arriba hacia abajo:

```
Calendario                                    [+ Nueva publicación]
En qué estamos: Video 4 · Producción     Próxima: Video 1, vie 1 ene
Videos creados 4/20 · publicados 0/20 · Carruseles creados 2/8

[Mes] [Tablero]     ‹ enero 2027 ›  Hoy     Tipo ▾  Pilar ▾  Red ▾
┌─────┬─────┬─────┬─────┬─────┬─────┬─────┐
│ Lun │ Mar │ Mié │ Jue │ Vie │ Sáb │ Dom │   Tareas
│     │     │     │     │ 1   │ 2   │ 3   │   □ Programar video 1
│     │     │     │     │ V1● │     │     │   □ Medir la carga…
└─────┴─────┴─────┴─────┴─────┴─────┴─────┘   + Nueva tarea
Historias: Semana 1  ① ② ③ ④
```

- **Mes:** cuadrícula de lunes a domingo. Cada publicación muestra tipo, título y estado (texto y color, nunca solo color). Se arrastra a otro día para cambiar la fecha; también se cambia desde la ficha. Tocar un día vacío abre una publicación nueva con esa fecha. En celular es una lista por días.
- **Tablero:** una columna por estado. Se arrastra entre columnas o se usa el selector de estado de la tarjeta. En celular, un estado a la vez. Muestra el mes elegido y siempre las piezas sin fecha.
- **Ficha:** panel lateral (pantalla completa en celular) con todos los datos editables, redes, tareas, video y eliminar.
- **Tareas:** crear, marcar, eliminar; sueltas o ligadas a una publicación. Las hechas quedan plegadas.
- **Historias:** por semana, con meta, detalle, llamado y días hechos.
- **Guía:** reglas de producción, pilares, horarios, objetivos semanales y criterios de auditoría de `CALENDARIO.md`, en una sección plegada y editable como texto.
- Lo atrasado se marca "Tarde". Las piezas sin fecha aparecen bajo el mes.
- Los cambios se ven al instante; si el guardado falla, se revierten con un aviso claro.

## Estados

| Estado | Equivale en el panel local a |
|---|---|
| Pendiente | Sin empezar |
| En proceso, con etapa Idea, Guion o Producción | Idea, Guion, Producción |
| Realizado | Video listo / Listo para publicar |
| Programado | (nuevo) |
| Publicado | Publicado |

- Cada red se marca por separado con su fecha y hora. Al marcar todas, la pieza pasa sola a Publicado; con algunas, conserva su estado y muestra "En 1 de 3 redes".
- Pasar a Publicado a mano marca todas las redes de la pieza. Sacarla de Publicado pide confirmar, porque borra esas marcas.
- La etapa ya no se deduce de los archivos del PC: la cambia Diego en la página o el agente con un script.

## Datos

- `content_posts`: código (`1`, `C1`, `E1`), tipo (video, carrusel), título, fecha opcional, horario, pilar, dolor, detalle, llamado, estado, etapa, carpeta del proyecto, ruta del video.
- `content_post_networks`: publicación, red, fecha y hora de publicación. Una fila por red elegida.
- `content_tasks`: texto, hecha, publicación opcional.
- `content_story_weeks`: inicio de semana, objetivo, meta mínima y máxima, detalle, llamado, días hechos.
- `content_guide`: un solo registro de texto.

Eliminar una publicación elimina sus redes, tareas y video; antes se confirma nombrando la pieza y cuántas tareas se van. El código de una pieza nueva se propone solo y se puede cambiar.

## Videos

El panel local reproduce los videos terminados, así que la página también. El original pesa unos 37 MB: se sube una copia liviana (objetivo: menos de 10 MB) a un espacio privado de Supabase Storage y se ve con un enlace temporal. Los originales siguen en el PC y no se modifican. El script crea y sube esa copia con `ffmpeg`.

## Importación y retiro del local

1. `calendario:importar` lee la carpeta local (ruta por argumento), muestra un resumen y solo escribe con `--aplicar`. Si ya hay datos, se detiene: nunca pisa lo editado en la página.
2. Un comparador revisa campo por campo local contra base de datos. Esperado hoy: 20 videos, 8 carruseles, 4 semanas de historias, 22 tareas y 4 videos terminados. Se recalcula al importar, porque hay trabajo en curso.
3. `calendario:ver` y `calendario:actualizar` permiten al agente consultar y cambiar estado, etapa, tareas y video.
4. Cuando Diego confirme que todo está, el panel, `CALENDARIO.md` y `seguimiento.json` pasan a `calendario/archivo/`. No se borra nada. `carruseles/` y `original/` quedan donde están.

## Errores y pruebas

- Validación con zod en el servidor; mensajes en español.
- Pruebas automáticas: reglas de estado y redes, cuadrícula del mes, fechas en hora de Colombia, lectura del plan (con datos ficticios).
- En navegador: crear, editar, mover, cambiar estado, publicar por red y eliminar, en PC y celular, con teclado; y que sin sesión no se pueda entrar. Con piezas de prueba que se eliminan al final.

## Orden de entrega

1. Rama nueva desde `main` (la actual, `chore/correo-marca`, es de otro tema).
2. Tablas, reglas y script de importación.
3. Pantalla completa, con los datos reales.
4. Diego la revisa en el navegador. Solo con su OK: commit, push y PR.
5. Con la página en línea y confirmada, se archiva el calendario local.

La migración se aplica a la base de datos real, porque no hay otra configurada. Solo añade tablas y un espacio de archivos; no toca lo existente.

## Queda a criterio de quien construye

Componentes, forma de arrastrar (sin exigir una librería), detalles visuales dentro del estilo del panel y nombres internos.
