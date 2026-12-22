"use client";

import { useActionState, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, ArrowRight, MessageSquare, RefreshCw } from "lucide-react";
import { submitContact, type ContactActionState } from "@/actions/contact";
import { pushEvent } from "@/lib/analytics/datalayer";
import { getAttribution, getGaClientId, getGaSessionId, UTM_KEYS } from "@/lib/analytics/attribution";
import { CONTACT_FORM_ID } from "@/lib/validation/contact";
import { Button, buttonVariants } from "@/components/ui/button";
import { CONTACT, SERVICE_NAMES, isServiceSlug } from "@/lib/site";
import { cn } from "@/lib/utils";
import { brokenLinkMessage, sanitizeFromPath } from "@/lib/not-found";

const initialState: ContactActionState = { status: "idle" };

type IntentType = "empleo" | "servicio" | "otro";

const INTENTS: { id: IntentType; title: string; desc: string }[] = [
  { id: "empleo", title: "Propuesta laboral", desc: "Contratación para equipo" },
  { id: "servicio", title: "Desarrollo de proyecto", desc: "Cotizar software / app" },
  { id: "otro", title: "Consulta general", desc: "Colaboración / otro" },
];

const FIELD =
  "peer w-full border-0 border-b border-line-focus bg-transparent px-0 pb-3 pt-2 text-lg text-ink placeholder:text-ink-subtle outline-none transition-colors focus:border-signal focus-visible:outline-none";
