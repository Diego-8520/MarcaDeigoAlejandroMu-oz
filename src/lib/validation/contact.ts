import { z } from "zod";
import { SERVICE_NAMES } from "@/lib/site";

const SERVICE_SLUGS = Object.keys(SERVICE_NAMES) as [keyof typeof SERVICE_NAMES, ...(keyof typeof SERVICE_NAMES)[]];

/** Texto opcional de trazabilidad: vacío → undefined, recortado a `max`. */
const trackingText = (max: number) =>
  z.preprocess(
    (value) => (typeof value === "string" && value.trim() ? value.trim().slice(0, max) : undefined),
    z.string().optional(),
  );

/**
 * Datos de atribución capturados en segundo plano (nunca se le piden al
 * visitante). Son opcionales y tolerantes: un valor raro se descarta en vez de
 * bloquear el envío del formulario.
 */
export const contactTrackingSchema = z.object({
  gaClientId: z.preprocess(
    (value) => (typeof value === "string" && /^\d{1,20}\.\d{1,20}$/.test(value) ? value : undefined),
    z.string().optional(),
  ),
  gaSessionId: z.preprocess(
    (value) => (typeof value === "string" && /^\d{1,20}$/.test(value) ? value : undefined),
    z.string().optional(),
  ),
  utmSource: trackingText(200),
  utmMedium: trackingText(200),
  utmCampaign: trackingText(200),
  utmContent: trackingText(200),
  utmTerm: trackingText(200),
  landingPage: trackingText(500),
  referrer: trackingText(500),
  serviceInterest: z.preprocess(
    (value) => (typeof value === "string" && (SERVICE_SLUGS as string[]).includes(value) ? value : undefined),
    z.enum(SERVICE_SLUGS).optional(),
  ),
});

export const contactSchema = z
  .object({
    name: z.string().min(2, "Ingresa tu nombre completo."),
    email: z.string().email("Ingresa un correo válido."),
    company: z.string().optional(),
    requestType: z.enum(["empleo", "servicio", "otro"], {
      message: "Selecciona una opción.",
    }),
    message: z.string().min(10, "Cuéntame un poco más (mínimo 10 caracteres)."),
  })
  .extend(contactTrackingSchema.shape);

export type ContactInput = z.infer<typeof contactSchema>;

/** Identificador del formulario principal (parámetro `form_id` en GA4). */
export const CONTACT_FORM_ID = "contacto_principal";

/** Columnas de `contacts` para un lead nuevo del formulario. */
export function contactInsertRow(data: ContactInput) {
  return {
    name: data.name,
    email: data.email,
    company: data.company ?? null,
    request_type: data.requestType,
    message: data.message,
    status: "nuevo",
    lead_source: "formulario",
    form_id: CONTACT_FORM_ID,
    service_interest: data.serviceInterest ?? null,
    ga_client_id: data.gaClientId ?? null,
    ga_session_id: data.gaSessionId ?? null,
    utm_source: data.utmSource ?? null,
    utm_medium: data.utmMedium ?? null,
    utm_campaign: data.utmCampaign ?? null,
    utm_content: data.utmContent ?? null,
    utm_term: data.utmTerm ?? null,
    landing_page: data.landingPage ?? null,
    referrer: data.referrer ?? null,
  };
}
