import type { Metadata } from "next";
import Link from "next/link";
import { HOME_DESCRIPTION, HOME_TITLE, pageMetadata } from "@/lib/seo";
import { ArrowRight, MapPin } from "lucide-react";
import { getPublishedProjects } from "@/lib/data/projects-queries";
import { getExperiences } from "@/lib/data/experiences-queries";
import { getPublishedTestimonials } from "@/lib/data/testimonials-queries";
import { Reveal, SplitReveal } from "@/components/motion/reveal";
import { Marquee } from "@/components/motion/marquee";
import { DotField } from "@/components/site/dot-field";
import { HeroCtas } from "@/components/site/hero-ctas";
import { WorkIndex } from "@/components/site/work-index";
import { SectionHeading } from "@/components/site/page-header";
import { CapabilitiesPin, type Capability } from "@/components/site/capabilities-pin";
import { TestimonialCarousel } from "@/components/site/testimonial-carousel";
import { JsonLd } from "@/components/seo/json-ld";
import { graph, personNode, profilePageNode } from "@/lib/schema";

export const revalidate = 60;

export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  path: "/",
  absoluteTitle: true,
});

/*
 * Servicios nombrados por el resultado para el cliente, no por la herramienta.
 * Los slugs se mantienen para no romper /servicios ni el formulario de contacto.
 */
const CAPABILITIES: Capability[] = [
  {
    id: "web",
    service: "landing-pages-conversion",
    title: "Tu página web, y la editas tú",
    eyebrow: "Para que te encuentren y te escriban",
    description:
      "Una página rápida en el celular, con botón directo a tu WhatsApp y lista para aparecer en Google. Cambias textos, fotos y precios tú mismo, sin pagarle a nadie cada vez.",
    deliverables: [
      "Sitio o landing page adaptado a celular",
      "Botón y formulario que llegan a tu WhatsApp o correo",
      "Lista para que Google la encuentre y la muestre bien",
      "Editor de contenido y capacitación para usarlo",
    ],
    stack: ["Next.js", "React", "Tailwind CSS"],
  },
  {
    id: "whatsapp",
    service: "automatizacion-integraciones",
    title: "WhatsApp que atiende y organiza",
    eyebrow: "Para que ningún cliente se quede sin respuesta",
    description:
      "Un flujo en WhatsApp que pide los datos, recibe documentos y deja cada solicitud en orden para tu equipo. Cuando hace falta, pasa la conversación a una persona. También automatizo tareas repetitivas: recordatorios, formularios que llenan tu hoja de cálculo y avisos.",
    deliverables: [
      "Flujo guiado con paso a una persona",
      "Cola de solicitudes ordenada para tu equipo",
      "Autorización de datos personales (Ley 1581)",
      "Documentación de cómo funciona",
    ],
    stack: ["WhatsApp Business", "Supabase", "OCR"],
  },
  {
    id: "sistemas",
    service: "aplicaciones-web",
    title: "Sistemas a la medida para ordenar tu operación",
    eyebrow: "Para dejar atrás el Excel y los chats sueltos",
    description:
      "Reúno en un solo lugar las solicitudes, inventarios o clientes que hoy se pierden entre chats y hojas de cálculo. Cada persona de tu equipo ve solo lo que le corresponde.",
    deliverables: [
      "Aplicación web con usuarios y permisos",
      "Tus datos protegidos con permisos por usuario",
      "Reportes de lo que pasa en tu negocio",
      "Código fuente completo y documentado",
    ],
    stack: ["Next.js", "TypeScript", "PostgreSQL"],
  },
];

/* Palabras clave de la franja al pie del hero. */
const HERO_KEYWORDS = [
  "Páginas web",
  "Automatizaciones",
  "WhatsApp",
  "Sistemas a la medida",
  "Next.js",
  "Supabase",
  "Cali, Colombia",
];

/* Pasos tomados de las preguntas frecuentes de /servicios: solo compromisos ya publicados. */
const PROCESS = [
  {
    title: "Me cuentas tu caso",
    body: "Por WhatsApp, correo o el formulario. Te respondo en menos de 24 horas hábiles.",
  },
  {
    title: "Recibes una propuesta cerrada",
    body: "Alcance delimitado, cronograma y precio fijo. Sin costos ocultos.",
  },
  {
    title: "Pagas por etapas",
    body: "Un anticipo para empezar y el resto contra entregas que revisas en un ambiente de prueba antes de publicar.",
  },
  {
    title: "Publicamos y te acompaño",
    body: "Recibes el código completo y un periodo de garantía para resolver cualquier imprevisto.",
  },
];

