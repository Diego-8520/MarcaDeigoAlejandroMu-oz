"use client";

import Link from "next/link";
import { ArrowRight, MessageSquare } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { CONTACT } from "@/lib/site";

/**
 * Llamadas a la acción del hero, pensadas para el cliente:
 * contar el proyecto (formulario) o escribir por WhatsApp, que es el canal
 * habitual de un negocio local. El reclutador conserva un acceso visible al CV.
 * La medición de cada clic la hace AnalyticsTracker por delegación
 * (`data-cta-location="hero"`): contacto → cta_click, WhatsApp → generate_lead,
 * CV → view_recruiter_profile.
 */
export function HeroCtas() {
  return (
    <div data-cta-location="hero" className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/contacto?motivo=servicio"
          className={buttonVariants({ variant: "signal", size: "lg" })}
        >
          <span>Cuéntame tu proyecto</span>
          <ArrowRight aria-hidden="true" size={16} className="transition-transform duration-500 ease-expo group-hover/btn:translate-x-1" />
        </Link>
        <a
          href={CONTACT.whatsappUrl("Hola Diego, vi tu página y quiero contarte sobre mi negocio.")}
          target="_blank"
          rel="noreferrer"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          <MessageSquare aria-hidden="true" size={15} />
          <span>Escríbeme por WhatsApp</span>
        </a>
      </div>
      <Link
        href="/cv"
        className="link-draw tap self-start text-sm text-ink-muted hover:text-ink"
      >
        ¿Reclutas? Mira mi CV y trayectoria
      </Link>
    </div>
  );
}
