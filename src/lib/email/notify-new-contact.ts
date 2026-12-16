/**
 * Punto único para avisar por correo de un lead nuevo, con límite anti-abuso.
 *
 * El formulario y `/api/contact` son públicos: sin límite, cualquiera podría
 * inundar el buzón y agotar la cuota de Resend. El conteo se hace sobre la
 * tabla `contacts` (la fila ya está insertada), así que vale entre todas las
 * instancias serverless. Pasado el límite el lead se guarda igual; solo se
 * omite el correo.
 */

import { createAdminClient } from "@/lib/supabase/admin";
import type { ContactInput } from "@/lib/validation/contact";
import { sendContactNotification, type NotifyResult } from "./contact-notification";

export const NOTIFY_WINDOW_MS = 60 * 60 * 1000;
/** Máximo de avisos por mismo correo de visitante en la ventana. */
export const MAX_PER_EMAIL = 3;
/** Máximo de avisos en total en la ventana (todos los visitantes). */
export const MAX_GLOBAL = 20;

export type RecentCounts = { sameEmail: number; total: number };

/** Los conteos incluyen el lead recién insertado. */
export function exceedsNotifyLimit({ sameEmail, total }: RecentCounts): string | null {
  if (sameEmail > MAX_PER_EMAIL) return `más de ${MAX_PER_EMAIL} envíos del mismo correo en 1 h`;
  if (total > MAX_GLOBAL) return `más de ${MAX_GLOBAL} envíos en 1 h`;
  return null;
}

async function countRecent(email: string): Promise<RecentCounts> {
  const since = new Date(Date.now() - NOTIFY_WINDOW_MS).toISOString();
  const db = createAdminClient();
  const [byEmail, all] = await Promise.all([
    db.from("contacts").select("id", { count: "exact", head: true }).eq("email", email).gte("created_at", since),
    db.from("contacts").select("id", { count: "exact", head: true }).gte("created_at", since),
  ]);
  if (byEmail.error) throw byEmail.error;
  if (all.error) throw all.error;
  return { sameEmail: byEmail.count ?? 0, total: all.count ?? 0 };
}

/** Pensado para `after()`: nunca lanza. */
export async function notifyNewContact(lead: ContactInput): Promise<NotifyResult> {
  try {
    const limited = exceedsNotifyLimit(await countRecent(lead.email));
    if (limited) {
      console.warn("[contacto] aviso por correo omitido:", limited);
      return { sent: false, reason: limited };
    }
  } catch (error) {
    // Sin conteo no hay forma de saber si es abuso: mejor no enviar.
    const reason = `no se pudo verificar el límite: ${error instanceof Error ? error.message : String(error)}`;
    console.error("[contacto] aviso por correo omitido:", reason);
    return { sent: false, reason };
  }
  return sendContactNotification(lead);
}
