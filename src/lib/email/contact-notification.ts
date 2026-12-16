/**
 * Aviso por correo cada vez que alguien llena el formulario de contacto.
 * Se llama desde `notifyNewContact` (notify-new-contact.ts), que aplica el
 * límite anti-abuso; no llamar directo desde rutas públicas.
 *
 * Cloudflare Email Routing solo recibe y reenvía (contacto@ → Gmail); para
 * enviar se usa Resend (API REST, sin dependencia). El aviso va a
 * contacto@diegoalejandromunoz.com y Cloudflare lo reenvía a Gmail. El
 * Reply-To es el correo del visitante: "Responder" le escribe directo.
 *
 * Variables de entorno (Vercel, solo servidor):
 * - RESEND_API_KEY: obligatoria. Sin ella no se envía nada (el lead igual se
 *   guarda en Supabase).
 * - CONTACT_NOTIFY_TO: opcional, destino. Por defecto contacto@diegoalejandromunoz.com.
 * - CONTACT_NOTIFY_FROM: opcional, remitente (dominio verificado en Resend).
 *   Por defecto "Formulario web <formulario@diegoalejandromunoz.com>".
 */

import { SERVICE_NAMES } from "@/lib/site";
import type { ContactInput } from "@/lib/validation/contact";

const ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_TO = "contacto@diegoalejandromunoz.com";
const DEFAULT_FROM = "Formulario web <formulario@diegoalejandromunoz.com>";

const REQUEST_TYPE_LABELS: Record<ContactInput["requestType"], string> = {
  empleo: "Oportunidad de empleo",
  servicio: "Solicitud de servicio",
  otro: "Otro",
};

const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/** Quita saltos de línea para que nada inyecte cabeceras en el asunto. */
const oneLine = (value: string) => value.replace(/[\r\n]+/g, " ").trim();

export type ContactEmail = { subject: string; text: string; html: string };

export function buildContactEmail(data: ContactInput): ContactEmail {
  const requestLabel = REQUEST_TYPE_LABELS[data.requestType];
  const service = data.serviceInterest ? SERVICE_NAMES[data.serviceInterest] : undefined;
  const origin = [data.utmSource, data.utmMedium, data.utmCampaign].filter(Boolean).join(" / ");

  const rows: [string, string | undefined][] = [
    ["Nombre", data.name],
    ["Correo", data.email],
    ["Empresa", data.company],
    ["Tipo", requestLabel],
    ["Servicio de interés", service],
    ["Origen (UTM)", origin || undefined],
    ["Página de llegada", data.landingPage],
    ["Referente", data.referrer],
  ];
  const filled = rows.filter((row): row is [string, string] => !!row[1]);

  const subject = oneLine(`Nuevo contacto: ${data.name} · ${requestLabel}`).slice(0, 200);

  const text = [
    ...filled.map(([label, value]) => `${label}: ${value}`),
    "",
    "Mensaje:",
    data.message,
    "",
    "Responde a este correo para escribirle directamente.",
  ].join("\n");

  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#111;line-height:1.5">
<h2 style="margin:0 0 16px">Nuevo mensaje desde el formulario</h2>
<table cellpadding="6" style="border-collapse:collapse">
${filled
  .map(
    ([label, value]) =>
      `<tr><td style="color:#666;vertical-align:top">${escapeHtml(label)}</td><td><strong>${escapeHtml(value)}</strong></td></tr>`,
  )
  .join("\n")}
</table>
<h3 style="margin:24px 0 8px">Mensaje</h3>
<p style="white-space:pre-wrap;margin:0;padding:12px;background:#f5f5f5;border-radius:6px">${escapeHtml(data.message)}</p>
<p style="color:#666;font-size:13px;margin-top:24px">Responde a este correo para escribirle directamente a ${escapeHtml(data.email)}.</p>
</body></html>`;

  return { subject, text, html };
}

export type NotifyResult = { sent: true } | { sent: false; reason: string };

/** Envía el aviso. Nunca lanza: un fallo de correo no debe perder el lead. */
export async function sendContactNotification(data: ContactInput): Promise<NotifyResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, reason: "falta RESEND_API_KEY" };

  const { subject, text, html } = buildContactEmail(data);
  try {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.CONTACT_NOTIFY_FROM || DEFAULT_FROM,
        to: [process.env.CONTACT_NOTIFY_TO || DEFAULT_TO],
        reply_to: data.email,
        subject,
        text,
        html,
      }),
    });
    if (!response.ok) {
      const reason = `Resend ${response.status}: ${(await response.text()).slice(0, 300)}`;
      console.error("[contacto] no se envió el aviso por correo:", reason);
      return { sent: false, reason };
    }
    return { sent: true };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    console.error("[contacto] no se envió el aviso por correo:", reason);
    return { sent: false, reason };
  }
}
