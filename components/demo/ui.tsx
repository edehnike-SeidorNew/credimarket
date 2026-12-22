"use client";

import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { CloseIcon } from "@/components/layout/icons";
import { formatFechaCorta } from "@/lib/format/dateEs";
import type { CategoriaScoring } from "@/lib/demo/datos";

export const pesos = (n: number) => `$ ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(Math.round(n))}`;
export const fecha = (iso?: string) => (iso ? formatFechaCorta(iso) : "—");

export const INPUT =
  "w-full rounded-md border border-brand-border bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none";
export const BOTON =
  "inline-flex items-center justify-center gap-2 rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50";
export const BOTON_SEC =
  "inline-flex items-center justify-center gap-2 rounded-md border border-brand-border bg-white px-4 py-2 text-sm font-medium text-brand transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50";

export function Titulo({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-brand">{children}</h1>
      {sub && <p className="mt-1 text-sm text-slate-600">{sub}</p>}
    </div>
  );
}

export function Bloque({ titulo, children, derecha }: { titulo: string; children: ReactNode; derecha?: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-brand-border bg-white">
      <div className="flex items-center justify-between gap-3 bg-brand px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-white">
        <span>{titulo}</span>
        {derecha}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Insignia({ tono, children }: { tono: "verde" | "rojo" | "ambar" | "gris" | "azul"; children: ReactNode }) {
  const c = {
    verde: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    rojo: "bg-red-50 text-red-700 ring-red-200",
    ambar: "bg-amber-50 text-amber-700 ring-amber-200",
    gris: "bg-slate-100 text-slate-600 ring-slate-200",
    azul: "bg-sky-50 text-sky-700 ring-sky-200",
  }[tono];
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${c}`}>{children}</span>;
}

export function Kpi({ etiqueta, valor, nota, tono = "normal" }: { etiqueta: string; valor: string; nota?: string; tono?: "normal" | "alerta" }) {
  return (
    <div className="rounded-2xl border border-brand-border bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{etiqueta}</p>
      <p className={`mt-1 text-2xl font-bold ${tono === "alerta" ? "text-red-600" : "text-brand"}`}>{valor}</p>
      {nota && <p className="mt-0.5 text-xs text-slate-500">{nota}</p>}
    </div>
  );
}

const TONO_SCORING: Record<CategoriaScoring, "verde" | "azul" | "ambar" | "rojo"> = { Excelente: "verde", Bueno: "azul", Regular: "ambar", Riesgoso: "rojo" };
export function InsigniaScoring({ categoria, puntos }: { categoria: CategoriaScoring; puntos?: number }) {
  return (
    <Insignia tono={TONO_SCORING[categoria]}>
      {puntos !== undefined ? `${puntos} · ` : ""}
      {categoria}
    </Insignia>
  );
}

/** Ventana centrada con fondo oscuro; se cierra con la X, tocando afuera o con Esc. */
export function Modal({ titulo, onCerrar, children, ancho = "max-w-xl" }: { titulo: string; onCerrar: () => void; children: ReactNode; ancho?: string }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onCerrar]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center" onClick={onCerrar} role="dialog" aria-modal aria-label={titulo}>
      <div className={`w-full ${ancho} rounded-2xl bg-white shadow-xl`} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between rounded-t-2xl bg-brand px-4 py-3 text-white">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <button type="button" onClick={onCerrar} aria-label="Cerrar" className="rounded-lg p-1 hover:bg-white/15">
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>
        <div className="p-4 sm:p-5">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

/**
 * Documento listo para imprimir o guardar como PDF (recibo, historial de pagos, ficha).
 * Al imprimir solo sale el documento: el resto de la pantalla se oculta con las reglas de globals.css.
 */
export function VistaImprimible({ titulo, onCerrar, children }: { titulo: string; onCerrar: () => void; children: ReactNode }) {
  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onCerrar]);
  if (typeof document === "undefined") return null;
  return createPortal(
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 p-4" onClick={onCerrar}>
      <div className="mx-auto max-w-3xl" onClick={(e) => e.stopPropagation()}>
        <div data-no-imprimir className="mb-3 flex flex-wrap items-center justify-between gap-2 text-white">
          <span className="text-sm font-semibold">{titulo}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => window.print()} className={BOTON}>
              Imprimir / Guardar PDF
            </button>
            <button type="button" onClick={onCerrar} className={BOTON_SEC}>
              Cerrar
            </button>
          </div>
        </div>
        <div data-imprimible className="rounded-lg bg-white p-6 text-slate-900 shadow-xl sm:p-10">
          {children}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export function EncabezadoDocumento({ titulo, sub }: { titulo: string; sub?: string }) {
  return (
    <header className="mb-6 flex items-start justify-between gap-4 border-b-2 border-brand pb-4">
      <div>
        <p className="text-xl font-bold text-brand">Credimarket Financiero</p>
        <p className="text-xs uppercase tracking-widest text-slate-500">Servicios financieros</p>
      </div>
      <div className="text-right">
        <p className="text-lg font-bold uppercase text-slate-900">{titulo}</p>
        {sub && <p className="text-sm text-slate-600">{sub}</p>}
      </div>
    </header>
  );
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-brand-border p-6 text-center text-sm text-slate-500">{children}</p>;
}

/** Estilo de una fila de tabla que se puede tocar para ver el detalle. */
export const FILA_CLICABLE = "cursor-pointer transition-colors hover:bg-brand-soft focus-visible:bg-brand-soft focus-visible:outline-none";

/** Hace que toda la fila abra el detalle (click o Enter). Los botones y enlaces de la fila siguen funcionando por su cuenta. */
export function filaClicable(abrir: () => void) {
  const propio = (t: EventTarget) => (t as HTMLElement).closest("button, a, input, select, textarea, label");
  return {
    tabIndex: 0,
    onClick: (e: { target: EventTarget }) => {
      if (!propio(e.target)) abrir();
    },
    onKeyDown: (e: { key: string; target: EventTarget }) => {
      if (e.key === "Enter" && !propio(e.target)) abrir();
    },
  };
}