export default async function HomePage() {
  const [projects, experiences, testimonials] = await Promise.all([
    getPublishedProjects(),
    getExperiences(),
    getPublishedTestimonials(3),
  ]);

  const featuredProjects = projects.filter((p) => p.featured);
  const showcaseProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 4);
  const liveCount = projects.filter((p) => p.status === "live").length;

  // Cargo vigente (sin fecha de fin); si no hay, el más reciente.
  const currentJob = experiences.find((e) => !e.endDate) ?? experiences[0];

  return (
    <>
      <JsonLd data={graph(personNode(), profilePageNode("/", HOME_TITLE))} />
      {/* 1. HERO: qué resuelvo, para quién y cómo contactarme */}
      <section className="relative flex min-h-[100dvh] flex-col overflow-hidden">
        <DotField className="absolute inset-0 h-full w-full [mask-image:radial-gradient(ellipse_at_70%_40%,black_20%,transparent_75%)]" />

        <div className="container-x relative flex flex-1 flex-col justify-center pb-8 pt-[calc(var(--header-h)+2rem)] sm:pb-10 sm:pt-[calc(var(--header-h)+4rem)]">
          <Reveal immediate className="flex items-center gap-2 text-sm text-ink-muted">
            <MapPin aria-hidden="true" size={14} className="text-signal" />
            Desde Cali, Colombia, para cualquier ciudad
          </Reveal>

          {/*
            Un solo H1: nombre (marca) + línea de valor con las palabras que
            busca un cliente. En escritorio la entradilla queda a la derecha.
          */}
          <div className="mt-6 flex flex-col sm:mt-12 lg:grid lg:grid-cols-12 lg:gap-x-6">
            <h1 className="lg:col-span-12 lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:grid lg:grid-cols-subgrid lg:grid-rows-subgrid">
              <SplitReveal as="span" immediate delay={0.15} className="display display-xl block text-ink lg:col-span-12">
                <span className="block">Diego</span>{" "}
                <span className="block">Alejandro</span>{" "}
                <span className="block">
                  Muñoz
                  {/* El punto final es el cursor del logo D·Cursor: parpadea al cargar. */}
                  <span aria-hidden="true" className="brand-cursor" />
                </span>
              </SplitReveal>{" "}
              <span className="mt-8 block border-t border-line pt-6 sm:mt-10 sm:pt-8 lg:col-span-12 lg:grid lg:grid-cols-subgrid">
                <Reveal as="span" immediate delay={0.55} className="block lg:col-span-5">
                  <span className="block font-serif text-[clamp(1.5rem,2.8vw,2.6rem)] italic leading-[1.12] text-ink">
                    Páginas web, automatizaciones y sistemas a la medida para tu negocio
                  </span>
                </Reveal>
              </span>
            </h1>
            <Reveal immediate delay={0.65} className="mt-6 lg:col-span-6 lg:col-start-7 lg:row-start-2 lg:mt-10 lg:border-t lg:border-transparent lg:pt-8">
              <p className="lede max-w-[52ch]">
                Construyo la herramienta que tu negocio necesita, como una página que te traiga clientes, respuestas automáticas en
                WhatsApp o un sistema para organizar pedidos y citas. A tu medida y fácil de usar.
              </p>
              <div className="mt-8">
                <HeroCtas />
              </div>
            </Reveal>
          </div>
        </div>

        {/* Franja de marca: palabras clave que avanzan despacio (Marquee del video-kit). */}
        <div className="relative">
          <Marquee variant="mono" items={HERO_KEYWORDS} duration={60} maxBoost={1.5} label="Lo que hago" />
        </div>
      </section>

      {/* 2. SERVICIOS (scroll horizontal anclado en escritorio) */}
      <section id="servicios" className="border-t border-line py-24 sm:py-32 lg:py-0">
        <CapabilitiesPin items={CAPABILITIES} />
      </section>

      {/* 3. TRABAJO REAL */}
      <section id="proyectos" className="container-x border-t border-line py-24 sm:py-32">
        <SectionHeading
          index="02"
          eyebrow="Trabajo real"
          title={
            <>
              Proyectos <span className="font-serif">reales</span>
            </>
          }
          aside={
            <p className="lede max-w-[60ch]">
              Páginas publicadas para una fundación, un restaurante y una marca deportiva, y un piloto de WhatsApp para organizar las
              solicitudes de una IPS. Puedes abrir cada uno y ver qué problema resolvía.
              {liveCount > 0 && (
                <span className="mt-4 block text-sm text-ink-subtle">
                  {liveCount} {liveCount === 1 ? "sitio en producción" : "sitios en producción"}.
                </span>
              )}
            </p>
          }
        />
        <div className="mt-16">
          <WorkIndex projects={showcaseProjects} />
        </div>
        <div className="mt-10 flex justify-end">
          <Link href="/proyectos" className="tap group inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-ink">
            <span className="link-draw">Ver todos los proyectos ({projects.length})</span>
            <ArrowRight aria-hidden="true" size={14} className="text-signal transition-transform duration-500 ease-expo group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* 4. CÓMO TRABAJO: responde al miedo de contratar a un independiente */}
      <section id="como-trabajo" className="container-x border-t border-line py-24 sm:py-32">
        <SectionHeading
          index="03"
          eyebrow="Cómo trabajo"
          title={
            <>
              Sin sorpresas, <span className="font-serif">de principio a fin</span>
            </>
          }
          aside={
            <p className="lede max-w-[60ch]">
              Trabajas con una sola persona de principio a fin. Sabes cuánto vas a pagar, ves avances antes de pagar cada etapa y el
              código queda en tus manos.
            </p>
          }
        />
        <Reveal as="ol" stagger className="mt-16 grid grid-cols-1 gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {PROCESS.map((step, i) => (
            <li key={step.title} className="flex flex-col gap-6 bg-paper py-8 sm:px-6 sm:first:pl-0 lg:py-10">
              <span className="display text-[clamp(2.5rem,4vw,3.5rem)] leading-none text-signal">{i + 1}</span>
              <div>
                <h3 className="display text-[clamp(1.25rem,1.8vw,1.6rem)] leading-tight text-ink">{step.title}</h3>
                <p className="mt-3 max-w-[38ch] leading-relaxed text-ink-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </Reveal>
        <div className="mt-10 flex justify-end">
          <Link href="/servicios#preguntas" className="tap group inline-flex items-center gap-3 font-mono text-xs uppercase tracking-[0.08em] text-ink">
            <span className="link-draw">Preguntas frecuentes</span>
            <ArrowRight aria-hidden="true" size={14} className="text-signal transition-transform duration-500 ease-expo group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* 5. TESTIMONIOS (solo si hay publicados) */}
      {testimonials.length > 0 && (
        <section className="container-x border-t border-line py-24 sm:py-32">
          <div className="mb-12 flex items-center gap-4 font-mono text-[11px] uppercase tracking-[0.08em]">
            <span className="text-signal">04</span>
            <span className="text-ink-muted">Lo que dicen los clientes</span>
          </div>
          <TestimonialCarousel items={testimonials} />
        </section>
      )}

      {/* 6. QUIÉN ESTÁ DETRÁS: una línea; el detalle vive en /sobre-mi y /experiencia */}
      <section className="container-x border-t border-line py-16 sm:py-20">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-end lg:gap-6">
          <p className="max-w-[62ch] text-lg leading-relaxed text-ink lg:col-span-8">
            Soy desarrollador de software, vivo en Cali y estudio Ingeniería de Sistemas en la UNIAJC. Trabajo en remoto con clientes de cualquier ciudad.
            {currentJob && (
              <>
                {" "}
                Hoy trabajo en {currentJob.company} ({currentJob.position}).
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-x-8 gap-y-3 lg:col-span-4 lg:justify-end">
            <Link href="/sobre-mi" className="link-draw tap text-sm text-ink hover:text-signal">
              Sobre mí
            </Link>
            <Link href="/experiencia" className="link-draw tap text-sm text-ink hover:text-signal">
              Trayectoria y formación
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
