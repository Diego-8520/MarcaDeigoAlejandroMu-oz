# Servicios animados: cada panel cuenta su servicio con el scroll

Fecha: 2026-12-22 · Estado: propuesto · Preview aprobado: `2026-12-22-servicios-animados-preview.html` (misma carpeta)

## Intención

Diego quiere una animación muy trabajada, con cara de estudio profesional. Debe venir **justo después del hero, sin competir con él**, acompañar a los elementos de la página en vez de taparlos y **transformarse a medida que avanza el scroll**. Además tiene que representar algo de su nicho: negocios pequeños que necesitan una página, un WhatsApp que atienda y un sistema que ordene su operación.

En la conversación Diego notó que cada concepto que exploramos encajaba con uno de los tres servicios de la sección «Qué puedo hacer por tu negocio». Por eso la animación vive **dentro de los paneles que ya existen**, y cada panel muestra en movimiento lo que ese servicio le entrega al cliente. Vio el preview y lo aprobó («Me encanta»).

## Metas

- Cada panel muestra su servicio como una transformación de 4 a 6 etapas que avanza con el scroll y retrocede si la persona sube.
- Las tres escenas cuentan una sola historia: te encuentran → te escriben y los atiendes → tu operación se ordena. Un aviso pequeño cruza la pantalla entre panel y panel para enlazarlas.
- Se ve en armonía con la página: fondo oscuro, lima `--signal`, líneas `--line` y las tipografías del sitio (Archivo, JetBrains Mono, Instrument Serif).

## No metas

- No se toca el hero ni su secuencia de nacimiento.
- No se cambian los textos de los servicios. Solo se mueve el número grande (01/02/03), que se achica y queda junto al texto.
- No es un personaje ni un movimiento continuo decorativo.

## Anti-metas (lo que lo haría fracasar aunque funcione)

- Volver a meter lag en la carga inicial. La ronda de rendimiento reciente lo quitó y no puede regresar.
- Que el texto del servicio quede tapado o pierda protagonismo frente a la escena.
- Que una escena se vea como plantilla o con contenido real de clientes (ver «Contenido ficticio»).

## Enfoques considerados

1. **Una pieza aparte entre el hero y servicios**: una sección anclada propia. Se descartó porque añade otra sección y no apoya a los elementos que ya existen.
2. **Un trazo que acompaña toda la página**: también se descartó, porque Diego prefirió un concepto ligado a su nicho.
3. **Una escena por panel dentro de la sección de servicios (elegido)**: reutiliza el ancla horizontal que ya existe y cada escena explica su servicio. Diego lo eligió después de ver los tres conceptos por separado y luego el preview integrado.

## Diseño

### Estructura del panel

- **Escritorio (≥1024 px):** cada panel queda en dos columnas. A la izquierda va la escena, más o menos el 55 %, dentro de un marco con borde `--line`. Arriba, el marco muestra la etapa actual («03 · Código») y unos puntos de avance. A la derecha va lo que ya existe: el número (más pequeño), el eyebrow, el título, la descripción, los entregables, el stack y «Cotizar este servicio».
- **Celular y tableta:** los paneles se apilan. Cada uno se ancla en pantalla mientras avanza su escena (unos 280svh de recorrido por panel). Encima va la escena y debajo el número, el eyebrow y el título. La descripción, los entregables y el CTA siguen debajo, fuera del tramo anclado, para que no se pierda contenido.

### Ritmo del scroll en escritorio

El ancla horizontal actual (`CapabilitiesPin`) pasa de un desplazamiento continuo a un patrón de **detenerse y deslizar**. Los tramos, en proporción del recorrido anclado:

| Panel 1 quieto | Desliza a 2 | Panel 2 quieto | Desliza a 3 | Panel 3 quieto |
|---|---|---|---|---|
| 0–0,27 | 0,27–0,35 | 0,35–0,62 | 0,62–0,70 | 0,70–1 |

Mientras un panel está quieto, su escena recorre su progreso de 0 a 1. El recorrido anclado mide unas 4,6 alturas de pantalla. La barra de progreso de abajo se conserva.

**Puentes:** mientras se desliza al panel 2, un aviso con el borde en `--signal` y el texto «Nuevo mensaje por WhatsApp» cruza la pantalla de derecha a izquierda en arco. Al deslizar al panel 3, el aviso dice «Solicitud #128 → al sistema».

### Escena 01 · Tu página web (SVG)

