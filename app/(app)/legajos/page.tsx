import { LegajosPanel } from "@/components/legajo/LegajosPanel";

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default async function LegajosPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  // Si viene de una solicitud aprobada, el legajo arranca con los datos de ese cliente.
  const q = await searchParams;
  const dni = (uno(q.dni) ?? "").replace(/\D/g, "");
  return <LegajosPanel dni={dni || undefined} />;
}
