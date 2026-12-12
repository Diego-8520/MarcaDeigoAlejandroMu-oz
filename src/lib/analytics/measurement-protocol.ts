/**
 * Envío de eventos del ciclo comercial a GA4 con el Measurement Protocol.
 *
 * Variables de entorno (Vercel, solo servidor):
 * - GA4_API_SECRET: Administrar → Flujos de datos → [Web] → Secretos de la API
 *   del Measurement Protocol. Sin él, no se envía nada (no rompe el panel).
 * - GA4_MEASUREMENT_ID: opcional, por defecto el de producción.
 */

import { GA4_MEASUREMENT_ID } from "./ga4";

const ENDPOINT = "https://www.google-analytics.com/mp/collect";

export type LeadStatus = "nuevo" | "en-seguimiento" | "calificado" | "descartado" | "ganado" | "perdido" | "cerrado";

export type LeadForTracking = {
  status: LeadStatus;
  gaClientId: string | null;
  gaSessionId: string | null;
  requestType: string;
  leadSource: string | null;
  serviceInterest: string | null;
  lossReason: string | null;
  dealValue: number | null;
  dealCurrency: string | null;
};

type McpEvent = { name: string; params: Record<string, string | number> };

/**
 * Estado del lead → evento recomendado de GA4 (informes "Lead acquisition" y
 * "Lead disqualification and loss"). `nuevo` ya lo envía el navegador como
 * `generate_lead`; `cerrado` es un estado antiguo sin evento.
 */
export function leadStatusEvent(lead: LeadForTracking): McpEvent | null {
  const base: Record<string, string | number> = {};
  if (lead.leadSource) base.lead_source = lead.leadSource;
  if (lead.serviceInterest) base.service_interest = lead.serviceInterest;

  switch (lead.status) {
    case "en-seguimiento":
      return { name: "working_lead", params: base };
    case "calificado":
      return { name: "qualify_lead", params: base };
    case "descartado":
      return {
        name: "disqualify_lead",
        params: { ...base, disqualified_lead_reason: lead.lossReason || "sin_motivo" },
      };
    case "ganado":
      return {
        name: "close_convert_lead",
        params: { ...base, value: lead.dealValue ?? 0, currency: lead.dealCurrency || "COP" },
      };
    case "perdido":
      return {
        name: "close_unconvert_lead",
        params: { ...base, unconvert_lead_reason: lead.lossReason || "sin_motivo" },
      };
    default:
      return null;
  }
}

export type SendResult = { sent: true; event: string } | { sent: false; reason: string };

export async function sendLeadStatusToGa4(lead: LeadForTracking): Promise<SendResult> {
  // Las propuestas laborales no son leads comerciales.
  if (lead.requestType === "empleo") return { sent: false, reason: "propuesta laboral" };
  const statusEvent = leadStatusEvent(lead);
  if (!statusEvent) return { sent: false, reason: "estado sin evento" };
  // Con session_id, GA4 une el evento a la sesión en que se envió el
  // formulario y hereda su fuente / medio / campaña. Sin él, el evento llega
  // como una sesión nueva sin origen.
  const event: McpEvent = lead.gaSessionId
    ? { ...statusEvent, params: { ...statusEvent.params, session_id: lead.gaSessionId } }
    : statusEvent;
  if (!lead.gaClientId) return { sent: false, reason: "lead sin client_id de GA4" };
  const apiSecret = process.env.GA4_API_SECRET;
  if (!apiSecret) return { sent: false, reason: "falta GA4_API_SECRET" };

  const measurementId = process.env.GA4_MEASUREMENT_ID || GA4_MEASUREMENT_ID;
  const url = `${ENDPOINT}?measurement_id=${encodeURIComponent(measurementId)}&api_secret=${encodeURIComponent(apiSecret)}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ client_id: lead.gaClientId, events: [event] }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    // El endpoint responde 2xx aunque el payload sea inválido; para validarlo
    // usar /debug/mp/collect durante pruebas.
    if (!response.ok) return { sent: false, reason: `GA4 respondió ${response.status}` };
    return { sent: true, event: event.name };
  } catch {
    return { sent: false, reason: "no se pudo contactar a GA4" };
  }
}
