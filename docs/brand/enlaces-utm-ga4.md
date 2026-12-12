# Enlaces con UTM y lectura en GA4

Fuente de verdad para todo enlace que lleve al sitio desde fuera: redes,
mensajes, correos, PDF e impresos. Complementa `redes-sociales.md` (identidad y
contenido) y `../analitica/configuracion-gtm-ga4.md` (configuración técnica).

Regla única: **ningún enlace externo al sitio sale sin UTM.** Sin ellas,
WhatsApp, los PDF, los correos y las apps móviles llegan a GA4 como *Direct* y
no se sabe qué canal trae clientes.

---

## 1. Cómo funciona

```
Enlace con UTM ──► el sitio guarda los UTM de la sesión ──► el visitante escribe
                   (sessionStorage `dam_attribution`)        por /contacto
                                │                                  │
                                ▼                                  ▼
                   GA4: visitas por fuente/medio      Supabase `contacts`: utm_source,
                   y generate_lead atribuido          utm_medium, utm_campaign,
                                                      landing_page, referrer
                                                                   │
                                                                   ▼
                                                   Panel /dashboard/contactos:
                                                   "origen: formulario · instagram / social · campaña: bio"
```

- Se guardan los UTM con los que la persona **entra** en la sesión; si luego
  navega por varias páginas antes de escribir, el origen se conserva.
- Cuando el lead cambia de estado en el panel (calificado, ganado…), el
  servidor lo envía a GA4 con el mismo `client_id`, así que el ciclo completo
  queda ligado a la visita original.

## 2. Anatomía de un enlace

```
https://www.diegoalejandromunoz.com/servicios?utm_source=instagram&utm_medium=social&utm_campaign=historias&utm_content=landing_pages
└──────────── dominio con www ──────┘└ página ┘└ dónde vive el enlace ┘└ tipo de canal ┘└ ubicación o iniciativa ┘└ variante (opcional) ┘
```

| Parámetro | Responde | Obligatorio |
|---|---|---|
| `utm_source` | ¿En qué plataforma o pieza está el enlace? | Sí |
| `utm_medium` | ¿Qué tipo de canal es? (decide el canal en GA4) | Sí |
| `utm_campaign` | ¿En qué lugar o iniciativa? | Sí |
| `utm_content` | ¿Qué variante? (proyecto, lámina, botón) | No |
| `utm_term` | Palabra clave de anuncios de búsqueda | Solo anuncios |

Reglas de escritura:

- **Minúsculas siempre.** GA4 trata `Instagram` e `instagram` como dos fuentes.
- **Guion bajo** para separar palabras, sin tildes ni eñes: `mensaje_directo`.
- **Dominio con `www`.** El dominio sin `www` también conserva los UTM al
  redirigir, pero así se evita un salto.
- **Solo valores de la tabla 3.** Si hace falta uno nuevo, se añade aquí antes
  de usarlo.
- **Nunca en enlaces internos del propio sitio.** Romper la sesión borra el
  origen real.

## 3. Vocabulario permitido

### `utm_source` — dónde vive el enlace

| Valor | Uso |
|---|---|
| `instagram` · `facebook` · `tiktok` · `youtube` · `linkedin` · `x` · `threads` | Redes sociales |
| `whatsapp` | WhatsApp Business: perfil, estados, catálogo, mensajes |
| `github` | Perfil y README de repos |
| `correo` | Cualquier correo enviado por Diego |
| `propuesta_pdf` · `portafolio_pdf` · `cv_pdf` | Documentos PDF |
| `tarjeta` · `volante` · `presentacion` | Impresos y diapositivas (vía QR o enlace) |

### `utm_medium` — tipo de canal (decide el canal de GA4)

| Valor | Canal en GA4 (grupo predeterminado) | Uso |
|---|---|---|
| `social` | Organic Social | Publicaciones, perfiles, historias y mensajes en redes y WhatsApp |
| `email` | Email | Firmas y correos |
| `referral` | Referral | GitHub y sitios de terceros donde se pone el enlace |
| `pdf` | Unassigned* | Enlaces dentro de PDF |
| `qr` | Unassigned* | Códigos QR impresos o en pantalla |
| `paid_social` | Paid Social | Anuncios pagados en redes |
| `cpc` | Paid Search | Anuncios de búsqueda (Google Ads) |

