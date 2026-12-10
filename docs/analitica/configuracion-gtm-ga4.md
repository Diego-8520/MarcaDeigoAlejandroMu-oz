# Analítica del sitio: lo que ya hace el código y lo que falta configurar a mano

Esta guía aterriza las fases 2 a 5 del plan de analítica a este repositorio. El
código ya envía los eventos al `dataLayer` y guarda la trazabilidad de cada
lead en Supabase. Lo que sigue son ajustes que **solo se pueden hacer en las
consolas** de Google Tag Manager, GA4, Clarity y Vercel.

> Hasta que no completes la sección 2 (GTM), los eventos nuevos llegan al
> `dataLayer` pero no a GA4. Haz los pasos 2.1 y 2.2 **en la misma
> publicación** para no duplicar ni perder vistas de página.

---

## 1. Qué hace el código

| Pieza | Archivo | Qué hace |
| :--- | :--- | :--- |
| Consent Mode v2 | `src/lib/analytics/consent.ts` | Estados por defecto **antes** de cargar GTM: todo `denied` en UE/EEE, Reino Unido y Suiza; resto del mundo con `analytics_storage: granted` y publicidad `denied`. |
| `page_view` SPA | `src/components/analytics/analytics-tracker.tsx` | Un `page_view` en la carga inicial y uno por cada cambio de ruta del App Router, con `page_location`, `page_path`, `page_title` y `page_referrer`. |
| Clics de intención | `src/lib/analytics/click-events.ts` | Un solo listener clasifica los enlaces (tabla de abajo). La zona sale de `data-cta-location` o del landmark (`header`, `footer`, `nav`). |
| Formulario | `src/components/contact-form.tsx` | Adjunta `ga_client_id`, UTM, `landing_page`, `referrer` y `service_interest` al envío. Dispara `generate_lead` **solo después** de que Supabase confirma. |
| CRM | `supabase/migrations/0019_contacts_lead_tracking.sql` | Columnas de trazabilidad y de ciclo comercial en `contacts`, más una política RLS más estricta para los inserts anónimos. |
| Measurement Protocol | `src/lib/analytics/measurement-protocol.ts` | Al cambiar el estado de un lead en `/dashboard/contactos`, envía el evento de GA4 correspondiente. |

### Eventos que llegan al `dataLayer`

| Evento | Cuándo | Parámetros |
| :--- | :--- | :--- |
| `page_view` | Carga y cada cambio de ruta | `page_location`, `page_path`, `page_title`, `page_referrer` |
| `generate_lead` | Formulario enviado con éxito (motivo servicio u otro) | `lead_source=formulario`, `form_id=contacto_principal`, `service_interest`, `request_type`, `cta_location` |
| `generate_lead` | Clic en WhatsApp (`wa.me`) o en el correo (`mailto:`) | `lead_source=whatsapp` o `email`, `cta_location`, `link_text`, `link_url` |
| `select_content` | Clic en "Cotizar este servicio" o en un proyecto | `content_type=servicio` o `proyecto`, `item_id` (slug), `cta_location`, `link_text` |
| `view_recruiter_profile` | Clic hacia `/cv` | `target=cv`, `audience_type=recruiter`, `cta_location` |
| `view_recruiter_profile` | Formulario enviado con motivo "Propuesta laboral" | `target=formulario_contacto`, `audience_type=recruiter`, `form_id` |
| `cta_click` | Clic hacia `/contacto` sin servicio concreto | `cta` (`contacto` o `contacto_empleo`), `cta_location` |
| `cv_download` | Descarga del PDF del CV (ya existía) | `cv_id`, `cv_label` |

Las propuestas laborales **no** cuentan como `generate_lead`, para que el evento
clave mida solo clientes potenciales. El aviso de WhatsApp que aparece después
de enviar el formulario tampoco cuenta como lead (`data-analytics="off"`).

### Estados del lead → eventos de GA4 (Measurement Protocol)

