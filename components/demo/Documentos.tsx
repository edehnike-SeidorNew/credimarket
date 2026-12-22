"use client";

import { MUTUANTE_INFO } from "@/lib/data/contratoFijo";
import { diasEntre, type ClienteDemo, type PrestamoDemo, type ReciboDemo, type Scoring } from "@/lib/demo/datos";
import { montoEnLetrasPesos } from "@/lib/format/numberToWords";
import { EncabezadoDocumento, VistaImprimible, fecha, pesos } from "./ui";

export function ReciboDePago({ recibo, cliente, onCerrar }: { recibo: ReciboDemo; cliente: ClienteDemo; onCerrar: () => void }) {
  return (
    <VistaImprimible titulo={`Recibo ${recibo.numero}`} onCerrar={onCerrar}>
      <EncabezadoDocumento titulo="Recibo de pago" sub={`N° ${recibo.numero} · ${fecha(recibo.fecha)}`} />
      <p className="text-sm leading-7">
        Recibimos de <strong>{cliente.nombre} {cliente.apellido}</strong> (DNI {cliente.dni}) la suma de{" "}
        <strong>{pesos(recibo.monto)}</strong> ({montoEnLetrasPesos(recibo.monto)}), en concepto de{" "}
        {recibo.cuota === 0 ? "cancelación anticipada del préstamo" : <>pago de la <strong>cuota {recibo.cuota}</strong> del préstamo</>}, mediante{" "}
        <strong>{recibo.medio.toLowerCase()}</strong>.
      </p>
      <dl className="mt-6 grid grid-cols-2 gap-3 rounded-xl bg-brand-soft p-4 text-sm">
        <div><dt className="text-slate-500">Cliente</dt><dd className="font-semibold">{cliente.nombre} {cliente.apellido}</dd></div>
        <div><dt className="text-slate-500">DNI</dt><dd className="font-semibold">{cliente.dni}</dd></div>
        <div><dt className="text-slate-500">Fecha de pago</dt><dd className="font-semibold">{fecha(recibo.fecha)}</dd></div>
        <div><dt className="text-slate-500">Importe</dt><dd className="font-semibold">{pesos(recibo.monto)}</dd></div>
      </dl>
      <div className="mt-16 grid grid-cols-2 gap-10 text-center text-xs">
        <div className="border-t border-slate-400 pt-1">Firma y aclaración del cliente</div>
        <div className="border-t border-slate-400 pt-1">{MUTUANTE_INFO.razonSocial}<br />p.p. {MUTUANTE_INFO.administradorNombreFirma}</div>
      </div>
    </VistaImprimible>
  );
}

export function HistorialDePagos({
  cliente,
  prestamos,
  recibos,
  scoring,
  hoy,
  onCerrar,
}: {
  cliente: ClienteDemo;
  prestamos: PrestamoDemo[];
  recibos: ReciboDemo[];
  scoring: Scoring;
  hoy: string;
  onCerrar: () => void;
}) {
  const propios = prestamos.filter((p) => p.clienteId === cliente.id);
  return (
    <VistaImprimible titulo={`Historial de pagos · ${cliente.apellido}, ${cliente.nombre}`} onCerrar={onCerrar}>
      <EncabezadoDocumento titulo="Historial de pagos" sub={`Emitido el ${fecha(hoy)}`} />
      <dl className="mb-6 grid grid-cols-2 gap-3 rounded-xl bg-brand-soft p-4 text-sm sm:grid-cols-4">
        <div><dt className="text-slate-500">Cliente</dt><dd className="font-semibold">{cliente.nombre} {cliente.apellido}</dd></div>
        <div><dt className="text-slate-500">DNI</dt><dd className="font-semibold">{cliente.dni}</dd></div>
        <div><dt className="text-slate-500">Teléfono</dt><dd className="font-semibold">{cliente.telefono}</dd></div>
        <div><dt className="text-slate-500">Scoring</dt><dd className="font-semibold">{scoring.puntos} · {scoring.categoria}</dd></div>
      </dl>
      {propios.length === 0 && <p className="text-sm text-slate-500">El cliente todavía no tiene préstamos.</p>}
      {propios.map((p) => (
        <section key={p.id} className="mb-6 break-inside-avoid">
          <h3 className="mb-2 text-sm font-bold text-brand">
            Préstamo N° {String(p.numero).padStart(6, "0")} · {pesos(p.capital)} · otorgado el {fecha(p.fechaOtorgamiento)} · {p.estado}
          </h3>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-300 text-slate-500">
                <th className="py-1.5">Cuota</th><th>Vence</th><th>Importe</th><th>Pagada el</th><th>Atraso</th><th>Recibo</th>
              </tr>
            </thead>
            <tbody>
              {p.cuotas.map((c) => {
                const atraso = c.pagadaEl ? Math.max(0, diasEntre(c.fecha, c.pagadaEl)) : Math.max(0, diasEntre(c.fecha, hoy));
                return (
                  <tr key={c.numero} className="border-b border-slate-100">
                    <td className="py-1.5">{c.numero}/{p.cuotas.length}</td>
                    <td>{fecha(c.fecha)}</td>
                    <td>{pesos(c.monto)}</td>
                    <td>{c.pagadaEl ? fecha(c.pagadaEl) : "Pendiente"}</td>
                    <td>{atraso ? `${atraso} días` : "En término"}</td>
                    <td>{c.recibo ?? "—"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}
      <p className="mt-6 text-xs text-slate-500">{recibos.filter((r) => r.clienteId === cliente.id).length} recibos emitidos. Documento generado por Credimarket Financiero.</p>
    </VistaImprimible>
  );
}