\* GA4 no tiene canal para PDF ni QR: aparecen como *Unassigned* en el informe
por canal, pero se leen perfectamente por **fuente / medio**. Si se quieren ver
como canal propio, se añade un canal "Documentos y QR" (medio coincide con
`pdf|qr`) al grupo **Canales con IA** de GA4.

### `utm_campaign` — ubicación o iniciativa

| Valor | Uso |
|---|---|
| `bio` | Enlace fijo del perfil (todas las redes) |
| `historias` · `post` · `reel` · `video` · `short` | Contenido publicado |
| `descripcion_canal` · `comentario_fijado` | YouTube |
| `mensaje_directo` | Respuestas por DM, Messenger o WhatsApp |
| `estado` · `catalogo` | WhatsApp Business |
| `readme` | README de un repo en GitHub |
| `firma` · `propuesta` · `seguimiento` · `postulacion` | Correo |
| `portafolio` · `cv` · `propuesta` | PDF |
| `tarjeta` | Tarjeta de presentación (QR) |
| `<tema>_<aaaamm>` | Iniciativas puntuales: `lanzamiento_panel_202701`, `caso_promover_202612` |

`utm_content` (opcional) lleva el detalle: slug del proyecto
(`chatbotpromover`), servicio (`landing_pages`) o número de lámina (`lamina_08`).

## 4. Enlaces listos

Base: `https://www.diegoalejandromunoz.com`. Copiar tal cual.

### Instagram

| Dónde | Enlace |
|---|---|
| Enlace del perfil | `https://www.diegoalejandromunoz.com/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Sticker de enlace en historias | `https://www.diegoalejandromunoz.com/?utm_source=instagram&utm_medium=social&utm_campaign=historias` |
| Historia que lleva a servicios | `https://www.diegoalejandromunoz.com/servicios?utm_source=instagram&utm_medium=social&utm_campaign=historias&utm_content=servicios` |
| Respuesta por mensaje directo | `https://www.diegoalejandromunoz.com/?utm_source=instagram&utm_medium=social&utm_campaign=mensaje_directo` |

### Facebook

| Dónde | Enlace |
|---|---|
| Página / perfil (sitio web) | `https://www.diegoalejandromunoz.com/?utm_source=facebook&utm_medium=social&utm_campaign=bio` |
| Publicación | `https://www.diegoalejandromunoz.com/?utm_source=facebook&utm_medium=social&utm_campaign=post` |
| Messenger | `https://www.diegoalejandromunoz.com/?utm_source=facebook&utm_medium=social&utm_campaign=mensaje_directo` |

### TikTok

| Dónde | Enlace |
|---|---|
| Enlace del perfil | `https://www.diegoalejandromunoz.com/?utm_source=tiktok&utm_medium=social&utm_campaign=bio` |
| Video que muestra un proyecto | `https://www.diegoalejandromunoz.com/proyectos?utm_source=tiktok&utm_medium=social&utm_campaign=video` |

### YouTube

| Dónde | Enlace |
|---|---|
| Enlaces del canal (pestaña Información) | `https://www.diegoalejandromunoz.com/?utm_source=youtube&utm_medium=social&utm_campaign=descripcion_canal` |
| Descripción de un video | `https://www.diegoalejandromunoz.com/?utm_source=youtube&utm_medium=social&utm_campaign=video` |
| Descripción de un Short | `https://www.diegoalejandromunoz.com/?utm_source=youtube&utm_medium=social&utm_campaign=short` |
| Comentario fijado | `https://www.diegoalejandromunoz.com/?utm_source=youtube&utm_medium=social&utm_campaign=comentario_fijado` |

### WhatsApp Business

| Dónde | Enlace |
|---|---|
| Perfil de empresa (sitio web) | `https://www.diegoalejandromunoz.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=bio` |
| Estado | `https://www.diegoalejandromunoz.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=estado` |
| Catálogo (enlace de cada servicio) | `https://www.diegoalejandromunoz.com/servicios?utm_source=whatsapp&utm_medium=social&utm_campaign=catalogo` |
| Respuesta a un cliente | `https://www.diegoalejandromunoz.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=mensaje_directo` |

