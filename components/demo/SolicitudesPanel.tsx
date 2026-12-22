"use client";

import { useState } from "react";
import Link from "next/link";
import { calcularScoring, type ClienteDemo, type SolicitudDemo } from "@/lib/demo/datos";
import { acciones, useDemo } from "@/lib/demo/store";
import { cotizar } from "@/lib/credimarket/cotizar";
import { BOTON, BOTON_SEC, Bloque, FILA_CLICABLE, Insignia, InsigniaScoring, Modal, Titulo, Vacio, fecha, filaClicable, pesos } from "./ui";

const TONO = { pendiente: "ambar", aprobada: "verde", rechazada: "rojo" } as const;
const ETIQUETA = { pendiente: "Pendiente de revisión", aprobada: "Aprobada", rechazada: "Rechazada" } as const;

/** Cliente provisorio para calcular el scoring de quien todavía no está en la cartera. */
function clienteProvisorio(s: SolicitudDemo): ClienteDemo {
  return {
    id: `sol-${s.id}`,
    nombre: s.nombre,
    apellido: "",
    dni: s.dni,
    telefono: s.telefono,
    email: s.email,
    direccion: s.domicilio,
    laboral: s.laboral,
    ingresoMensual: s.ingreso,
    legajo: { documentacion: false, referencias: false, bcra: true, veraz: true },
  };
}

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd className="font-medium text-slate-900">{children || "—"}</dd>
    </div>
  );
}

function Detalle({ id, onCerrar }: { id: string; onCerrar: () => void }) {
  const { solicitudes, clientes, prestamos, hoy } = useDemo();
  const s = solicitudes.find((x) => x.id === id);
  if (!s) return null;
  const cliente = clientes.find((c) => c.id === s.clienteId) ?? clientes.find((c) => c.dni === s.dni);
  const scoring = calcularScoring(cliente ?? clienteProvisorio(s), prestamos, hoy);
  const plan = s.monto >= 1000 && s.cuotas >= 2 && s.cuotas <= 12 ? cotizar({ monto: s.monto, perfil: "estandar", cuotas: [s.cuotas] }).planes[0] : null;
  const q = new URLSearchParams({ dni: s.dni, monto: String(s.monto), cuotas: String(s.cuotas), perfil: "estandar" }).toString();
  const qLegajo = new URLSearchParams({ dni: s.dni }).toString();

  return (
    <Modal titulo={`Solicitud de ${s.nombre}`} onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <Insignia tono={TONO[s.estado]}>{ETIQUETA[s.estado]}</Insignia>
          <span className="text-slate-500">Recibida el {fecha(s.fecha)}</span>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
          <Dato etiqueta="DNI">{s.dni}</Dato>
          <Dato etiqueta="Teléfono">{s.telefono}</Dato>
          <Dato etiqueta="Email">{s.email}</Dato>
          <Dato etiqueta="Domicilio">{s.domicilio}</Dato>
          <Dato etiqueta="Situación laboral">{s.laboral}</Dato>
          <Dato etiqueta="Ingreso mensual">{s.ingreso ? pesos(s.ingreso) : ""}</Dato>
          <Dato etiqueta="Monto solicitado">{pesos(s.monto)}</Dato>
          <Dato etiqueta="Cuotas preferidas">{s.cuotas ? String(s.cuotas) : ""}</Dato>
          <Dato etiqueta="Destino">{s.destino}</Dato>
        </dl>

        {plan && (
          <p className="rounded-xl bg-brand-soft p-3">
            Con el perfil Estándar: <strong>{s.cuotas} cuotas de {pesos(plan.cuotaFija)}</strong> · total {pesos(plan.total)}.
            {s.monto && s.ingreso ? <> La cuota es el {Math.round((plan.cuotaFija / s.ingreso) * 100)}% del ingreso declarado.</> : null}
          </p>
        )}

        <div className="rounded-xl border border-brand-border p-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold">Scoring:</span> <InsigniaScoring categoria={scoring.categoria} puntos={scoring.puntos} />
            <span className="text-slate-600">· sugerido hasta {scoring.montoSugerido ? pesos(scoring.montoSugerido) : "—"}</span>
          </div>
          <ul className="mt-2 grid gap-1 text-slate-600 sm:grid-cols-3">
            {scoring.factores.map((f) => (
              <li key={f.nombre}><strong>{f.nombre}:</strong> {f.puntos}/{f.maximo}<br /><span className="text-xs">{f.detalle}</span></li>
            ))}
          </ul>
          {scoring.categoria === "Riesgoso" && s.estado === "pendiente" && <p className="mt-2 text-red-700">El scoring es riesgoso: se sugiere rechazar la solicitud.</p>}
        </div>

        {s.estado === "pendiente" && (
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={BOTON_SEC} onClick={() => { acciones.rechazarSolicitud(s.id); onCerrar(); }}>Rechazar</button>
            <button type="button" className={BOTON} onClick={() => acciones.aprobarSolicitud(s.id)}>Aprobar y crear el cliente</button>
          </div>
        )}

        {s.estado === "aprobada" && (
          <div className="space-y-3">
            <p className="rounded-xl bg-emerald-50 p-3 text-emerald-800">
              Solicitud aprobada: {cliente ? `${cliente.nombre} ${cliente.apellido}` : s.nombre} ya está en la cartera de clientes. Siguen el legajo con la documentación y, después, el contrato.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Link href="/clientes" className={BOTON_SEC}>Ver en la cartera</Link>
              <Link href={`/legajos?${qLegajo}`} className={BOTON_SEC}>Armar el legajo</Link>
              <Link href={`/contratos?${q}`} className={BOTON}>Armar el contrato</Link>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function SolicitudesPanel() {
  const { solicitudes } = useDemo();
  const [ver, setVer] = useState<string | null>(null);
  const pendientes = solicitudes.filter((s) => s.estado === "pendiente").length;

  return (
    <>
      <Titulo sub="Las solicitudes de evaluación que completan los clientes en el formulario público. Al aprobarlas nace el cliente en la cartera.">Solicitudes</Titulo>
      <Bloque titulo={`Solicitudes recibidas · ${pendientes} pendiente${pendientes === 1 ? "" : "s"}`} derecha={<Link href="/solicitar" target="_blank" className="text-xs font-semibold text-brand hover:underline">Abrir el formulario público</Link>}>
        {solicitudes.length === 0 ? (
          <Vacio>Todavía no llegaron solicitudes.</Vacio>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2">Fecha</th><th>Solicitante</th><th>DNI</th><th>Monto</th><th>Cuotas</th><th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {solicitudes.map((s) => (
                  <tr key={s.id} className={`border-b border-brand-border/60 ${FILA_CLICABLE}`} {...filaClicable(() => setVer(s.id))}>
                    <td className="py-2.5">{fecha(s.fecha)}</td>
                    <td className="font-medium">{s.nombre}</td>
                    <td>{s.dni}</td>
                    <td>{pesos(s.monto)}</td>
                    <td>{s.cuotas || "—"}</td>
                    <td><Insignia tono={TONO[s.estado]}>{ETIQUETA[s.estado]}</Insignia></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Bloque>
      {ver && <Detalle id={ver} onCerrar={() => setVer(null)} />}
    </>
  );
}