const LABEL = "block font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted";

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(submitContact, initialState);
  const searchParams = useSearchParams();

  const prefillMotivo = (searchParams?.get("motivo") as IntentType) ?? "servicio";
  // Solo servicios conocidos: un parámetro arbitrario no se copia al mensaje.
  const servicioParam = searchParams?.get("servicio");
  const serviceSlug = isServiceSlug(servicioParam) ? servicioParam : null;
  const prefillServicio = serviceSlug ? SERVICE_NAMES[serviceSlug] : null;
  const prefillProyecto = searchParams?.get("proyecto");
  // Ruta rota desde la página 404 (solo rutas internas cortas).
  const prefillDesde = sanitizeFromPath(searchParams?.get("desde"));

  const [selectedIntent, setSelectedIntent] = useState<IntentType>(
    prefillMotivo === "empleo" || prefillMotivo === "otro" ? prefillMotivo : "servicio",
  );

  const defaultMessage = prefillDesde
    ? brokenLinkMessage(prefillDesde)
    : prefillProyecto
    ? `Hola Diego, vi tu proyecto "${prefillProyecto}" y me gustaría discutir una solución similar para mi empresa...`
    : prefillServicio
      ? `Hola Diego, me interesa consultar y cotizar el servicio «${prefillServicio}»...`
      : "";

  // Trazabilidad invisible para el visitante: client_id de GA4, UTM, landing y
  // referrer viajan con el envío y quedan en la fila de Supabase (Fase 3).
  const submitWithAttribution = (formData: FormData) => {
    const attribution = getAttribution();
    for (const key of [...UTM_KEYS, "landing_page", "referrer"] as const) {
      const value = attribution[key];
      if (value) formData.set(key, value);
    }
    const clientId = getGaClientId();
    if (clientId) formData.set("ga_client_id", clientId);
    const sessionId = getGaSessionId();
    if (sessionId) formData.set("ga_session_id", sessionId);
    if (serviceSlug) formData.set("service_interest", serviceSlug);
    formAction(formData);
  };

  // Conversión para GA4 vía GTM, solo tras la confirmación de Supabase.
  // Las propuestas laborales no son leads comerciales: van como interacción
  // de reclutador para no inflar el evento clave `generate_lead`.
  useEffect(() => {
    if (state.status !== "success") return;
    if (selectedIntent === "empleo") {
      pushEvent({
        event: "view_recruiter_profile",
        target: "formulario_contacto",
        audience_type: "recruiter",
        form_id: CONTACT_FORM_ID,
      });
      return;
    }
    pushEvent({
      event: "generate_lead",
      lead_source: "formulario",
      form_id: CONTACT_FORM_ID,
      service_interest: serviceSlug ?? undefined,
      request_type: selectedIntent,
      cta_location: "contacto",
    });
    // Solo al pasar a "success"; selectedIntent ya es el valor enviado.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  if (state.status === "success") {
    return (
      <div role="status" className="border-t-2 border-signal pt-10">
        <p className="eyebrow text-signal">Mensaje recibido</p>
        <h3 className="display display-sm mt-4 text-ink">
          Gracias. <span className="font-serif">Te respondo pronto.</span>
        </h3>
        <p className="mt-6 max-w-[56ch] leading-relaxed text-ink-muted">
          {state.message || "Gracias por escribirme. Revisaré los detalles y te responderé a tu correo en menos de 24 horas."}
        </p>
        {/* Aviso posterior a un lead ya contado: no se mide como lead nuevo. */}
        <div data-analytics="off" className="mt-10 flex flex-wrap items-center gap-4">
          <a
            href={CONTACT.whatsappUrl("Hola Diego, acabo de enviarte un mensaje a través de tu sitio web.")}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "signal", size: "md" })}
          >
            <MessageSquare aria-hidden="true" size={14} />
            <span>Avisar por WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em] text-ink-muted hover:text-ink"
          >
            <RefreshCw aria-hidden="true" size={12} />
            Enviar otro mensaje
          </button>
        </div>
      </div>
    );
  }

  return (
    <form action={submitWithAttribution} className="space-y-12">

      <fieldset>
        <legend className={LABEL}>01 — ¿Cuál es el motivo de tu contacto? *</legend>
        <div className="mt-4 grid grid-cols-1 gap-px bg-line sm:grid-cols-3">
          {INTENTS.map((item) => {
            const isChecked = selectedIntent === item.id;
            return (
              <label
                key={item.id}
                className={cn(
                  "relative flex cursor-pointer select-none flex-col gap-2 p-5 transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:-outline-offset-2 has-[input:focus-visible]:outline-signal",
                  isChecked ? "bg-signal text-signal-ink" : "bg-paper text-ink hover:bg-surface",
                )}
              >
                <input
                  type="radio"
                  name="requestType"
                  value={item.id}
                  checked={isChecked}
                  onChange={() => setSelectedIntent(item.id)}
                  className="sr-only"
                />
                <span className="display text-xl leading-none">{item.title}</span>
                <span className={cn("font-mono text-[11px] uppercase tracking-[0.06em]", isChecked ? "text-signal-ink/70" : "text-ink-muted")}>
                  {item.desc}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div className="grid gap-12 sm:grid-cols-2 sm:gap-8">
        <div>
          <label htmlFor="name" className={LABEL}>
            02 — Tu nombre o empresa *
          </label>
          <input id="name" name="name" required autoComplete="name" placeholder="Sofía Gómez o TechCorp" className={FIELD} />
        </div>
        <div>
          <label htmlFor="email" className={LABEL}>
            03 — Correo electrónico *
          </label>
          <input id="email" name="email" type="email" required autoComplete="email" placeholder="tu@empresa.com" className={FIELD} />
        </div>
      </div>

      <div>
        <label htmlFor="company" className={LABEL}>
          04 — Empresa, startup o enlace web <span className="text-ink-subtle">(opcional)</span>
        </label>
        <input id="company" name="company" autoComplete="organization" placeholder="https://miempresa.com" className={FIELD} />
      </div>

      <div>
        <label htmlFor="message" className={LABEL}>
          05 — Detalle del mensaje *
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={5}
          defaultValue={defaultMessage}
          placeholder="Describe brevemente el alcance del proyecto, las tecnologías requeridas o la posición que buscas cubrir..."
          className={cn(FIELD, "resize-y leading-relaxed")}
        />
      </div>

      {state.status === "error" && (
        <div role="alert" className="flex items-start gap-3 border-l-2 border-red-400 bg-red-950/30 p-4 font-mono text-xs text-red-300">
          <AlertCircle aria-hidden="true" size={15} className="mt-0.5 flex-none" />
          <span>{state.message}</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-6 border-t border-line pt-8">
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-ink-subtle">Respuesta personal en menos de 24 h</p>
        <Button type="submit" variant="signal" size="lg" isLoading={isPending} rightIcon={<ArrowRight aria-hidden="true" size={15} />}>
          {isPending ? "Enviando mensaje..." : "Enviar mensaje"}
        </Button>
      </div>
    </form>
  );
}