### LinkedIn

| Dónde | Enlace |
|---|---|
| Sitio web del perfil | `https://www.diegoalejandromunoz.com/?utm_source=linkedin&utm_medium=social&utm_campaign=bio` |
| Publicación | `https://www.diegoalejandromunoz.com/?utm_source=linkedin&utm_medium=social&utm_campaign=post` |
| Mensaje a un reclutador | `https://www.diegoalejandromunoz.com/cv?utm_source=linkedin&utm_medium=social&utm_campaign=mensaje_directo` |

### GitHub, X y Threads

| Dónde | Enlace |
|---|---|
| GitHub: sitio web del perfil | `https://www.diegoalejandromunoz.com/?utm_source=github&utm_medium=referral&utm_campaign=bio` |
| GitHub: README de un repo | `https://www.diegoalejandromunoz.com/proyectos?utm_source=github&utm_medium=referral&utm_campaign=readme&utm_content=<repo>` |
| X: enlace del perfil | `https://www.diegoalejandromunoz.com/?utm_source=x&utm_medium=social&utm_campaign=bio` |
| Threads: enlace del perfil | `https://www.diegoalejandromunoz.com/?utm_source=threads&utm_medium=social&utm_campaign=bio` |

### Correo

| Dónde | Enlace |
|---|---|
| Firma | `https://www.diegoalejandromunoz.com/?utm_source=correo&utm_medium=email&utm_campaign=firma` |
| Correo con una propuesta | `https://www.diegoalejandromunoz.com/servicios?utm_source=correo&utm_medium=email&utm_campaign=propuesta` |
| Seguimiento a un lead | `https://www.diegoalejandromunoz.com/proyectos?utm_source=correo&utm_medium=email&utm_campaign=seguimiento` |
| Postulación a una vacante | `https://www.diegoalejandromunoz.com/cv?utm_source=correo&utm_medium=email&utm_campaign=postulacion` |

### PDF

| Documento | Enlace |
|---|---|
| Propuesta comercial | `https://www.diegoalejandromunoz.com/servicios?utm_source=propuesta_pdf&utm_medium=pdf&utm_campaign=propuesta` |
| Portafolio | `https://www.diegoalejandromunoz.com/proyectos?utm_source=portafolio_pdf&utm_medium=pdf&utm_campaign=portafolio` |
| Hoja de vida | `https://www.diegoalejandromunoz.com/cv?utm_source=cv_pdf&utm_medium=pdf&utm_campaign=cv` |

### Impresos y presentaciones (QR)

Generar el QR con el enlace completo; no hace falta acortarlo.

| Pieza | Enlace |
|---|---|
| Tarjeta de presentación | `https://www.diegoalejandromunoz.com/?utm_source=tarjeta&utm_medium=qr&utm_campaign=tarjeta` |
| Volante o afiche | `https://www.diegoalejandromunoz.com/servicios?utm_source=volante&utm_medium=qr&utm_campaign=<tema>_<aaaamm>` |
| Última diapositiva de una charla | `https://www.diegoalejandromunoz.com/?utm_source=presentacion&utm_medium=qr&utm_campaign=<evento>_<aaaamm>` |

### Anuncios (si algún día se pagan)

| Dónde | Enlace |
|---|---|
| Anuncio en Instagram/Facebook | `https://www.diegoalejandromunoz.com/servicios?utm_source=instagram&utm_medium=paid_social&utm_campaign=<tema>_<aaaamm>&utm_content=<variante>` |
| Google Ads | Activar el etiquetado automático (gclid) en Google Ads; no añadir UTM a mano |

## 5. Crear un enlace nuevo

1. Elegir la página de destino que corresponde al contenido (un caso lleva a
   `/proyectos/<slug>`, un servicio a `/servicios`, una vacante a `/cv`).
2. Tomar fuente, medio y campaña de la tabla 3.
3. Para algo puntual, campaña `<tema>_<aaaamm>` y, si hay variantes,
   `utm_content`.
4. Unir: `<página>?utm_source=…&utm_medium=…&utm_campaign=…[&utm_content=…]`.
5. Probarlo (sección 7) antes de publicarlo.

