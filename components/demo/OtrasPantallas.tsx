"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { cotizar } from "@/lib/cotizador/calcular";
import { maxCuotas } from "@/lib/cotizador/config";
import {
  calcularScoring,
  consultarExterno,
  cuotasPagadas,
  diasAtraso,
  diasEntre,
  saldoPendiente,
  type ClienteDemo,
} from "@/lib/demo/datos";
import { useDemo } from "@/lib/demo/store";
import { FichaCliente } from "./FichaCliente";
import { BOTON, BOTON_SEC, Bloque, FILA_CLICABLE, INPUT, Insignia, InsigniaScoring, Kpi, Modal, Titulo, Vacio, fecha, filaClicable, pesos } from "./ui";

// ── Historial del cliente ─────────────────────────────────────────────────────────────────────────
export function HistorialClientePanel() {
  const { clientes } = useDemo();
  const { prestamos } = useDemo();
  // Arranca con el cliente que más historial tiene, para que la pantalla se vea completa.
  const ejemplo = [...clientes].sort((a, b) => prestamos.filter((p) => p.clienteId === b.id).length - prestamos.filter((p) => p.clienteId === a.id).length)[0];
  const [dniElegido, setDni] = useState<string | null>(null);
  const dni = dniElegido ?? ejemplo?.dni ?? "";
  const q = dni.replace(/\D/g, "");
  const cliente = q.length >= 7 ? clientes.find((c) => c.dni === q) : undefined;
  return (
    <>
      <Titulo sub="Poné el DNI del cliente y mirá su ficha completa: legajo, scoring, préstamos y pagos.">Historial del cliente</Titulo>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <input className={`${INPUT} max-w-xs`} inputMode="numeric" placeholder="DNI del cliente" value={dni} onChange={(e) => setDni(e.target.value)} />
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="self-center text-slate-500">Ejemplos:</span>
          {clientes.slice(0, 5).map((c) => (
            <button key={c.id} type="button" className="rounded-full bg-brand-soft px-2.5 py-1 font-medium text-brand hover:bg-brand-mid/15" onClick={() => setDni(c.dni)}>
              {c.apellido} · {c.dni}
            </button>
          ))}
        </div>
      </div>
      {cliente ? <FichaCliente cliente={cliente} /> : <Vacio>{q.length >= 7 ? "No se encontró un cliente con ese DNI." : "Ingresá un DNI para ver la ficha."}</Vacio>}
    </>
  );
}

