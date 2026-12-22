"use client";

import { useState, type ReactNode } from "react";
import { ESCALAS, IVA, PERFILES, PLAZOS, cotizar, pesos, porcentaje, type PerfilId } from "@/lib/credimarket/cotizar";

const BOTON_CHIP = (activo: boolean) =>
  `rounded-xl px-4 py-2 text-sm font-semibold ring-1 transition-colors ${
    activo ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-brand-border hover:bg-brand-soft"
  }`;

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-brand-border bg-white">
      <h2 className="bg-brand px-5 py-2.5 text-sm font-bold uppercase tracking-wide text-white">{titulo}</h2>
      <div className="p-5">{children}</div>
    </section>
  );
}

const TH = "bg-brand px-3 py-2 text-right text-xs font-bold uppercase tracking-wide text-white first:text-left";
const TD = "px-3 py-2 text-right text-sm tabular-nums text-slate-900 first:text-left first:font-semibold";

/** Tasas por perfil de cliente y cantidad de cuotas: las escalas del cotizador de Credimarket. */
export function TasasPanel() {
  const [perfil, setPerfil] = useState<PerfilId>("estandar");
  const actual = PERFILES.find((p) => p.id === perfil) ?? PERFILES[0];
  // Ejemplo sobre $500.000 (el monto de ejemplo del cotizador), para ver cuánto pesa cada plazo.
  const ejemplo = cotizar({ monto: 500_000, perfil });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand">Tasas</h1>
        <p className="mt-1 text-sm text-slate-600">
          Tasas según el perfil del cliente y la cantidad de cuotas. Son las que usa el Cotizador de interés y el mensaje al cliente.
        </p>
      </div>

      <Seccion titulo="Perfil del cliente">
        <div className="flex flex-wrap gap-2">
          {PERFILES.map((p) => (
            <button key={p.id} type="button" aria-pressed={p.id === perfil} onClick={() => setPerfil(p.id)} className={BOTON_CHIP(p.id === perfil)}>
              {p.nombre}
            </button>
          ))}
        </div>
        <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-sm text-slate-700">
          <strong className="text-brand">{actual.nombre}:</strong> {actual.descripcion} El perfil no reemplaza la evaluación crediticia.
        </p>
      </Seccion>

      <Seccion titulo={`Escala ${actual.nombre}`}>
        <div className="overflow-x-auto rounded-xl border border-brand-border">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className={TH}>Cuotas</th>
                <th className={TH}>TNA con IVA</th>
                <th className={TH}>TNA sin IVA</th>
                <th className={TH}>Cuota por $500.000</th>
                <th className={TH}>Total a devolver</th>
                <th className={TH}>CFTEA</th>
              </tr>
            </thead>
            <tbody>
              {ejemplo.planes.map((p, i) => (
                <tr key={p.cuotas} className={i % 2 ? "bg-brand-soft/60" : "bg-white"}>
                  <td className={TD}>{p.cuotas}</td>
                  <td className={TD}>{porcentaje(p.tnaConIva)}</td>
                  <td className={TD}>{porcentaje(p.tnaSinIva)}</td>
                  <td className={`${TD} font-bold text-brand`}>{pesos(p.cuotaFija)}</td>
                  <td className={TD}>{pesos(p.total)}</td>
                  <td className={TD}>{p.cftea === null ? "—" : porcentaje(p.cftea)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Seccion>

      <Seccion titulo="Comparación de perfiles (TNA con IVA)">
        <div className="overflow-x-auto rounded-xl border border-brand-border">
          <table className="w-full min-w-[640px] border-collapse">
            <thead>
              <tr>
                <th className={TH}>Perfil</th>
                {PLAZOS.map((n) => (
                  <th key={n} className={TH}>
                    {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERFILES.map((p, i) => (
                <tr key={p.id} className={i % 2 ? "bg-brand-soft/60" : "bg-white"}>
                  <td className={TD}>{p.nombre}</td>
                  {PLAZOS.map((n) => (
                    <td key={n} className={TD}>
                      {ESCALAS[p.id][n]}%
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ul className="mt-4 list-disc space-y-1 pl-5 text-xs text-slate-500">
          <li>Sistema francés (cuota fija). La tasa mensual es la TNA con IVA dividida en 12, y la cuota se redondea al peso.</li>
          <li>TNA sin IVA = TNA con IVA / {1 + IVA / 100}. El IVA ({IVA}%) está incluido en la cuota.</li>
          <li>CFTEA = tasa efectiva anual sobre lo que recibe el cliente. Acá se calcula sin comisión de otorgamiento, seguro ni gastos.</li>
          <li>Las tasas Personalizado y Tasa única se cargan en cada cotización, en el Cotizador de interés.</li>
        </ul>
      </Seccion>
    </div>
  );
}