Las etapas son Boceto, Plano, Código, En vivo, Te escriben y La editas tú.

1. Un boceto lima de una ventana de navegador se dibuja solo.
2. Se convierte en un plano punteado.
3. Se llena de líneas de código y etiquetas (`<nav>`, `<h1>`…).
4. Se transforma en la página de un restaurante ficticio. Un cursor hace clic en «Reservar mesa».
5. Entra un celular con tres avisos: Google («te encontraron»), WhatsApp y una reserva por el formulario.
6. El cursor selecciona el título, borra y escribe un texto nuevo («Hoy hay sancocho»). Aparece «✓ Guardado · lo hiciste tú».

### Escena 02 · WhatsApp que atiende y organiza (canvas)

Las etapas son Llegan mensajes, Atiende solo, Organiza y Pasa a una persona.

1. Clientes de varias ciudades envían mensajes hacia el centro, «Tu WhatsApp», y sube un contador rojo de «sin responder».
2. El centro se activa en verde y salen ondas. A un lado aparece la conversación con el asistente: pide nombre y documento y asigna turno. Las respuestas vuelven a cada cliente y el contador baja a 0.
3. El centro se corre a la izquierda y las solicitudes vuelan a un tablero de tres columnas: Nuevas, En revisión y Listas.
4. Una tarjeta se resalta y una línea punteada la lleva a «Ana, de tu equipo, toma el caso».

### Escena 03 · Sistemas a la medida (DOM)

Las etapas son Todo regado, Se reúne, Un solo sistema y Cada quien ve lo suyo.

1. Archivos y chats sueltos flotan girados («ventas_final_v3.xlsx», «Chat: Bodega»…).
2. Se alinean en una lista.
3. Se transforman en un panel de control: menú lateral, cuatro cifras que cuentan, gráfica de barras, stock bajo y tabla de pedidos.
4. Aparece «Viendo como: Bodega»: lo que solo ve administración se atenúa con un candado.

### Contenido ficticio

Todo lo que se ve dentro de las escenas es inventado y se nota que es ilustración: «Fogón Caleño», la clínica genérica, «tunegocio.app» y nombres comunes. **No** se usan nombres de clientes ni proyectos reales.

### Movimiento reducido, sin JS y accesibilidad

- Con `prefers-reduced-motion`, cada escena se muestra en su **estado final**, estática, y el ancla horizontal sigue la regla actual: paneles apilados.
- Mientras la escena no ha cargado (o si el JS falla), el marco queda vacío con el fondo y el borde. El texto del panel ya está completo, así que no se pierde nada.
- Las escenas llevan `aria-hidden="true"`. El contenido real sigue siendo el texto del panel.

### Rendimiento (obligatorio)

- Las escenas se cargan con import dinámico, solo cuando la sección se acerca a la pantalla. No entran en el JS inicial de la home.
- Cada escena se dibuja solo si está visible y su progreso cambió. La animación sutil «en reposo» (onda de puntos y pulsos) se pausa fuera de pantalla. La escena 02 dibuja todo su canvas en un solo trazado por color, como el DotField, y a lo sumo a 2× DPR.
- Animaciones con transform y opacity. Nada de cambios de layout por frame, salvo el ancho y alto de las piezas de la escena 03, que son 11.
- Se mide antes y después con las herramientas de la ronda anterior (CPU 4×). Ni la carga de la home ni el scroll por servicios deben empeorar de forma notable.

## Decisiones que tomé yo (Diego puede corregirlas)

- En celular la escena se escala al ancho, y en las escenas se **agrandan los textos clave** para que se lean, en vez de diseñar composiciones verticales distintas. Si en el celular real queda chica, se hace una variante vertical en una segunda vuelta.
- La escena de WhatsApp usa como ejemplo una clínica (encaja con el piloto de la IPS) y la del sistema un negocio con bodega.
- Se reutiliza el GSAP/ScrollTrigger que ya carga la página. Las escenas reciben un progreso de 0 a 1 y no saben nada del scroll.

## Lo que queda a criterio de quien construye

- La estructura de los componentes, mientras cada escena sea un componente aislado con la firma `progress → dibujo`.
- Ajustes finos de tiempos y curvas dentro de cada etapa, manteniendo el orden y el sentido de las etapas.
- Pruebas: unitarias para el cálculo de tramos (pura) y verificación visual en escritorio y celular. Antes de cualquier push se le muestra a Diego en el navegador, porque es un cambio visual.