// ── Cancelados ────────────────────────────────────────────────────────────────────────────────────
export function CanceladosPanel() {
  const { prestamos, clientes, hoy } = useDemo();
  const [ver, setVer] = useState<ClienteDemo | null>(null);
  const filas = prestamos
    .filter((p) => p.estado !== "activo")
    .map((p) => ({ p, c: clientes.find((x) => x.id === p.clienteId)! }))
    .sort((a, b) => ((b.p.canceladoEl ?? "") > (a.p.canceladoEl ?? "") ? 1 : -1));
  return (
    <>
      <Titulo sub="Préstamos terminados de pagar o refinanciados. Si el cliente tiene buen scoring, podés captarlo de nuevo con un préstamo nuevo.">Historial de cancelados</Titulo>
      {filas.length === 0 ? (
        <Vacio>Todavía no hay préstamos cancelados.</Vacio>
      ) : (
        <Bloque titulo={`${filas.length} préstamos`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2">N°</th><th>Cliente</th><th>DNI</th><th className="text-right">Capital</th><th>Cancelado</th><th>Cómo pagó</th><th>Scoring</th><th />
                </tr>
              </thead>
              <tbody>
                {filas.map(({ p, c }) => {
                  const maxAtraso = p.cuotas.reduce((m, q) => (q.pagadaEl ? Math.max(m, diasEntre(q.fecha, q.pagadaEl)) : m), 0);
                  const sc = calcularScoring(c, prestamos, hoy);
                  return (
                    <tr key={p.id} className={`border-b border-brand-border/60 ${FILA_CLICABLE}`} {...filaClicable(() => setVer(c))}>
                      <td className="py-2.5 font-medium">{String(p.numero).padStart(6, "0")}</td>
                      <td>{c.apellido}, {c.nombre}</td>
                      <td>{c.dni}</td>
                      <td className="text-right">{pesos(p.capital)}</td>
                      <td>{fecha(p.canceladoEl)} {p.estado === "refinanciado" && <Insignia tono="azul">Refinanciado</Insignia>}</td>
                      <td>{maxAtraso > 5 ? <Insignia tono="ambar">Pagó con atraso ({maxAtraso} d)</Insignia> : <Insignia tono="verde">En término</Insignia>}</td>
                      <td><InsigniaScoring categoria={sc.categoria} puntos={sc.puntos} /></td>
                      <td className="text-right">
                        {sc.montoSugerido > 0 && p.estado === "cancelado" ? (
                          <Link className={BOTON_SEC} href={`/prestamos?alta=${c.dni}&monto=${sc.montoSugerido}`}>Captar nuevamente</Link>
                        ) : (
                          <span className="text-xs text-slate-400">No recomendado</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Bloque>
      )}
      {ver && (
        <Modal titulo={`Ficha de ${ver.nombre} ${ver.apellido}`} onCerrar={() => setVer(null)} ancho="max-w-4xl">
          <FichaCliente cliente={ver} />
        </Modal>
      )}
    </>
  );
}

// ── Scoring y análisis crediticio ──────────────────────────────────────────────────────────────
const SITUACION: Record<number, [string, "verde" | "ambar" | "rojo"]> = {
  1: ["Normal", "verde"],
  2: ["Seguimiento especial", "ambar"],
  3: ["Con problemas", "rojo"],
  4: ["Alto riesgo de insolvencia", "rojo"],
};

export function ScoringPanel() {
  const { clientes, prestamos, hoy } = useDemo();
  const [dni, setDni] = useState("");
  const [consultado, setConsultado] = useState<string | null>(null);
  const [guardado, setGuardado] = useState(false);
  const limpio = dni.replace(/\D/g, "");
  const externo = useMemo(() => (consultado ? consultarExterno(consultado) : null), [consultado]);
  const cliente: ClienteDemo | undefined = consultado ? clientes.find((c) => c.dni === consultado) : undefined;
  const scoring = cliente ? calcularScoring(cliente, prestamos, hoy) : null;

  return (
    <>
      <Titulo sub="Análisis de riesgo de un DNI: antecedentes comerciales, situación en el BCRA y scoring propio. Datos de demostración.">Scoring y análisis crediticio</Titulo>
      <form
        className="mb-5 flex flex-wrap items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (limpio.length >= 7) {
            setConsultado(limpio);
            setGuardado(false);
          }
        }}
      >
        <input className={`${INPUT} max-w-xs`} inputMode="numeric" placeholder="DNI del cliente" value={dni} onChange={(e) => setDni(e.target.value)} />
        <button type="submit" className={BOTON} disabled={limpio.length < 7}>Analizar cliente</button>
        <div className="flex flex-wrap gap-1.5 text-xs">
          <span className="self-center text-slate-500">Ejemplos:</span>
          {clientes.slice(0, 4).map((c) => (
            <button key={c.id} type="button" className="rounded-full bg-brand-soft px-2.5 py-1 font-medium text-brand hover:bg-brand-mid/15" onClick={() => { setDni(c.dni); setConsultado(c.dni); setGuardado(false); }}>
              {c.dni}
            </button>
          ))}
        </div>
      </form>

      {!externo ? (
        <Vacio>Ingresá un DNI y analizalo. Se muestran los antecedentes comerciales, la situación en el BCRA y el scoring propio.</Vacio>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 lg:grid-cols-2">
            <Bloque titulo="Antecedentes comerciales" derecha={<span className="text-xs font-normal">DNI {consultado}</span>}>
              <div className="flex items-center gap-4">
                <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-full border-4 border-brand-mid text-brand">
                  <span className="text-3xl font-bold leading-none">{externo.veraz.score}</span>
                  <span className="text-[10px] uppercase tracking-wide">de 999</span>
                </div>
                <div className="text-sm">
                  <p className="text-lg font-bold text-slate-900">{externo.veraz.categoria}</p>
                  <p className="text-slate-600">{cliente ? `${cliente.nombre} ${cliente.apellido}` : "Persona no registrada en la cartera"}</p>
                </div>
              </div>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-500">Deuda informada</dt><dd className="font-semibold">{pesos(externo.veraz.deudaTotal)}</dd></div>
                <div><dt className="text-slate-500">Consultas últimos 90 días</dt><dd className="font-semibold">{externo.veraz.consultas90}</dd></div>
                <div><dt className="text-slate-500">Juicios</dt><dd className="font-semibold">{externo.veraz.juicios}</dd></div>
                <div><dt className="text-slate-500">Cheques rechazados</dt><dd className="font-semibold">{externo.veraz.chequesRechazados}</dd></div>
              </dl>
            </Bloque>

            <Bloque titulo="Central de deudores · BCRA">
              <p className="flex items-center gap-2 text-sm">
                Situación <Insignia tono={SITUACION[externo.bcra.situacion][1]}>{externo.bcra.situacion} · {SITUACION[externo.bcra.situacion][0]}</Insignia>
              </p>
              <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div><dt className="text-slate-500">Entidades con deuda</dt><dd className="font-semibold">{externo.bcra.entidades}</dd></div>
                <div><dt className="text-slate-500">Deuda total</dt><dd className="font-semibold">{pesos(externo.bcra.deudaTotal)}</dd></div>
              </dl>
              <p className="mt-4 text-xs text-slate-500">Para ver el detalle por entidad y los últimos 24 meses, usá la pantalla Central de deudores.</p>
              <Link href="/central-deudores" className={`${BOTON_SEC} mt-2`}>Abrir Central de deudores</Link>
            </Bloque>
          </div>

          <Bloque titulo="Resultado del análisis" derecha={scoring ? <InsigniaScoring categoria={scoring.categoria} puntos={scoring.puntos} /> : undefined}>
            {scoring && cliente ? (
              <div className="space-y-3 text-sm">
                <p>
                  Scoring propio de <strong>{cliente.nombre} {cliente.apellido}</strong>: <strong>{scoring.puntos}</strong> puntos ({scoring.categoria}).{" "}
                  {scoring.montoSugerido ? <>Monto sugerido: <strong>{pesos(scoring.montoSugerido)}</strong>.</> : <>No se recomienda otorgar un préstamo.</>}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" className={BOTON} onClick={() => setGuardado(true)} disabled={guardado}>{guardado ? "Guardado en el legajo ✓" : "Guardar en el legajo"}</button>
                  <Link href={`/historial-cliente`} className={BOTON_SEC}>Ver ficha del cliente</Link>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600">Este DNI todavía no tiene legajo. Creá el legajo y el análisis queda guardado en su ficha.</p>
            )}
          </Bloque>
        </div>
      )}
    </>
  );
}

// ── Tablero y reportes ────────────────────────────────────────────────────────────────────────────
export function TableroPanel() {
  const { prestamos, clientes, recibos, hoy } = useDemo();
  const [ver, setVer] = useState<ClienteDemo | null>(null);
  const activos = prestamos.filter((p) => p.estado === "activo");
  const enMora = activos.filter((p) => diasAtraso(p, hoy) > 0);
  const cartera = activos.reduce((s, p) => s + saldoPendiente(p), 0);
  const carteraMora = enMora.reduce((s, p) => s + saldoPendiente(p), 0);

  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${hoy.slice(0, 7)}-01T00:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - (5 - i));
    return d.toISOString().slice(0, 7);
  });
  const cobrado = meses.map((m) => recibos.filter((r) => r.fecha.slice(0, 7) === m).reduce((s, r) => s + r.monto, 0));
  const maximo = Math.max(1, ...cobrado);
  const etiqueta = (ym: string) => new Intl.DateTimeFormat("es-AR", { month: "short", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));

  return (
    <>
      <Titulo sub="Resumen de la cartera, la cobranza y la mora.">Tablero y reportes</Titulo>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi etiqueta="Cartera activa" valor={pesos(cartera)} nota={`${activos.length} préstamos`} />
        <Kpi etiqueta="Mora" valor={`${cartera ? Math.round((carteraMora / cartera) * 100) : 0}%`} nota={`${enMora.length} préstamos · ${pesos(carteraMora)}`} tono={enMora.length ? "alerta" : "normal"} />
        <Kpi etiqueta="Clientes" valor={String(clientes.length)} nota="en la cartera" />
        <Kpi etiqueta="Cancelados" valor={String(prestamos.filter((p) => p.estado === "cancelado").length)} nota="listos para captar de nuevo" />
      </div>
      <div className="grid gap-5 lg:grid-cols-2">
        <Bloque titulo="Cobrado por mes">
          <div className="flex h-44 items-end gap-3">
            {cobrado.map((v, i) => (
              <div key={meses[i]} className="flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[10px] text-slate-500">{v ? pesos(v) : ""}</span>
                <div className="w-full rounded-t-md bg-brand-mid" style={{ height: `${Math.max(2, (v / maximo) * 130)}px` }} />
                <span className="text-xs capitalize text-slate-600">{etiqueta(meses[i])}</span>
              </div>
            ))}
          </div>
        </Bloque>
        <Bloque titulo="Préstamos en mora">
          {enMora.length === 0 ? (
            <Vacio>No hay préstamos en mora.</Vacio>
          ) : (
            <ul className="divide-y divide-brand-border text-sm">
              {enMora.map((p) => {
                const c = clientes.find((x) => x.id === p.clienteId)!;
                return (
                  <li key={p.id} className={`flex items-center justify-between gap-3 px-2 py-2.5 ${FILA_CLICABLE}`} {...filaClicable(() => setVer(c))}>
                    <span><strong>{c.apellido}, {c.nombre}</strong><br /><span className="text-xs text-slate-500">DNI {c.dni} · {cuotasPagadas(p)}/{p.cuotas.length} cuotas pagas</span></span>
                    <span className="text-right"><Insignia tono="rojo">{diasAtraso(p, hoy)} días</Insignia><br /><span className="text-xs text-slate-500">saldo {pesos(saldoPendiente(p))}</span></span>
                  </li>
                );
              })}
            </ul>
          )}
        </Bloque>
      </div>
      {ver && (
        <Modal titulo={`Ficha de ${ver.nombre} ${ver.apellido}`} onCerrar={() => setVer(null)} ancho="max-w-4xl">
          <FichaCliente cliente={ver} />
        </Modal>
      )}
    </>
  );
}

// ── Cotizador interno ─────────────────────────────────────────────────────────────────────────────
export function CotizadorInterno() {
  const { hoy } = useDemo();
  const [monto, setMonto] = useState("300000");
  const [cuotas, setCuotas] = useState(3);
  const m = Number(monto.replace(/\D/g, ""));
  const cot = m > 0 ? cotizar(m, "mensual", cuotas, hoy) : null;
  return (
    <>
      <Titulo sub="Cuotas mensuales. El monto se muestra sin IVA y el IVA sobre intereses va discriminado.">Cotizador de interés</Titulo>
      <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
        <Bloque titulo="Datos del préstamo">
          <div className="space-y-3">
            <label className="block text-sm font-semibold">Monto (sin IVA)<input className={`${INPUT} mt-1`} inputMode="numeric" value={monto} onChange={(e) => setMonto(e.target.value)} /></label>
            <label className="block text-sm font-semibold">Cuotas mensuales
              <select className={`${INPUT} mt-1`} value={cuotas} onChange={(e) => setCuotas(Number(e.target.value))}>
                {Array.from({ length: maxCuotas("mensual") }, (_, i) => i + 1).map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <Link href={`/mensajes`} className={`${BOTON_SEC} w-full`}>Enviar cotización por WhatsApp</Link>
          </div>
        </Bloque>
        <Bloque titulo="Resultado">
          {!cot ? <Vacio>Ingresá un monto válido.</Vacio> : (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-brand-soft p-3"><dt className="text-slate-500">Monto (sin IVA)</dt><dd className="text-lg font-bold text-brand">{pesos(cot.monto)}</dd></div>
                <div className="rounded-xl bg-brand-soft p-3"><dt className="text-slate-500">Intereses (sin IVA)</dt><dd className="text-lg font-bold text-brand">{pesos(cot.interesPesos)}</dd></div>
                <div className="rounded-xl bg-brand-soft p-3"><dt className="text-slate-500">IVA s/ intereses</dt><dd className="text-lg font-bold text-brand">{pesos(cot.ivaPesos)}</dd></div>
                <div className="rounded-xl bg-brand-soft p-3"><dt className="text-slate-500">Total a devolver</dt><dd className="text-lg font-bold text-brand">{pesos(cot.totalAPagar)}</dd></div>
              </dl>
              <p>{cuotas} {cuotas === 1 ? "cuota" : "cuotas"} de <strong>{pesos(cot.valorCuota)}</strong> · TNA {cot.tna !== null ? (cot.tna * 100).toFixed(1) : "—"}% · TEA {cot.tea !== null ? (cot.tea * 100).toFixed(1) : "—"}% · CFT {cot.cft !== null ? (cot.cft * 100).toFixed(1) : "—"}%</p>
              <table className="w-full text-left">
                <thead><tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500"><th className="py-2">Cuota</th><th>Vence</th><th className="text-right">Importe</th></tr></thead>
                <tbody>{cot.cronograma.map((c) => <tr key={c.numero} className="border-b border-brand-border/60"><td className="py-2">{c.numero}/{cuotas}</td><td>{fecha(c.fecha)}</td><td className="text-right font-medium">{pesos(c.monto)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Bloque>
      </div>
    </>
  );
}

// ── Historial de documentos ───────────────────────────────────────────────────────────────────────
export function HistorialDocumentosPanel() {
  const { documentos, clientes } = useDemo();
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState("");
  const [ver, setVer] = useState<ClienteDemo | null>(null);
  const tipos = [...new Set(documentos.map((d) => d.tipo))];
  const t = q.trim().toLowerCase();
  const filas = documentos
    .map((d) => ({ d, c: clientes.find((x) => x.id === d.clienteId) }))
    .filter(({ d, c }) => (!tipo || d.tipo === tipo) && (!t || (c && (`${c.nombre} ${c.apellido}`.toLowerCase().includes(t) || c.dni.includes(t)))));
  return (
    <>
      <Titulo sub="Todo lo que se generó: contratos, pagarés, recibos y refinanciaciones.">Historial de documentos</Titulo>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input className={`${INPUT} max-w-xs`} placeholder="Buscar por nombre o DNI" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={`${INPUT} max-w-[240px]`} value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="">Todos los tipos</option>
          {tipos.map((x) => <option key={x}>{x}</option>)}
        </select>
      </div>
      <Bloque titulo={`${filas.length} documentos`}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead><tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500"><th className="py-2">Fecha</th><th>Tipo</th><th>Cliente</th><th>DNI</th><th>Detalle</th></tr></thead>
            <tbody>
              {filas.slice(0, 60).map(({ d, c }) => (
                <tr key={d.id} className={`border-b border-brand-border/60 ${c ? FILA_CLICABLE : ""}`} {...(c ? filaClicable(() => setVer(c)) : {})}>
                  <td className="py-2">{fecha(d.fecha)}</td>
                  <td><Insignia tono={d.tipo.startsWith("Recibo") ? "verde" : d.tipo.includes("refinanc") ? "azul" : "gris"}>{d.tipo}</Insignia></td>
                  <td>{c ? `${c.apellido}, ${c.nombre}` : "—"}</td>
                  <td>{c?.dni ?? "—"}</td>
                  <td className="text-slate-600">{d.detalle}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Bloque>
      {ver && (
        <Modal titulo={`Ficha de ${ver.nombre} ${ver.apellido}`} onCerrar={() => setVer(null)} ancho="max-w-4xl">
          <FichaCliente cliente={ver} />
        </Modal>
      )}
    </>
  );
}
