/**
 * Envío de eventos al dataLayer de GTM.
 *
 * No usamos `sendGTMEvent` de @next/third-parties porque descarta el evento si
 * GTM aún no se ha inicializado (p. ej. el `page_view` inicial, que se dispara
 * antes de que cargue el script `afterInteractive`). Empujar a `window.dataLayer`
 * directamente deja el evento en cola y GTM lo procesa al cargar. Si GTM no se
 * carga (local o previews), el array queda en memoria sin efecto.
 */

type Value = string | number | boolean | null | undefined;
type DataLayerEvent = { event: string } & Record<string, Value>;

declare global {
  interface Window {
    dataLayer?: unknown[];
  }
}

/**
 * Parámetros que leen las Variables de capa de datos de GTM. El modelo de datos
 * de GTM conserva el último valor de cada clave entre eventos, así que se
 * reinician a `undefined` en cada envío: un `generate_lead` por WhatsApp no
 * debe heredar el `item_id` o el `service_interest` de un clic anterior.
 */
const TRACKED_PARAMS = [
  "lead_source",
  "service_interest",
  "form_id",
  "cta_location",
  "link_text",
  "link_url",
  "value",
  "currency",
  "content_type",
  "item_id",
  "target",
  "audience_type",
  "request_type",
  "cta",
  "cv_id",
  "cv_label",
] as const;

export function pushEvent(payload: DataLayerEvent) {
  if (typeof window === "undefined") return;
  const message: Record<string, Value> = {};
  for (const key of TRACKED_PARAMS) message[key] = undefined;
  for (const [key, value] of Object.entries(payload)) {
    // Un string vacío llegaría a GA4 como valor real; mejor omitirlo.
    message[key] = value === "" || value === null ? undefined : value;
  }
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(message);
}
