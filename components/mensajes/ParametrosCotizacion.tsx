"use client";

import { INPUT } from "@/components/demo/ui";
import { PERFILES, PLAZOS, type PerfilId } from "@/lib/credimarket/cotizar";

export interface Parametros {
  monto: number;
  perfil: PerfilId;
  comisionPct: number;
  ivaEnComision: boolean;
  cuotas: number[];
}

export const PARAMETROS_INICIALES: Parametros = { monto: 500000, perfil: "estandar", comisionPct: 0, ivaEnComision: false, cuotas: [2, 3, 4, 5, 6] };

const ROTULO = "mb-1 block text-sm font-semibold text-slate-800";

/** Monto, perfil, comisión y cuotas habilitadas: lo que arma el mensaje (igual que el cotizador). */
export function ParametrosCotizacion({ valor, onChange }: { valor: Parametros; onChange: (p: Parametros) => void }) {
  const cambiar = (parcial: Partial<Parametros>) => onChange({ ...valor, ...parcial });
  const alternar = (n: number) =>
    cambiar({ cuotas: valor.cuotas.includes(n) ? valor.cuotas.filter((x) => x !== n) : [...valor.cuotas, n].sort((a, b) => a - b) });

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <label>
          <span className={ROTULO}>Monto aprobado ($)</span>
          <input
            className={INPUT}
            inputMode="numeric"
            value={valor.monto ? valor.monto.toLocaleString("es-AR") : ""}
            onChange={(e) => cambiar({ monto: Number(e.target.value.replace(/\D/g, "")) || 0 })}
          />
        </label>
        <label>
          <span className={ROTULO}>Perfil del cliente</span>
          <select className={INPUT} value={valor.perfil} onChange={(e) => cambiar({ perfil: e.target.value as PerfilId })}>
            {PERFILES.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nombre}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={ROTULO}>Comisión de otorgamiento (% del monto)</span>
          <input
            className={INPUT}
            inputMode="decimal"
            value={valor.comisionPct || ""}
            placeholder="0"
            onChange={(e) => cambiar({ comisionPct: Math.min(30, Number(e.target.value.replace(",", ".")) || 0) })}
          />
        </label>
      </div>
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" checked={valor.ivaEnComision} onChange={(e) => cambiar({ ivaEnComision: e.target.checked })} className="h-4 w-4 accent-brand" />
        Aplicar IVA a la comisión (se descuenta del monto al acreditar)
      </label>
      <fieldset>
        <legend className={ROTULO}>Cuotas que se ofrecen</legend>
        <div className="flex flex-wrap gap-2">
          {PLAZOS.map((n) => {
            const activo = valor.cuotas.includes(n);
            return (
              <button
                key={n}
                type="button"
                aria-pressed={activo}
                onClick={() => alternar(n)}
                className={`h-10 min-w-10 rounded-xl px-3 text-sm font-semibold ring-1 transition-colors ${
                  activo ? "bg-brand text-white ring-brand" : "bg-white text-slate-700 ring-brand-border hover:bg-brand-soft"
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
