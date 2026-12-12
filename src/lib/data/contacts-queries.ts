import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Ciclo de vida del lead. Cada cambio (salvo "nuevo" y el antiguo "cerrado")
 * se envía a GA4 por Measurement Protocol: ver lib/analytics/measurement-protocol.
 */
export const CONTACT_STATUSES = [
  "nuevo",
  "en-seguimiento",
  "calificado",
  "descartado",
  "ganado",
  "perdido",
  "cerrado",
] as const;

export type ContactStatus = (typeof CONTACT_STATUSES)[number];

export const CONTACT_STATUS_LABELS: Record<ContactStatus, string> = {
  nuevo: "nuevo",
  "en-seguimiento": "en seguimiento",
  calificado: "calificado",
  descartado: "descartado (no califica)",
  ganado: "ganado (cliente)",
  perdido: "perdido",
  cerrado: "cerrado (antiguo)",
};

/** Estados que exigen un motivo, y estado que exige valor del proyecto. */
export const STATUSES_WITH_REASON: readonly ContactStatus[] = ["descartado", "perdido"];
export const STATUS_WITH_VALUE: ContactStatus = "ganado";

/** Sugerencias de motivo; se acepta texto libre. */
export const LOSS_REASON_SUGGESTIONS = [
  "presupuesto_bajo",
  "no_responde",
  "fuera_de_alcance",
  "eligio_otro_proveedor",
  "proyecto_pospuesto",
  "solo_curiosidad",
] as const;

export type Contact = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  requestType: string;
  message: string;
  status: string;
  notes: string | null;
  createdAt: string;
  leadSource: string | null;
  serviceInterest: string | null;
  gaClientId: string | null;
  gaSessionId: string | null;
  utmSource: string | null;
  utmMedium: string | null;
  utmCampaign: string | null;
  landingPage: string | null;
  referrer: string | null;
  lossReason: string | null;
  dealValue: number | null;
  dealCurrency: string | null;
};

type ContactRow = {
  id: string;
  name: string;
  email: string;
  company: string | null;
  request_type: string;
  message: string;
  status: string;
  notes: string | null;
  created_at: string;
  lead_source: string | null;
  service_interest: string | null;
  ga_client_id: string | null;
  ga_session_id: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  landing_page: string | null;
  referrer: string | null;
  loss_reason: string | null;
  deal_value: number | string | null;
  deal_currency: string | null;
};

export const CONTACT_COLUMNS =
  "id,name,email,company,request_type,message,status,notes,created_at,lead_source,service_interest,ga_client_id,ga_session_id,utm_source,utm_medium,utm_campaign,landing_page,referrer,loss_reason,deal_value,deal_currency";

export function mapContact(row: ContactRow): Contact {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    company: row.company,
    requestType: row.request_type,
    message: row.message,
    status: row.status,
    notes: row.notes,
    createdAt: row.created_at,
    leadSource: row.lead_source,
    serviceInterest: row.service_interest,
    gaClientId: row.ga_client_id,
    gaSessionId: row.ga_session_id,
    utmSource: row.utm_source,
    utmMedium: row.utm_medium,
    utmCampaign: row.utm_campaign,
    landingPage: row.landing_page,
    referrer: row.referrer,
    lossReason: row.loss_reason,
    // PostgREST devuelve numeric como string.
    dealValue: row.deal_value === null ? null : Number(row.deal_value),
    dealCurrency: row.deal_currency,
  };
}

export async function getContactsAdmin(status?: string): Promise<Contact[]> {
  const supabase = createAdminClient();
  let query = supabase
    .from("contacts")
    .select(CONTACT_COLUMNS)
    .order("created_at", { ascending: false });
  if (status) query = query.eq("status", status);
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as ContactRow[]).map(mapContact);
}
