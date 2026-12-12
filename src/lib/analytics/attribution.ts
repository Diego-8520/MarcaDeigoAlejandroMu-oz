/**
 * Atribución de marketing capturada en el navegador, sin pedirle nada al
 * visitante. Se guarda la primera página de la sesión (landing), el referrer
 * externo y los UTM de entrada en `sessionStorage`, y se adjunta al enviar el
 * formulario de contacto para que cada lead en Supabase sepa de dónde vino.
 */

import { GA4_MEASUREMENT_ID } from "./ga4";

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

export type Attribution = Partial<Record<(typeof UTM_KEYS)[number] | "landing_page" | "referrer", string>>;

const STORAGE_KEY = "dam_attribution";
const MAX_LEN = 500;

function read(): Attribution | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Attribution) : null;
  } catch {
    return null;
  }
}

/**
 * Registra la atribución de entrada una sola vez por sesión del navegador. Si
 * el visitante vuelve a entrar con UTM nuevos en la misma pestaña, ganan los
 * nuevos (es una nueva campaña), igual que hace GA4 con las sesiones.
 */
export function captureAttribution() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const utms: Attribution = {};
  for (const key of UTM_KEYS) {
    const value = url.searchParams.get(key);
    if (value) utms[key] = value.toLowerCase().slice(0, MAX_LEN);
  }
  const hasUtms = Object.keys(utms).length > 0;
  const current = read();
  if (current && !hasUtms) return;

  const referrer = document.referrer;
  const externalReferrer = referrer && !referrer.startsWith(window.location.origin) ? referrer : undefined;

  const next: Attribution = {
    ...utms,
    landing_page: `${url.pathname}${url.search}`.slice(0, MAX_LEN),
    referrer: externalReferrer?.slice(0, MAX_LEN),
  };
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Navegación privada sin storage: se pierde la atribución, no el formulario.
  }
}

export function getAttribution(): Attribution {
  if (typeof window === "undefined") return {};
  return read() ?? {};
}

/**
 * `client_id` de GA4 a partir de la cookie `_ga` (GA1.1.XXXXXXXXXX.YYYYYYYYYY
 * → XXXXXXXXXX.YYYYYYYYYY). Sin consentimiento de analítica la cookie no
 * existe y se devuelve null: el lead se guarda igual, sin vínculo con GA4.
 */
export function getGaClientId(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(/(?:^|;\s*)_ga=([^;]+)/);
  if (!match) return null;
  const parts = decodeURIComponent(match[1]).split(".");
  if (parts.length >= 4 && /^\d+$/.test(parts[2]) && /^\d+$/.test(parts[3])) {
    return `${parts[2]}.${parts[3]}`;
  }
  return null;
}

/**
 * `session_id` de GA4 a partir de la cookie `_ga_<ID>` (sin el prefijo "G-").
 * Admite los dos formatos que escribe gtag:
 * - GS1.1.1700000000.3.1.1700000100.0.0.0 → 1700000000
 * - GS2.1.s1700000000$o3$g1$t1700000100$j60$l0$h0 → 1700000000
 * Sin consentimiento de analítica la cookie no existe y se devuelve null.
 */
export function getGaSessionId(measurementId: string = GA4_MEASUREMENT_ID): string | null {
  if (typeof document === "undefined") return null;
  const name = `_ga_${measurementId.replace(/^G-/, "")}`;
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? parseGaSessionCookie(decodeURIComponent(match[1])) : null;
}

export function parseGaSessionCookie(value: string): string | null {
  const body = value.replace(/^GS\d+\.\d+\./, "");
  if (body === value) return null;
  const id = body.includes("$")
    ? body.split("$").find((part) => /^s\d+$/.test(part))?.slice(1)
    : body.split(".")[0];
  return id && /^\d{1,20}$/.test(id) ? id : null;
}
