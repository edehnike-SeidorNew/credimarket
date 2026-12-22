"use client";

import { useState } from "react";
import { Bloque } from "@/components/demo/ui";
import { cotizar, mensajeCliente, pesos } from "@/lib/credimarket/cotizar";
import { PARAMETROS_INICIALES, ParametrosCotizacion, type Parametros } from "./ParametrosCotizacion";
import { VistaMensaje } from "./VistaMensaje";

/** Mensaje de resultado de la solicitud para el cliente: el mismo que arma el cotizador de Credimarket. */
export function MensajeCliente() {
  const [p, setP] = useState<Parametros>(PARAMETROS_INICIALES);
  const c = cotizar({ monto: p.monto, perfil: p.perfil, comisionPct: p.comisionPct, ivaEnComision: p.ivaEnComision, cuotas: p.cuotas });
  const valido = p.monto > 0 && p.cuotas.length > 0;

  return (
    <div className="grid gap-6 2xl:grid-cols-2">
      <Bloque titulo="Datos de la propuesta">
        <ParametrosCotizacion valor={p} onChange={setP} />
        {p.monto > 0 && (
          <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-slate-700">
            El cliente recibe <strong className="text-brand">{pesos(c.neto)}</strong>
            {c.comision > 0 && <> (comisión de {pesos(c.comision)})</>}.
          </p>
        )}
      </Bloque>
      <Bloque titulo="Mensaje para WhatsApp">
        {valido ? <VistaMensaje texto={mensajeCliente(c)} /> : <p className="text-sm text-slate-600">Cargá un monto y elegí al menos una cantidad de cuotas.</p>}
      </Bloque>
    </div>
  );
}
