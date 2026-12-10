"use client";

/**
 * Script inline que el navegador ejecuta al parsear el HTML (antes de
 * hidratar). Patrón de la guía de Next 16 "preventing-flash-before-hydration":
 * `text/javascript` en el servidor y `text/plain` en el cliente, para que React
 * no avise por renderizar <script> y no lo re-ejecute en navegaciones.
 */
export function InlineScript({ id, html }: { id: string; html: string }) {
  return (
    <script
      id={id}
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
