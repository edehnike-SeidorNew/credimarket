"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { PERFILES, PLAZOS, ESCALAS, cotizarPlan, porcentaje, type PerfilId } from "@/lib/credimarket/cotizar";
import {
  calcularScoring,
  cuotasPagadas,
  diasAtraso,
  proximaCuota,
  saldoPendiente,
  totalPrestamo,
  type ClienteDemo,
  type PrestamoDemo,
} from "@/lib/demo/datos";
import { sumarMeses } from "@/lib/cotizador/calcular";
import { acciones, useDemo } from "@/lib/demo/store";
import { EstadoPrestamoInsignia } from "./FichaCliente";
import { SelectorFecha } from "@/components/ui/SelectorFecha";
import { BOTON, BOTON_SEC, Bloque, FILA_CLICABLE, INPUT, Insignia, InsigniaScoring, Modal, Titulo, Vacio, fecha, filaClicable, pesos } from "./ui";

const CAMPO_FECHA = "flex w-full items-center justify-between gap-3 rounded-md border border-brand-border bg-white px-3 py-2 text-left text-sm font-normal text-slate-900 focus:border-brand focus:outline-none";

type Filtro = "activos" | "mora" | "todos";

function AltaPrestamo({ onCerrar, dniInicial, montoInicial }: { onCerrar: () => void; dniInicial?: string; montoInicial?: number }) {
  const { clientes, prestamos, hoy } = useDemo();
  const [dni, setDni] = useState(dniInicial ?? "");
  const [monto, setMonto] = useState(montoInicial ? String(montoInicial) : "300000");
  const [cuotas, setCuotas] = useState(3);
  const [perfil, setPerfil] = useState<PerfilId>("estandar");
  const [fechaOtorg, setFechaOtorg] = useState(hoy);
  const [creado, setCreado] = useState<PrestamoDemo | null>(null);

  const cliente = clientes.find((c) => c.dni === dni.replace(/\D/g, ""));
  const montoNum = Number(monto.replace(/\D/g, ""));
  const plan = montoNum > 0 ? cotizarPlan(montoNum, montoNum, cuotas, ESCALAS[perfil][cuotas]) : null;
  const cot = plan;
  const scoring = cliente ? calcularScoring(cliente, prestamos, hoy) : null;
  const legajoOk = cliente ? Object.values(cliente.legajo).every(Boolean) : false;
  const puedeCrear = Boolean(cliente && cot && legajoOk && scoring && scoring.categoria !== "Riesgoso");

  if (creado) {
    return (
      <div className="space-y-4 text-sm">
        <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">
          Préstamo N° {String(creado.numero).padStart(6, "0")} dado de alta. Se generaron el contrato de mutuo y el pagaré, y las cuotas ya están en la agenda de cobranzas.
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Link href="/cobranzas" className={BOTON_SEC}>Ir a cobranzas</Link>
          <button type="button" className={BOTON} onClick={onCerrar}>Listo</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          DNI del cliente
          <input className={`${INPUT} mt-1`} inputMode="numeric" value={dni} onChange={(e) => setDni(e.target.value)} placeholder="Ej.: 30111222" />
        </label>
        <div className="flex items-end text-sm">
          {cliente ? (
            <div>
              <p className="font-semibold text-slate-900">{cliente.nombre} {cliente.apellido}</p>
              <p className="text-xs text-slate-500">{cliente.laboral}</p>
            </div>
          ) : (
            <p className="text-slate-500">{dni ? "No se encontró un cliente con ese DNI." : "Ingresá el DNI para traer al cliente."}</p>
          )}
        </div>
      </div>

      {cliente && scoring && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-soft p-3 text-sm">
          <span className="font-semibold">Scoring:</span> <InsigniaScoring categoria={scoring.categoria} puntos={scoring.puntos} />
          <span className="text-slate-600">· sugerido hasta {scoring.montoSugerido ? pesos(scoring.montoSugerido) : "—"}</span>
          {!legajoOk && <Insignia tono="ambar">Legajo incompleto: no se puede dar el alta</Insignia>}
          {scoring.categoria === "Riesgoso" && <Insignia tono="rojo">Scoring riesgoso</Insignia>}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-4">
        <label className="block text-sm font-semibold">
          Monto a prestar
          <input className={`${INPUT} mt-1`} inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Cuotas (mensuales)
          <select className={`${INPUT} mt-1`} value={cuotas} onChange={(e) => setCuotas(Number(e.target.value))}>
            {PLAZOS.map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-semibold">
          Perfil de tasas
          <select className={`${INPUT} mt-1`} value={perfil} onChange={(e) => setPerfil(e.target.value as PerfilId)}>
            {PERFILES.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
          </select>
        </label>
        <div className="block text-sm font-semibold">
          Fecha del préstamo
          <SelectorFecha value={fechaOtorg} onChange={setFechaOtorg} permitirVacio={false} className={`${CAMPO_FECHA} mt-1`} />
        </div>
      </div>

      {cot && (
        <div className="rounded-xl border border-brand-border p-3 text-sm">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
            <div><dt className="text-slate-500">Monto prestado</dt><dd className="font-semibold">{pesos(montoNum)}</dd></div>
            <div><dt className="text-slate-500">TNA con IVA</dt><dd className="font-semibold">{porcentaje(cot.tnaConIva)}</dd></div>
            <div><dt className="text-slate-500">Total a devolver</dt><dd className="font-semibold">{pesos(cot.total)}</dd></div>
            <div><dt className="text-slate-500">CFTEA</dt><dd className="font-semibold">{cot.cftea === null ? "—" : porcentaje(cot.cftea)}</dd></div>
          </dl>
          <p className="mt-2 text-slate-700">
            {cuotas} cuotas de <strong>{pesos(cot.cuotaFija)}</strong> · primera el {fecha(sumarMeses(fechaOtorg, 1))}
          </p>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" className={BOTON_SEC} onClick={onCerrar}>Cancelar</button>
        <button
          type="button"
          className={BOTON}
          disabled={!puedeCrear}
          onClick={() => cliente && setCreado(acciones.altaPrestamo(cliente.id, montoNum, cuotas, fechaOtorg, perfil))}
        >
          Dar de alta el préstamo
        </button>
      </div>
    </div>
  );
}

function EditarPrestamo({ p, onCerrar }: { p: PrestamoDemo; onCerrar: () => void }) {
  const prox = proximaCuota(p);
  const [importe, setImporte] = useState(String(prox?.monto ?? 0));
  const [fechaProx, setFechaProx] = useState(prox?.fecha ?? "");
  const [nota, setNota] = useState(p.nota ?? "");
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">Se modifican solo las cuotas que todavía no se pagaron. Las cuotas pagas y sus recibos no cambian.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Importe de cada cuota pendiente
          <input className={`${INPUT} mt-1`} inputMode="numeric" value={importe} onChange={(e) => setImporte(e.target.value)} />
        </label>
        <div className="block text-sm font-semibold">
          Vencimiento de la próxima cuota
          <SelectorFecha value={fechaProx} onChange={setFechaProx} permitirVacio={false} className={`${CAMPO_FECHA} mt-1`} />
        </div>
      </div>
      <label className="block text-sm font-semibold">
        Motivo / nota
        <input className={`${INPUT} mt-1`} value={nota} onChange={(e) => setNota(e.target.value)} placeholder="Ej.: acuerdo con el cliente por cambio de fecha de cobro" />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className={BOTON_SEC} onClick={onCerrar}>Cancelar</button>
        <button
          type="button"
          className={BOTON}
          disabled={!Number(importe.replace(/\D/g, "")) || !fechaProx}
          onClick={() => {
            acciones.editarPrestamo(p.id, Number(importe.replace(/\D/g, "")), fechaProx, nota);
            onCerrar();
          }}
        >
          Guardar cambios
        </button>
      </div>
    </div>
  );
}

function Refinanciar({ p, onCerrar }: { p: PrestamoDemo; onCerrar: () => void }) {
  const saldo = saldoPendiente(p);
  const [quita, setQuita] = useState("0");
  const [cuotas, setCuotas] = useState(3);
  const quitaNum = Math.min(saldo, Number(quita.replace(/\D/g, "")) || 0);
  const base = Math.max(1000, saldo - quitaNum);
  const tna = ESCALAS[p.perfil ?? "estandar"][cuotas];
  const cot = tna === undefined ? null : cotizarPlan(base, base, cuotas, tna);
  const [hecho, setHecho] = useState(false);

  if (hecho) {
    return (
      <div className="space-y-4 text-sm">
        <p className="rounded-xl bg-emerald-50 p-4 text-emerald-800">Refinanciación hecha: el préstamo anterior quedó como refinanciado y se creó uno nuevo con su cronograma. El contrato de refinanciación está en el historial de documentos.</p>
        <div className="flex justify-end"><button type="button" className={BOTON} onClick={onCerrar}>Listo</button></div>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-brand-soft p-3 text-sm">Saldo pendiente actual: <strong>{pesos(saldo)}</strong></p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">
          Quita (opcional)
          <input className={`${INPUT} mt-1`} inputMode="numeric" value={quita} onChange={(e) => setQuita(e.target.value)} />
        </label>
        <label className="block text-sm font-semibold">
          Cantidad de cuotas
          <select className={`${INPUT} mt-1`} value={cuotas} onChange={(e) => setCuotas(Number(e.target.value))}>
            {PLAZOS.map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
      </div>
      {cot && <p className="text-sm">Monto refinanciado <strong>{pesos(base)}</strong> · {cuotas} cuotas de <strong>{pesos(cot.cuotaFija)}</strong></p>}
      <div className="flex justify-end gap-2">
        <button type="button" className={BOTON_SEC} onClick={onCerrar}>Cancelar</button>
        <button type="button" className={BOTON} onClick={() => { acciones.refinanciar(p.id, quitaNum, cuotas); setHecho(true); }}>Refinanciar</button>
      </div>
    </div>
  );
}

function Detalle({ p, cliente, onCerrar }: { p: PrestamoDemo; cliente: ClienteDemo; onCerrar: () => void }) {
  const { hoy } = useDemo();
  const [modo, setModo] = useState<"ver" | "editar" | "refinanciar">("ver");
  const activo = p.estado === "activo";
  const titulo = `Préstamo N° ${String(p.numero).padStart(6, "0")} · ${cliente.apellido}, ${cliente.nombre}`;

  if (modo === "editar") return <Modal titulo={`Editar · ${titulo}`} onCerrar={() => setModo("ver")}><EditarPrestamo p={p} onCerrar={() => setModo("ver")} /></Modal>;
  if (modo === "refinanciar") return <Modal titulo={`Refinanciar · ${titulo}`} onCerrar={onCerrar}><Refinanciar p={p} onCerrar={onCerrar} /></Modal>;

  return (
    <Modal titulo={titulo} onCerrar={onCerrar} ancho="max-w-3xl">
      <div className="space-y-4 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <EstadoPrestamoInsignia p={p} hoy={hoy} />
          <span className="text-slate-600">DNI {cliente.dni} · otorgado el {fecha(p.fechaOtorgamiento)}</span>
        </div>
        <dl className="grid grid-cols-2 gap-3 rounded-xl bg-brand-soft p-4 sm:grid-cols-4">
          <div><dt className="text-slate-500">Capital</dt><dd className="font-semibold">{pesos(p.capital)}</dd></div>
          <div><dt className="text-slate-500">Total a devolver</dt><dd className="font-semibold">{pesos(totalPrestamo(p))}</dd></div>
          <div><dt className="text-slate-500">Pagado</dt><dd className="font-semibold">{cuotasPagadas(p)}/{p.cuotas.length} cuotas</dd></div>
          <div><dt className="text-slate-500">Saldo</dt><dd className="font-semibold">{pesos(saldoPendiente(p))}</dd></div>
        </dl>
        {p.nota && <p className="rounded-lg border border-brand-border px-3 py-2 text-slate-700">Nota: {p.nota}</p>}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[420px] text-left">
            <thead><tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500"><th className="py-2">Cuota</th><th>Vence</th><th>Importe</th><th>Estado</th><th>Recibo</th></tr></thead>
            <tbody>
              {p.cuotas.map((c) => (
                <tr key={c.numero} className="border-b border-brand-border/60">
                  <td className="py-2">{c.numero}/{p.cuotas.length}</td>
                  <td>{fecha(c.fecha)}</td>
                  <td>{pesos(c.monto)}</td>
                  <td>{c.pagadaEl ? <Insignia tono="verde">Pagada {fecha(c.pagadaEl)}</Insignia> : c.fecha < hoy ? <Insignia tono="rojo">Vencida</Insignia> : <Insignia tono="gris">Pendiente</Insignia>}</td>
                  <td>{c.recibo ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {activo && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-brand-border pt-4">
            <button type="button" className={BOTON_SEC} onClick={() => setModo("editar")}>Editar préstamo</button>
            <button type="button" className={BOTON_SEC} onClick={() => setModo("refinanciar")}>Refinanciar</button>
            <button type="button" className={BOTON} onClick={() => { acciones.cancelarAnticipado(p.id); onCerrar(); }}>Cancelar con pago total ({pesos(saldoPendiente(p))})</button>
          </div>
        )}
      </div>
    </Modal>
  );
}

export function PrestamosPanel() {
  const params = useSearchParams();
  const { prestamos, clientes, hoy } = useDemo();
  const [filtro, setFiltro] = useState<Filtro>("activos");
  const [q, setQ] = useState("");
  const [alta, setAlta] = useState(params.get("alta") !== null);
  const [ver, setVer] = useState<string | null>(null);

  const filas = useMemo(() => {
    const t = q.trim().toLowerCase();
    return prestamos
      .map((p) => ({ p, c: clientes.find((x) => x.id === p.clienteId)! }))
      .filter(({ p, c }) => {
        if (filtro === "activos" && p.estado !== "activo") return false;
        if (filtro === "mora" && !(p.estado === "activo" && diasAtraso(p, hoy) > 0)) return false;
        return !t || `${c.nombre} ${c.apellido}`.toLowerCase().includes(t) || c.dni.includes(t);
      })
      .sort((a, b) => b.p.numero - a.p.numero);
  }, [prestamos, clientes, filtro, q, hoy]);

  const seleccionado = prestamos.find((p) => p.id === ver);

  return (
    <>
      <Titulo sub="Alta, edición, refinanciación y seguimiento de cada préstamo.">Préstamos y cuotas</Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className={`${INPUT} max-w-xs`} placeholder="Buscar por nombre o DNI" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="flex gap-1 rounded-xl bg-brand-soft p-1">
          {([["activos", "Activos"], ["mora", "En mora"], ["todos", "Todos"]] as const).map(([id, l]) => (
            <button key={id} type="button" aria-pressed={filtro === id} onClick={() => setFiltro(id)} className={`rounded-lg px-3 py-1.5 text-sm font-semibold ${filtro === id ? "bg-brand text-white shadow" : "text-slate-700 hover:bg-white"}`}>{l}</button>
          ))}
        </div>
        <button type="button" className={`${BOTON} ml-auto`} onClick={() => setAlta(true)}>+ Alta de préstamo</button>
      </div>

      {filas.length === 0 ? (
        <Vacio>No hay préstamos para este filtro.</Vacio>
      ) : (
        <Bloque titulo={`${filas.length} ${filas.length === 1 ? "préstamo" : "préstamos"}`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2">N°</th><th>Cliente</th><th>DNI</th><th className="text-right">Capital</th><th className="text-right">Cuota</th><th>Avance</th><th>Próx. venc.</th><th>Estado</th><th />
                </tr>
              </thead>
              <tbody>
                {filas.map(({ p, c }) => {
                  const prox = proximaCuota(p);
                  return (
                    <tr key={p.id} className={`border-b border-brand-border/60 ${FILA_CLICABLE}`} {...filaClicable(() => setVer(p.id))}>
                      <td className="py-2.5 font-medium">{String(p.numero).padStart(6, "0")}</td>
                      <td>{c.apellido}, {c.nombre}</td>
                      <td>{c.dni}</td>
                      <td className="text-right">{pesos(p.capital)}</td>
                      <td className="text-right">{pesos(p.cuotas[0]?.monto ?? 0)}</td>
                      <td>{cuotasPagadas(p)}/{p.cuotas.length}</td>
                      <td>{p.estado === "activo" && prox ? fecha(prox.fecha) : "—"}</td>
                      <td><EstadoPrestamoInsignia p={p} hoy={hoy} /></td>
                      <td className="text-right"><button type="button" className="font-medium text-brand hover:underline" onClick={() => setVer(p.id)}>Ver</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Bloque>
      )}

      {alta && (
        <Modal titulo="Alta de préstamo" onCerrar={() => setAlta(false)} ancho="max-w-2xl">
          <AltaPrestamo onCerrar={() => setAlta(false)} dniInicial={params.get("alta") ?? undefined} montoInicial={Number(params.get("monto")) || undefined} />
        </Modal>
      )}
      {seleccionado && clientes.find((c) => c.id === seleccionado.clienteId) && (
        <Detalle p={seleccionado} cliente={clientes.find((c) => c.id === seleccionado.clienteId)!} onCerrar={() => setVer(null)} />
      )}
    </>
  );
}
