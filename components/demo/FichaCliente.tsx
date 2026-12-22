"use client";

import { useState } from "react";
import {
  calcularScoring,
  cuotasPagadas,
  diasAtraso,
  saldoPendiente,
  type ClienteDemo,
  type PrestamoDemo,
} from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/store";
import { HistorialDePagos } from "./Documentos";
import { BOTON, BOTON_SEC, Bloque, Insignia, InsigniaScoring, fecha, pesos } from "./ui";

export function EstadoPrestamoInsignia({ p, hoy }: { p: PrestamoDemo; hoy: string }) {
  if (p.estado === "cancelado") return <Insignia tono="gris">Cancelado</Insignia>;
  if (p.estado === "refinanciado") return <Insignia tono="azul">Refinanciado</Insignia>;
  const atraso = diasAtraso(p, hoy);
  return atraso > 0 ? <Insignia tono="rojo">En mora · {atraso} días</Insignia> : <Insignia tono="verde">Al día</Insignia>;
}

const LEGAJO_ITEMS: [keyof ClienteDemo["legajo"], string][] = [
  ["documentacion", "Documentación completa"],
  ["referencias", "Referencias verificadas"],
  ["bcra", "Análisis crediticio BCRA"],
  ["veraz", "Antecedentes comerciales"],
];

/** Ficha completa del cliente: datos, estado del legajo, scoring, préstamos y pagos. */
export function FichaCliente({ cliente, onPrestamo }: { cliente: ClienteDemo; onPrestamo?: (p: PrestamoDemo) => void }) {
  const { prestamos, recibos, hoy } = useDemo();
  const [pdf, setPdf] = useState(false);
  const propios = prestamos.filter((p) => p.clienteId === cliente.id);
  const scoring = calcularScoring(cliente, prestamos, hoy);
  const legajoOk = Object.values(cliente.legajo).every(Boolean);

  return (
    <div className="space-y-5">
      <Bloque
        titulo={`${cliente.nombre} ${cliente.apellido}`}
        derecha={<InsigniaScoring categoria={scoring.categoria} puntos={scoring.puntos} />}
      >
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
          {[
            ["DNI", cliente.dni],
            ["Teléfono", cliente.telefono],
            ["Email", cliente.email],
            ["Domicilio", cliente.direccion],
            ["Situación laboral", cliente.laboral],
            ["Ingreso mensual", pesos(cliente.ingresoMensual)],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-3 border-b border-brand-border/60 py-1.5">
              <dt className="text-slate-500">{k}</dt>
              <dd className="text-right font-medium text-slate-900">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={BOTON} onClick={() => setPdf(true)}>
            Historial de pagos (PDF)
          </button>
        </div>
      </Bloque>

      <div className="grid gap-5 lg:grid-cols-2">
        <Bloque titulo="Legajo" derecha={<Insignia tono={legajoOk ? "verde" : "ambar"}>{legajoOk ? "Todo en orden" : "Incompleto"}</Insignia>}>
          <ul className="space-y-2 text-sm">
            {LEGAJO_ITEMS.map(([k, label]) => (
              <li key={k} className="flex items-center gap-2">
                <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs font-bold text-white ${cliente.legajo[k] ? "bg-emerald-500" : "bg-amber-400"}`}>
                  {cliente.legajo[k] ? "✓" : "!"}
                </span>
                {label}
                {!cliente.legajo[k] && <span className="text-xs text-amber-700">· pendiente</span>}
              </li>
            ))}
          </ul>
        </Bloque>

        <Bloque titulo="Scoring del cliente">
          <ul className="space-y-3 text-sm">
            {scoring.factores.map((f) => (
              <li key={f.nombre}>
                <div className="flex justify-between">
                  <span className="font-medium">{f.nombre}</span>
                  <span className="text-slate-500">{f.puntos} / {f.maximo}</span>
                </div>
                <div className="mt-1 h-2 rounded-full bg-brand-soft">
                  <div className="h-2 rounded-full bg-brand-mid" style={{ width: `${Math.max(3, (f.puntos / f.maximo) * 100)}%` }} />
                </div>
                <p className="mt-0.5 text-xs text-slate-500">{f.detalle}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-lg bg-brand-soft px-3 py-2 text-sm">
            Monto sugerido para un próximo préstamo: <strong>{scoring.montoSugerido ? pesos(scoring.montoSugerido) : "no recomendado"}</strong>
          </p>
        </Bloque>
      </div>

      <Bloque titulo="Préstamos">
        {propios.length === 0 ? (
          <p className="text-sm text-slate-500">Todavía no tiene préstamos.</p>
        ) : (
          <ul className="divide-y divide-brand-border">
            {propios.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <div>
                  <p className="font-semibold">N° {String(p.numero).padStart(6, "0")} · {pesos(p.capital)}</p>
                  <p className="text-xs text-slate-500">
                    {fecha(p.fechaOtorgamiento)} · {cuotasPagadas(p)}/{p.cuotas.length} cuotas pagas · saldo {pesos(saldoPendiente(p))}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <EstadoPrestamoInsignia p={p} hoy={hoy} />
                  {onPrestamo && (
                    <button type="button" className={BOTON_SEC} onClick={() => onPrestamo(p)}>
                      Ver
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Bloque>

      {pdf && <HistorialDePagos cliente={cliente} prestamos={prestamos} recibos={recibos} scoring={scoring} hoy={hoy} onCerrar={() => setPdf(false)} />}
    </div>
  );
}
