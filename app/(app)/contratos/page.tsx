import { ContratosPanel } from "@/components/contrato/ContratosPanel";
import type { PerfilId } from "@/lib/credimarket/cotizar";

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function ContratosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Si viene del Cotizador de interés o de una solicitud aprobada, trae el monto, las cuotas, el perfil y el cliente.
  const q = await searchParams;
  const monto = Number(uno(q.monto));
  const cuotas = Number(uno(q.cuotas));
  const perfil = uno(q.perfil);
  const dni = (uno(q.dni) ?? "").replace(/\D/g, "");
  const inicial =
    (Number.isFinite(monto) && monto > 0) || dni
      ? {
          monto: Number.isFinite(monto) && monto > 0 ? Math.round(monto) : undefined,
          cuotas: Number.isInteger(cuotas) && cuotas > 0 ? cuotas : undefined,
          perfil: (perfil === "preferencial" ? "preferencial" : "estandar") as PerfilId,
          dni: dni || undefined,
        }
      : undefined;
  return <ContratosPanel inicial={inicial} />;
}
