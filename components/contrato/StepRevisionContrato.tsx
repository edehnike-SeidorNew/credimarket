"use client";

import { useState } from "react";
import { ContratoPreview } from "./ContratoPreview";
import type { ContratoDatosSchema } from "@/lib/validation/contratoSchema";
import type { ExportFormat } from "@/lib/types/legajo";
import Link from "next/link";
import { acciones, type ResultadoContrato } from "@/lib/demo/store";
import { parseMontoAR } from "@/lib/format/montoAR";

const FORMAT_OPTIONS: { id: ExportFormat; label: string }[] = [
  { id: "pdf", label: "PDF (.pdf)" },
  { id: "docx", label: "Word (.docx)" },
];

interface Props {
  datos: ContratoDatosSchema;
}

export function StepRevisionContrato({ datos }: Props) {
  const [formats, setFormats] = useState<ExportFormat[]>(["pdf"]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [descargado, setDescargado] = useState<string | null>(null);
  const [alta, setAlta] = useState<ResultadoContrato | null>(null);

  function toggleFormat(id: ExportFormat) {
    setFormats((prev) => (prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]));
  }

  async function handleDownload() {
    if (formats.length === 0) {
      setError("Elegí al menos un formato de descarga.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/contrato/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ datos, formats }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        throw new Error(body?.error ?? "No se pudo generar la descarga");
      }

      const disposition = res.headers.get("Content-Disposition") ?? "";
      const match = /filename="?([^"]+)"?/.exec(disposition);
      const filename = match?.[1] ?? "contrato";

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setDescargado(filename);
      // Contrato emitido: nace el préstamo con su cronograma, el cliente queda en la cartera y los documentos en el historial.
      setAlta(
        acciones.emitirContrato({
          numeroContrato: datos.numeroContrato,
          nombreCompleto: datos.mutuarioNombre,
          dni: datos.mutuarioDni,
          domicilio: datos.mutuarioDomicilio,
          email: datos.mutuarioEmail,
          capital: parseMontoAR(datos.montoPrestado) ?? 0,
          cuotas: Number(datos.cantidadCuotas),
          importeCuota: parseMontoAR(datos.importeCuota) ?? 0,
          tnaSinIva: parseMontoAR(datos.tna) ?? 0,
          fechaContrato: datos.fechaContrato,
          fechaPrimeraCuota: datos.fechaPrimeraCuota,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error inesperado");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="max-h-[42rem] overflow-y-auto rounded-lg bg-slate-100 p-4">
        <ContratoPreview datos={datos} />
      </div>

      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
          Formato de descarga
        </h3>
        <div className="flex flex-wrap gap-4">
          {FORMAT_OPTIONS.map((opt) => (
            <label key={opt.id} className="flex items-center gap-2 text-sm text-slate-900">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-brand-border accent-brand"
                checked={formats.includes(opt.id)}
                onChange={() => toggleFormat(opt.id)}
              />
              {opt.label}
            </label>
          ))}
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
        {descargado && !error && (
          <p className="mt-3 text-sm text-emerald-600">Guardado y descargado: {descargado}</p>
        )}
        {alta && !error && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
            <span>
              {alta.yaExistia ? "Este contrato ya estaba cargado: " : "Contrato emitido: "}
              préstamo N° {String(alta.prestamo.numero).padStart(6, "0")} de {alta.cliente.nombre} {alta.cliente.apellido}
              {alta.clienteNuevo ? " (cliente nuevo en la cartera)" : ""}, con sus {alta.prestamo.cuotas.length} cuotas en la agenda de cobranzas.
              {!Object.values(alta.cliente.legajo).every(Boolean) && " Ojo: el legajo del cliente todavía está incompleto."}
            </span>
            <span className="flex gap-2">
              <Link href="/prestamos" className="rounded-md border border-brand-border bg-white px-3 py-1.5 font-medium text-brand hover:bg-brand-soft">Ver el préstamo</Link>
              <Link href="/cobranzas" className="rounded-md bg-brand px-3 py-1.5 font-medium text-white hover:bg-brand-hover">Ir a cobranzas</Link>
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handleDownload}
          disabled={loading}
          className="mt-4 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60"
        >
          {loading ? "Generando..." : "Guardar y descargar"}
        </button>
      </div>
    </div>
  );
}
