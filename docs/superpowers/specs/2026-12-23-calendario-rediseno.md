# Rediseño del calendario: qué se aprendió de otros productos

Fecha: 2026-12-23. Amplía `2026-12-22-calendario-contenido-design.md`.

Fuentes: notas de los propios equipos y prensa, leídas como resúmenes del buscador. No se abrieron las
aplicaciones ni se copió su marca; se adoptan formas de trabajar con el estilo del panel.

| Producto | Qué pasó | Qué se adopta |
|---|---|---|
| [Trello](https://www.theregister.com/2025/08/06/trello_redesign_as_bad_as/) | En 2025 quitó la barra lateral y escondió acciones tras más clics; rechazo masivo | Nada de lo que existía se quita; el panel se mueve abajo, no desaparece |
| [Linear](https://linear.app/now/behind-the-latest-design-refresh) | Demasiados elementos con el mismo peso | Avances en una franja; el contenido manda |
| [Buffer](https://buffer.com/changelog/access-your-drafts-from-the-calendar) | Los borradores sin fecha no se veían en el calendario; agregó el panel "No Date" | Bandeja "Publicaciones sin fecha", con arrastre en ambos sentidos. Lo publicado conserva su fecha |
| [Todoist](https://blog.doist.com/todoist-upcoming-view/) | Pasó de "próximos 7 días" a ver y reprogramar todo en un lugar | Tareas por urgencia, "Pasar todas a hoy", fechas escritas ("mañana") |
| [Google Calendar](https://workspaceupdates.googleblog.com/2023/11/view-full-screen-tasks-lists-on-google-calendar.html) | Las tareas no se veían juntas; agregó una vista completa | Tareas en su día y también en una lista única |
| [Notion Calendar](https://www.notion.com/blog/introducing-notion-calendar) | Se distingue por la rapidez del teclado | Atajos de una tecla, que se pueden apagar |
| [Planable](https://help.planable.io/hc/en-us/articles/21715383136924-Calendar-view) | Mes y semana, filtros y vistas guardadas | Mes, semana, lista y tablero; se recuerda la última vista |

## Decisiones

- Un solo día elegido decide el mes, la semana y el panel.
- El calendario abre siempre en hoy. Antes saltaba al mes de la próxima publicación; esa pieza ya está en la franja.
- En el mes caben cuatro elementos por día; el resto va en "+N más". Los festivos no los tapa otra fecha especial.
- En celular el mes es un mapa para elegir el día, y debajo va el contenido de ese día.
- Mover y cumplir se deshacen desde el aviso. Eliminar sigue pidiendo confirmación.
- La fecha escrita en una tarea solo se lee al final del texto, se muestra antes de guardar y se puede rechazar.
- Las publicaciones nuevas piden título, tipo, fecha y redes; lo demás queda plegado.
