/**
 * Consent Mode v2: estados por defecto, definidos antes de cargar GTM.
 *
 * - Unión Europea / EEE, Reino Unido y Suiza: todo `denied` hasta que un CMP
 *   certificado (Cookiebot, CookieYes, Complianz…) lo actualice con
 *   `gtag('consent', 'update', …)`. Sin CMP, GA4 solo recibe pings anónimos
 *   sin cookies (modelado), que es lo que exige el GDPR.
 * - Resto del mundo (Colombia y Latinoamérica, el público principal):
 *   analítica permitida; publicidad denegada porque el sitio no usa Google
 *   Ads. Si algún día se activan campañas, revisar `ad_*` aquí y en el CMP.
 *
 * GA4 no guarda direcciones IP. El aviso de tratamiento de datos (Ley 1581)
 * sigue siendo responsabilidad del sitio.
 */

// Códigos ISO 3166-1 de la UE, EEE (IS, LI, NO), Reino Unido y Suiza.
export const CONSENT_REGIONS = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV",
  "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
] as const;

export const CONSENT_DEFAULTS_SCRIPT = `
window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'denied',
  wait_for_update: 500,
  region: ${JSON.stringify(CONSENT_REGIONS)}
});
gtag('consent', 'default', {
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
  analytics_storage: 'granted'
});
gtag('set', 'ads_data_redaction', true);
`.trim();