Ejemplo — carrusel del caso PROMOVER en Instagram, diciembre 2026:
`https://www.diegoalejandromunoz.com/proyectos/chatbotpromover?utm_source=instagram&utm_medium=social&utm_campaign=caso_promover_202612`

## 6. Leer los resultados en GA4

Propiedad `G-2QBM904L7R`. Los informes estándar tardan 24–48 h; *Tiempo real*
es inmediato.

| Pregunta | Dónde mirarlo |
|---|---|
| ¿Qué red me trae más visitas? | Informes → Adquisición → **Adquisición de tráfico** → dimensión *Fuente / medio de la sesión* |
| ¿Qué publicación o pieza funcionó? | El mismo informe con dimensión *Campaña de la sesión* (y *Contenido manual del anuncio* para `utm_content`) |
| ¿Qué canal me trae leads? | Adquisición de tráfico → columna **Eventos clave** → elegir `generate_lead` |
| ¿Cuántos leads se calificaron o cerraron? | Eventos clave `qualify_lead` y `close_convert_lead` (los envía el servidor al cambiar el estado en el panel) |
| ¿Llegan visitas desde asistentes de IA? | Cambiar la dimensión al grupo **Canales con IA** → canal *AI Assistants* |
| ¿Funciona un enlace que acabo de crear? | Informes → **Tiempo real** → tarjeta de fuente/medio |
| ¿De dónde vino este cliente concreto? | Panel `/dashboard/contactos`: línea *origen* de cada lead |

Para análisis más fino: Explorar → **Exploración libre** con filas *Fuente /
medio de la sesión* y *Campaña de la sesión*, y métricas *Sesiones*, *Eventos
clave* y *Usuarios*.

Eventos que mide el sitio y para qué sirven:

| Evento | Qué significa | ¿Evento clave? |
|---|---|---|
| `page_view` | Vista de página | No |
| `select_content` | Clic en un servicio o proyecto (`content_type`, `item_id`) | No |
| `view_recruiter_profile` | Un reclutador abre el CV o escribe por empleo | No |
| `cta_click` | Clic en otros botones de llamada a la acción | No |
| `generate_lead` | Formulario enviado, clic en WhatsApp o en correo | **Sí** |
| `qualify_lead` | Lead marcado como calificado en el panel | **Sí** |
| `close_convert_lead` | Lead ganado (con valor y moneda) | **Sí** |

Las visitas propias se marcan como tráfico interno (regla "Casa Diego" en la
etiqueta de Google). Cuando el filtro *Internal Traffic* esté en **Activo**
(Administrar → Filtros de datos), dejan de contar en los informes. Si cambia la
IP de casa, hay que actualizar la regla.

## 7. Probar un enlace

1. Abrirlo en una ventana de incógnito (para no arrastrar una sesión previa).
2. GA4 → Tiempo real: en uno o dos minutos aparece la fuente/medio nueva.
3. Para comprobar el ciclo completo, enviar el formulario con datos de prueba y
   verificar la fila en Supabase (`utm_*` y `landing_page`); después
   **borrarla**, no descartarla (descartar envía otro evento a GA4).

## 8. Errores comunes

| Error | Consecuencia | Corrección |
|---|---|---|
| `utm_source=Instagram` | Dos fuentes distintas en GA4 | Minúsculas |
| `utm_medium=instagram` | Cae en *Unassigned* | El medio es el tipo de canal: `social` |
| UTM en un enlace interno del sitio | Se pierde el origen real | Nunca en enlaces internos |
| Mismo enlace para bio e historias | No se sabe qué funcionó | Campaña distinta por ubicación |
| Enlace sin UTM en WhatsApp o PDF | Llega como *Direct* | Usar las tablas de la sección 4 |
| Valores inventados sobre la marcha | Informes fragmentados | Añadirlos primero a la tabla 3 |

## 9. Lista antes de publicar un enlace

- [ ] Dominio con `www` y página de destino correcta.
- [ ] `utm_source`, `utm_medium` y `utm_campaign` presentes, en minúsculas.
- [ ] Valores tomados de la tabla 3.
- [ ] Campaña distinta si la ubicación es distinta.
- [ ] Probado en incógnito y visible en GA4 Tiempo real.
