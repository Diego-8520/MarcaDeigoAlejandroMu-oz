import type { Metadata } from "next";
import { SceneLab } from "./lab";

// Banco de pruebas temporal de las escenas de servicios (se borra antes del PR).
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function Page() {
  return <SceneLab />;
}
