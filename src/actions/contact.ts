"use server";

import { contactInsertRow, contactSchema } from "@/lib/validation/contact";
import { createClient } from "@/lib/supabase/server";
import { sendContactNotification } from "@/lib/email/contact-notification";
import { after } from "next/server";

export type ContactActionState = {
  status: "idle" | "success" | "error";
  message?: string;
};

const field = (formData: FormData, key: string) => formData.get(key) ?? undefined;

export async function submitContact(
  _prevState: ContactActionState,
  formData: FormData
): Promise<ContactActionState> {
  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    company: formData.get("company") || undefined,
    requestType: formData.get("requestType"),
    message: formData.get("message"),
    // Trazabilidad añadida por el cliente en segundo plano (Fase 3).
    gaClientId: field(formData, "ga_client_id"),
    gaSessionId: field(formData, "ga_session_id"),
    utmSource: field(formData, "utm_source"),
    utmMedium: field(formData, "utm_medium"),
    utmCampaign: field(formData, "utm_campaign"),
    utmContent: field(formData, "utm_content"),
    utmTerm: field(formData, "utm_term"),
    landingPage: field(formData, "landing_page"),
    referrer: field(formData, "referrer"),
    serviceInterest: field(formData, "service_interest"),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: parsed.error.issues[0]?.message ?? "Revisa los datos del formulario.",
    };
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("contacts").insert(contactInsertRow(parsed.data));

    if (error) throw error;

    // Aviso por correo tras responder: no retrasa ni bloquea el envío.
    const lead = parsed.data;
    after(() => sendContactNotification(lead));

    return { status: "success", message: "Mensaje enviado. Te responderé pronto." };
  } catch {
    return {
      status: "error",
      message: "No se pudo enviar el mensaje. Intenta de nuevo o escribe directamente por correo.",
    };
  }
}
