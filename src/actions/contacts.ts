"use server";

import { requireDashboardUser } from "@/lib/integrations/auth";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  CONTACT_COLUMNS,
  CONTACT_STATUSES,
  STATUSES_WITH_REASON,
  STATUS_WITH_VALUE,
  mapContact,
  type ContactStatus,
} from "@/lib/data/contacts-queries";
import { sendLeadStatusToGa4 } from "@/lib/analytics/measurement-protocol";

export type ContactActionState = {
  status: "success" | "error";
  message: string;
};

async function ensureAuthenticated() {
  await requireDashboardUser();
}

function isContactStatus(status: string): status is ContactStatus {
  return CONTACT_STATUSES.includes(status as ContactStatus);
}

export type StatusDetails = {
  /** Motivo de descarte o pérdida (obligatorio en "descartado" y "perdido"). */
  reason?: string;
  /** Valor y moneda del proyecto (obligatorios en "ganado"). */
  value?: number;
  currency?: string;
};

/**
 * Cambia el estado del lead y lo envía a GA4 (Measurement Protocol) para
 * poblar los informes de leads. Un fallo al enviar a GA4 no revierte el
 * cambio en Supabase: se informa en el mensaje.
 */
export async function updateContactStatus(
  id: string,
  status: string,
  details: StatusDetails = {},
): Promise<ContactActionState> {
  try {
    await ensureAuthenticated();
    if (!isContactStatus(status))
      return { status: "error", message: "Estado no válido." };

    const reason = details.reason?.trim().slice(0, 200) || null;
    if (STATUSES_WITH_REASON.includes(status) && !reason)
      return { status: "error", message: "Indica el motivo del descarte o la pérdida." };

    let value: number | null = null;
    let currency: string | null = null;
    if (status === STATUS_WITH_VALUE) {
      value = Number(details.value);
      currency = details.currency === "USD" ? "USD" : details.currency === "COP" ? "COP" : null;
      if (!Number.isFinite(value) || value < 0 || !currency)
        return { status: "error", message: "Indica el valor del proyecto y la moneda (COP o USD)." };
    }

    const { data, error } = await createAdminClient()
      .from("contacts")
      .update({
        status,
        status_changed_at: new Date().toISOString(),
        // Solo se conserva el dato que corresponde al estado actual.
        loss_reason: STATUSES_WITH_REASON.includes(status) ? reason : null,
        deal_value: value,
        deal_currency: currency,
      })
      .eq("id", id)
      .select(CONTACT_COLUMNS)
      .single();
    if (error) throw error;
    revalidatePath("/dashboard/contactos");

    const contact = mapContact(data as unknown as Parameters<typeof mapContact>[0]);
    const ga4 = await sendLeadStatusToGa4({
      status,
      gaClientId: contact.gaClientId,
      gaSessionId: contact.gaSessionId,
      requestType: contact.requestType,
      leadSource: contact.leadSource,
      serviceInterest: contact.serviceInterest,
      lossReason: contact.lossReason,
      dealValue: contact.dealValue,
      dealCurrency: contact.dealCurrency,
    });
    const ga4Note = ga4.sent ? ` Enviado a GA4 (${ga4.event}).` : ` No enviado a GA4: ${ga4.reason}.`;
    return { status: "success", message: `Estado actualizado.${ga4Note}` };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el estado.",
    };
  }
}

export async function updateContactNotes(
  id: string,
  notes: string,
): Promise<ContactActionState> {
  try {
    await ensureAuthenticated();
    const { error } = await createAdminClient()
      .from("contacts")
      .update({ notes: notes.trim() || null })
      .eq("id", id);
    if (error) throw error;
    revalidatePath("/dashboard/contactos");
    return { status: "success", message: "Notas guardadas." };
  } catch (error) {
    return {
      status: "error",
      message:
        error instanceof Error
          ? error.message
          : "No se pudieron guardar las notas.",
    };
  }
}
