"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, MessageSquare } from "lucide-react";
import { Reveal, SplitReveal } from "@/components/motion/reveal";
import { TypeLabel } from "@/components/motion/type-label";
import { buttonVariants } from "@/components/ui/button";
import { contactHrefFromPath, sanitizeFromPath } from "@/lib/not-found";

/**
 * Página 404 del sitio público: dice qué ruta falló y ofrece dos salidas,
 * volver al inicio o dejar un mensaje (el formulario llega con la ruta rota).
 */
export function NotFoundView() {
  const pathname = usePathname();
  const path = sanitizeFromPath(pathname);

  return (
    <section
      data-cta-location="404"
      className="container-x flex min-h-[80dvh] flex-col justify-center pb-24 pt-[calc(var(--header-h)+3.5rem)] sm:pt-[calc(var(--header-h)+6rem)]"
    >
      <Reveal immediate className="flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.08em]">
        <span className="text-signal">404</span>
        <span aria-hidden="true" className="h-px w-10 bg-line-focus" />
        <TypeLabel className="text-ink-muted">Página no encontrada</TypeLabel>
      </Reveal>

      <SplitReveal as="h1" immediate delay={0.1} className="display display-lg mt-8 text-ink sm:mt-10">
        <span className="block">Esta página</span>{" "}
        <span className="block">
          no existe
          <span aria-hidden="true" className="brand-cursor" />
        </span>
      </SplitReveal>

      <Reveal immediate delay={0.4} className="mt-12 border-t border-line pt-8 sm:mt-16">
        <p className="lede max-w-[56ch]">
          {path ? (
            <>
              La dirección <code className="break-all font-mono text-base text-ink">{path}</code> no lleva a ningún lado.
            </>
          ) : (
            "Esta dirección no lleva a ningún lado."
          )}{" "}
          Puede que el enlace esté mal escrito o que la página ya no exista.
        </p>

        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link href="/" className={buttonVariants({ variant: "signal", size: "lg" })}>
            <span>Volver al inicio</span>
            <ArrowRight aria-hidden="true" size={16} className="transition-transform duration-500 ease-expo group-hover/btn:translate-x-1" />
          </Link>
          <Link href={contactHrefFromPath(path)} className={buttonVariants({ variant: "outline", size: "lg" })}>
            <MessageSquare aria-hidden="true" size={15} />
            <span>Dejar un mensaje</span>
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