| Estado en el panel | Evento GA4 | Dato extra que pide el panel |
| :--- | :--- | :--- |
| `nuevo` | (ya enviado desde el navegador como `generate_lead`) | — |
| `en-seguimiento` | `working_lead` | — |
| `calificado` | `qualify_lead` | — |
| `descartado` | `disqualify_lead` | `disqualified_lead_reason` (motivo) |
| `ganado` | `close_convert_lead` | `value` y `currency` (COP o USD) |
| `perdido` | `close_unconvert_lead` | `unconvert_lead_reason` (motivo) |
| `cerrado` | — (estado antiguo, se conserva para filas previas) | — |

No se envía nada si el lead no tiene `ga_client_id` (visitante sin cookie de
GA4, p. ej. sin consentimiento en la UE), si es una propuesta laboral o si
falta `GA4_API_SECRET`. El panel muestra el motivo después de cada cambio.

---

## 2. Google Tag Manager (contenedor `GTM-TBMRZW9Z`)

### 2.1 Vistas de página sin duplicados
1. En la etiqueta **Google Tag** (`G-2QBM904L7R`), en *Configuración*, añade el
   parámetro `send_page_view` = `false`.
2. Quita el activador **All Pages / Initialization** de cualquier etiqueta que
   envíe vistas de página (deja el Google Tag en *Initialization - All Pages*
   para que cargue, pero sin enviar `page_view`).
3. Crea el activador **Evento personalizado** `CE - page_view` (nombre del
   evento: `page_view`).
4. Crea la etiqueta **GA4 - Evento** `GA4 - page_view` con nombre de evento
   `page_view` y parámetros `page_location`, `page_title`, `page_referrer`
   (variables de capa de datos `DLV - page_location`, etc.). Activador:
   `CE - page_view`.

### 2.2 Variables de capa de datos
Crea una **Variable de capa de datos** (versión 2) por cada clave:
`page_location`, `page_title`, `page_referrer`, `lead_source`,
`service_interest`, `form_id`, `cta_location`, `link_text`, `link_url`,
`request_type`, `content_type`, `item_id`, `target`, `audience_type`, `cta`.

El código reinicia estas claves en cada evento, así que un evento no hereda
valores de otro anterior.

### 2.3 Etiquetas de eventos
| Etiqueta (GA4 - Evento) | Activador (evento personalizado) | Parámetros |
| :--- | :--- | :--- |
| `GA4 - generate_lead` | `generate_lead` | `lead_source`, `service_interest`, `form_id`, `cta_location`, `link_text`, `request_type` |
| `GA4 - select_content` | `select_content` | `content_type`, `item_id`, `cta_location` |
| `GA4 - view_recruiter_profile` | `view_recruiter_profile` | `target`, `audience_type`, `cta_location` |
| `GA4 - cta_click` | `cta_click` | `cta`, `cta_location` |

Si ya existía un activador `generate_lead` que leía `form` y `request_type`,
actualízalo: el parámetro `form` ahora se llama `form_id`.

### 2.4 Microsoft Clarity (Fase 4)
1. Crea el proyecto en clarity.microsoft.com y, en *Settings → Masking*, elige
   **Strict** (oculta todo el texto escrito, incluidos los campos de `/contacto`).
2. En GTM añade la plantilla de galería **Microsoft Clarity - Official** con tu
   ID de proyecto. Activador: *Initialization - All Pages*.
3. En *Configuración avanzada → Configuración de consentimiento* exige
   `analytics_storage`, para que en la UE no cargue sin consentimiento.

### 2.5 Publicar
Revisa en **Vista previa** (Tag Assistant) con la checklist de la sección 5 y
publica la versión manualmente.

---

## 3. GA4 (propiedad `G-2QBM904L7R`) — en este orden

1. **Conservación de datos → 14 meses** (`Administrar → Configuración de datos
   → Conservación de datos`).
2. **Medición mejorada** (`Flujos de datos → Web → engranaje`): desactivar
   *Cambios de página basados en el historial*, *Desplazamientos* e
   *Interacciones con formularios*. Mantener clics salientes, descargas de
   archivos y búsqueda en el sitio.
3. **Tráfico interno**: `Flujos de datos → Configurar ajustes de etiquetas →
   Definir tráfico interno` con tus IP; luego activa el filtro en
   `Configuración de datos → Filtros de datos`.
4. **Eventos clave**: crear `generate_lead`, `qualify_lead` y
   `close_convert_lead`. **No** marcar `select_content`,
   `view_recruiter_profile` ni `cta_click`.
