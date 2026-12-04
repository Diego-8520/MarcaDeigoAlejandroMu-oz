"use client";

import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { sendGTMEvent } from "@next/third-parties/google";
import { buttonVariants } from "@/components/ui/button";
import { CONTACT } from "@/lib/site";

/**
 * Llamadas a la acción del hero, pensadas para el cliente:
 * contar el proyecto (formulario) o escribir por WhatsApp, que es el canal
 * habitual de un negocio local. El reclutador conserva un acceso visible al CV.
 * Cada clic se envía al dataLayer (`cta_click`) para medir qué canal convierte.
 */
export function HeroCtas() {
  const track = (cta: string) => () => sendGTMEvent({ event: "cta_click", cta, location: "hero" });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/contacto?motivo=servicio"
          onClick={track("contacto")}
          className={buttonVariants({ variant: "signal", size: "lg" })}
        >
          <span>Cuéntame tu proyecto</span>
          <ArrowRight aria-hidden="true" size={16} className="transition-transform duration-500 ease-expo group-hover/btn:translate-x-1" />
        </Link>
        <a
          href={CONTACT.whatsappUrl("Hola Diego, vi tu página y quiero contarte sobre mi negocio.")}
          target="_blank"
          rel="noreferrer"
          onClick={track("whatsapp")}
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <MessageSquare aria-hidden="true" size={15} />
          <span>Escríbeme por WhatsApp</span>
        </a>
      </div>
      <Link
        href="/cv"
        onClick={track("cv")}
        className="link-draw tap self-start text-sm text-ink-muted hover:text-ink"
      >
        ¿Reclutas? Mira mi CV y trayectoria
      </Link>
    </div>
  );
}
