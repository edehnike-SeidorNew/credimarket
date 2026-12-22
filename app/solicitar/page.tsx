import type { Metadata } from "next";
import { Navbar } from "@/components/solicitud/Navbar";
import { SolicitudEvaluacion } from "@/components/solicitud/SolicitudEvaluacion";

export const metadata: Metadata = {
  title: "Solicitud de evaluación crediticia · Credimarket Financiero",
  description: "Formulario para solicitar una evaluación crediticia en Credimarket Financiero.",
  // El enlace se comparte de forma privada con cada cliente: que no aparezca en buscadores.
  robots: { index: false, follow: false },
};

/** Página pública (sin login ni menú lateral): el formulario que completa el cliente. */
export default function SolicitarPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-slate-50">
      <Navbar />
      <main className="mx-auto w-full max-w-[760px] flex-1 px-4 py-8">
        <SolicitudEvaluacion />
      </main>
      <footer className="border-t border-brand-border bg-white py-6 text-center text-xs text-slate-500">
        MERCADO DE CREDITOS FINANCIEROS SAS · CREDIMARKET FINANCIERO · CUIT 30-71939751-0
      </footer>
    </div>
  );
}
