import { CotizadorFrame } from "@/components/cotizador/CotizadorFrame";

/**
 * Cotizador de préstamos de Credimarket (el del artefacto), con el estilo de la plataforma.
 * El contrato de mutuo y pagaré se hace desde Contratos, con la cotización elegida.
 */
export default function Page() {
  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-brand">Cotizador de interés</h1>
        <p className="mt-1 text-sm text-slate-600">Cotizá con las tasas por perfil y plazo y armá la propuesta para el cliente. Con la opción elegida pasás directo a Contratos.</p>
      </div>
      <CotizadorFrame />
    </>
  );
}