5. **Dimensiones personalizadas** (ámbito Evento): `lead_source`,
   `service_interest`, `form_id`, `cta_location`, `content_type`, `item_id`,
   `request_type`, `audience_type`, `disqualified_lead_reason`,
   `unconvert_lead_reason`.
6. **Grupo de canales `AI Assistants`** (copia del predeterminado): Fuente
   coincide con la regex
   `chatgpt\.com|perplexity\.ai|gemini\.google\.com|copilot\.microsoft\.com|claude\.ai`,
   colocado **por encima** de `Referral`.
7. **Vinculaciones**: Search Console y exportación diaria gratuita a BigQuery.
8. **Secreto del Measurement Protocol**: `Flujos de datos → Web → Secretos de
   la API del Measurement Protocol → Crear`. Cópialo a Vercel (sección 4).
9. **Informes de leads**: `Informes → Biblioteca`, añade *Lead acquisition* y
   *Lead disqualification and loss* a la colección *Ciclo de vida*.

---

## 4. Supabase y Vercel

1. Aplica la migración `supabase/migrations/0019_contacts_lead_tracking.sql`
   (primero en una rama de Supabase si la usas). Añade un `check` a `status`;
   si alguna fila tiene un estado distinto de los siete listados, la migración
   fallará: revisa con
   `select status, count(*) from contacts group by status;` antes.
2. En Vercel (Production), añade la variable **`GA4_API_SECRET`** (solo
   servidor; nunca `NEXT_PUBLIC_`). Opcional: `GA4_MEASUREMENT_ID` si cambias
   de propiedad.

**Despliega la migración antes que el código**: el formulario ya inserta las
columnas nuevas y fallaría contra una tabla sin ellas.

---

## 5. Checklist de QA (Tag Assistant + DebugView)

- [ ] `gtm.js` se descarga una sola vez (pestaña *Network*).
- [ ] En el `dataLayer`, los dos comandos `consent default` aparecen **antes**
      de `gtm.js`.
- [ ] Navegar `/` → `/servicios` → `/proyectos` → `/contacto`: exactamente un
      `page_view` por ruta y una sola petición `collect?en=page_view` a GA4.
- [ ] "Cotizar este servicio" → `select_content` con `content_type=servicio` e
      `item_id` correcto. Clic en un proyecto → `content_type=proyecto`.
- [ ] "¿Reclutas? Mira mi CV" → `view_recruiter_profile` y **no**
      `generate_lead`.
- [ ] Clic en WhatsApp → `generate_lead` con `lead_source=whatsapp`.
- [ ] Enviar `/contacto` con `?utm_source=prueba&utm_medium=qa`: `generate_lead`
      tras el mensaje de éxito, y la fila en Supabase con `ga_client_id`,
      `utm_*`, `landing_page` y `service_interest`.
- [ ] En el panel, pasar ese lead a *calificado*: el mensaje dice "Enviado a GA4
      (qualify_lead)" y aparece en DebugView/Tiempo real (para validar el
      payload puedes probar antes contra `/debug/mp/collect`).
- [ ] `debug_mode` no está activado en producción.
- [ ] INP ≤ 200 ms en PageSpeed Insights (datos de campo) tras desplegar.

## 6. UTM para enlaces externos

Usa siempre minúsculas. El sitio guarda los UTM de entrada de cada sesión y los
asocia al lead.

| Dónde | Enlace |
| :--- | :--- |
| Perfil de LinkedIn | `https://diegoalejandromunoz.com/?utm_source=linkedin&utm_medium=social&utm_campaign=perfil_profesional` |
| Perfil de GitHub | `https://diegoalejandromunoz.com/?utm_source=github&utm_medium=referral&utm_campaign=repositorio_portfolio` |
| Firma de correo | `https://diegoalejandromunoz.com/?utm_source=firma_correo&utm_medium=email&utm_campaign=firma` |
| Propuesta comercial | `https://diegoalejandromunoz.com/servicios?utm_source=propuesta&utm_medium=email&utm_campaign=cotizacion_cliente` |
| WhatsApp Business (estado/catálogo) | `https://diegoalejandromunoz.com/?utm_source=whatsapp&utm_medium=social&utm_campaign=perfil_whatsapp` |
