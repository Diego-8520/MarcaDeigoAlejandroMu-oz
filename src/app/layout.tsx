import type { Metadata } from "next";
import { Archivo, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import {
  DEFAULT_OG_IMAGE,
  HOME_DESCRIPTION,
  HOME_TITLE,
  SITE_LOCALE,
  SITE_NAME,
  SITE_URL,
} from "@/lib/seo";
import { graph, personRef, websiteNode } from "@/lib/schema";
import { JsonLd } from "@/components/seo/json-ld";
import { InlineScript } from "@/components/analytics/inline-script";

// Las tres familias aparecen en la primera pantalla (titular, rol en serif,
// datos en mono), así que las tres se precargan: medido con Lighthouse móvil,
// quitar la precarga de serif y mono subía el FCP ~0,4 s y causaba CLS por el
// cambio de fuente. Lo que sí se recorta son estilos y pesos sin uso.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
  // En el sitio solo aparece en cursiva (acentos de titulares, citas, capitulares).
  style: "italic",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  // Pesos realmente usados en etiquetas y datos.
  weight: ["400", "500"],
  display: "swap",
});

// Activa el modo de movimiento antes del primer pintado. Sin JS o con
// prefers-reduced-motion el contenido queda visible y estático.
const motionBootScript = `(function(){var d=document.documentElement;d.classList.add('js');try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){d.classList.add('js-motion');if(location.pathname==='/'){d.classList.add('boot');setTimeout(function(){d.classList.remove('boot')},3000)}try{if(!sessionStorage.getItem('dam-logo')){d.classList.add('logo-intro');sessionStorage.setItem('dam-logo','1')}}catch(e){}}}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: HOME_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: HOME_DESCRIPTION,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  // Safari en iPhone convierte teléfonos, direcciones y fechas en enlaces antes
  // de hidratar; ese cambio al DOM hace que React rehaga la página.
  formatDetection: { telephone: false, address: false, email: false, date: false },
  // Sin canonical ni og:url aquí: cada página declara los suyos (pageMetadata).
  // Un canonical en el layout raíz lo heredarían todas las rutas.
  openGraph: {
    type: "website",
    locale: SITE_LOCALE,
    siteName: SITE_NAME,
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    images: [DEFAULT_OG_IMAGE],
  },
};

// En todas las páginas: el sitio y una referencia a su autor. Cada página
// añade su propio grafo (perfil, servicios, caso de estudio, migas).
const jsonLd = graph(websiteNode(), personRef());

// Google Tag Manager se carga en src/app/(public)/layout.tsx, no aquí,
// para que panel y login no envíen datos a GA4.

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${archivo.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <InlineScript id="motion-boot" html={motionBootScript} />
      </head>
      <body className="min-h-full bg-paper text-ink">
        <JsonLd data={jsonLd} />
        {children}
      </body>
    </html>
  );
}
