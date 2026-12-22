"use client";

import { useMemo, useState } from "react";
import { MUTUANTE_INFO } from "@/lib/data/contratoFijo";
import { diasEntre, proximaCuota, type ClienteDemo, type PrestamoDemo, type ReciboDemo } from "@/lib/demo/datos";
import { acciones, useDemo } from "@/lib/demo/store";
import { ReciboDePago } from "./Documentos";
import { FichaCliente } from "./FichaCliente";
import { BOTON, BOTON_SEC, Bloque, FILA_CLICABLE, INPUT, Insignia, Kpi, Modal, Titulo, Vacio, fecha, filaClicable, pesos } from "./ui";

interface Item {
  prestamo: PrestamoDemo;
  cliente: ClienteDemo;
  cuota: number;
  total: number;
  monto: number;
  vence: string;
  /** Días hasta el vencimiento (negativo = vencida). */
  faltan: number;
  pagada: boolean;
}

const TABS = [
  { id: "agenda", label: "Agenda diaria" },
  { id: "cronograma", label: "Cronograma de vencimientos" },
  { id: "recibos", label: "Recibos emitidos" },
] as const;
type TabId = (typeof TABS)[number]["id"];

function mensajeAviso(i: Item): string {
  const cuando = i.faltan === 0 ? "vence hoy" : i.faltan < 0 ? `venció el ${fecha(i.vence)}` : `vence el ${fecha(i.vence)}`;
  return `Hola ${i.cliente.nombre}, te escribimos de ${MUTUANTE_INFO.nombreComercial}. Te recordamos que tu cuota ${i.cuota}/${i.total} de ${pesos(i.monto)} ${cuando}. Podés pagar por transferencia al alias ${MUTUANTE_INFO.aliasPago} y enviarnos el comprobante. ¡Gracias!`;
}

function Tarjeta({ i, avisado, onAvisar, onCobrar, onFicha }: { i: Item; avisado: boolean; onAvisar: () => void; onCobrar: () => void; onFicha: () => void }) {
  return (
    <li className={`rounded-xl border border-brand-border bg-white p-3 shadow-sm ${FILA_CLICABLE}`} {...filaClicable(onFicha)}>
      <div className="flex items-start justify-between gap-2">
        <button type="button" onClick={onFicha} className="min-w-0 text-left text-sm font-semibold leading-snug text-brand underline-offset-2 hover:underline">
          {i.cliente.apellido}, {i.cliente.nombre}
        </button>
        <span className="shrink-0 text-sm font-bold text-slate-900">{pesos(i.monto)}</span>
      </div>
      <p className="mt-1 text-xs leading-relaxed text-slate-500">
        DNI {i.cliente.dni} · Préstamo N° {String(i.prestamo.numero).padStart(6, "0")}
        <br />
        Cuota {i.cuota}/{i.total} · vence {fecha(i.vence)}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        {i.faltan < 0 && <Insignia tono="rojo">{-i.faltan} días de atraso</Insignia>}
        {i.faltan === 0 && <Insignia tono="ambar">Vence hoy</Insignia>}
        {i.faltan > 0 && <Insignia tono="azul">En {i.faltan} {i.faltan === 1 ? "día" : "días"}</Insignia>}
        <span className="flex gap-1.5">
          <button type="button" className="rounded-lg border border-brand-border bg-white px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-soft" onClick={onAvisar}>
            {avisado ? "Avisado ✓" : i.faltan > 0 ? "Avisar" : "Recordar"}
          </button>
          <button type="button" className="rounded-lg bg-brand px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-hover" onClick={onCobrar}>
            Cobrar
          </button>
        </span>
      </div>
    </li>
  );
}

export function CobranzasPanel() {
  const { prestamos, clientes, recibos, hoy, diasAviso } = useDemo();
  const [tab, setTab] = useState<TabId>("agenda");
  const [avisados, setAvisados] = useState<Record<string, boolean>>({});
  const [cobrando, setCobrando] = useState<Item | null>(null);
  const [medio, setMedio] = useState<ReciboDemo["medio"]>("Transferencia");
  const [recibo, setRecibo] = useState<ReciboDemo | null>(null);
  const [ficha, setFicha] = useState<ClienteDemo | null>(null);

  const items = useMemo<Item[]>(() => {
    const out: Item[] = [];
    for (const p of prestamos) {
      if (p.estado !== "activo") continue;
      const cliente = clientes.find((c) => c.id === p.clienteId);
      if (!cliente) continue;
      for (const c of p.cuotas) {
        out.push({ prestamo: p, cliente, cuota: c.numero, total: p.cuotas.length, monto: c.monto, vence: c.fecha, faltan: diasEntre(hoy, c.fecha), pagada: Boolean(c.pagadaEl) });
      }
    }
    return out.sort((a, b) => (a.vence < b.vence ? -1 : 1));
  }, [prestamos, clientes, hoy]);

  // Solo la próxima cuota impaga de cada préstamo entra en la agenda
  const proximas = useMemo(() => {
    const vistos = new Set<string>();
    return items.filter((i) => {
      if (i.pagada || vistos.has(i.prestamo.id)) return false;
      vistos.add(i.prestamo.id);
      return true;
    });
  }, [items]);

  const vencidas = proximas.filter((i) => i.faltan < 0);
  const hoyItems = proximas.filter((i) => i.faltan === 0);
  const aviso = proximas.filter((i) => i.faltan > 0 && i.faltan <= diasAviso);
  const cobrarHoy = [...vencidas, ...hoyItems].reduce((s, i) => s + i.monto, 0);

  const clave = (i: Item) => `${i.prestamo.id}-${i.cuota}`;
  function avisar(i: Item) {
    setAvisados((a) => ({ ...a, [clave(i)]: true }));
    const tel = "54911" + i.cliente.telefono.replace(/\D/g, "").slice(-8);
    window.open(`https://wa.me/${tel}?text=${encodeURIComponent(mensajeAviso(i))}`, "_blank", "noopener");
  }
  function confirmarCobro() {
    if (!cobrando) return;
    const r = acciones.registrarPago(cobrando.prestamo.id, medio);
    setCobrando(null);
    if (r) setRecibo(r);
  }

  const columna = (titulo: string, datos: Item[], vacio: string, tono: "rojo" | "ambar" | "azul", derecha?: React.ReactNode) => {
    const estilos = {
      rojo: "bg-red-50 text-red-800 border-red-200",
      ambar: "bg-amber-50 text-amber-800 border-amber-200",
      azul: "bg-brand-soft text-brand border-brand-border",
    }[tono];
    return (
      <section className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-brand-border bg-slate-50/60">
        <header className={`flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5 ${estilos}`}>
          <div>
            <h2 className="text-sm font-bold">{titulo} <span className="ml-1 rounded-full bg-white/80 px-2 py-0.5 text-xs">{datos.length}</span></h2>
            <p className="text-xs font-medium opacity-80">{pesos(datos.reduce((s, i) => s + i.monto, 0))}</p>
          </div>
          {derecha}
        </header>
        <div className="flex-1 p-3">
          {datos.length === 0 ? (
            <p className="rounded-xl border border-dashed border-brand-border bg-white px-3 py-6 text-center text-sm text-slate-500">{vacio}</p>
          ) : (
            <ul className="space-y-2.5">
              {datos.map((i) => (
                <Tarjeta key={clave(i)} i={i} avisado={Boolean(avisados[clave(i)])} onAvisar={() => avisar(i)} onCobrar={() => setCobrando(i)} onFicha={() => setFicha(i.cliente)} />
              ))}
            </ul>
          )}
        </div>
      </section>
    );
  };

  const porMes = useMemo(() => {
    const m = new Map<string, Item[]>();
    items.forEach((i) => m.set(i.vence.slice(0, 7), [...(m.get(i.vence.slice(0, 7)) ?? []), i]));
    return [...m.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).filter(([k]) => k >= hoy.slice(0, 7));
  }, [items, hoy]);

  const nombreMes = (ym: string) => new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));

  return (
    <>
      <Titulo sub={`Hoy es ${fecha(hoy)}. Todo lo que hay que cobrar, con el aviso previo al cliente.`}>Cobranzas y vencimientos</Titulo>

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi etiqueta="Para cobrar hoy" valor={pesos(cobrarHoy)} nota={`${vencidas.length + hoyItems.length} cuotas (vencidas y de hoy)`} />
        <Kpi etiqueta="En mora" valor={String(vencidas.length)} nota="clientes con cuota vencida" tono={vencidas.length ? "alerta" : "normal"} />
        <Kpi etiqueta={`Avisar (próx. ${diasAviso} días)`} valor={String(aviso.length)} nota="cuotas por vencer" />
        <Kpi etiqueta="Cobrado este mes" valor={pesos(recibos.filter((r) => r.fecha.slice(0, 7) === hoy.slice(0, 7)).reduce((s, r) => s + r.monto, 0))} nota="según recibos emitidos" />
      </div>

      <div role="tablist" className="mb-5 flex flex-wrap gap-1 rounded-xl bg-brand-soft p-1">
        {TABS.map((t) => (
          <button key={t.id} role="tab" type="button" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${tab === t.id ? "bg-brand text-white shadow" : "text-slate-700 hover:bg-white"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {tab === "agenda" && (
        <div className="grid items-start gap-4 lg:grid-cols-3">
          {columna("Vencidas", vencidas, "No hay cuotas vencidas.", "rojo")}
          {columna("Vencen hoy", hoyItems, "Hoy no vence ninguna cuota.", "ambar")}
          {columna(
            "Avisos previos",
            aviso,
            `No hay cuotas que venzan en los próximos ${diasAviso} días.`,
            "azul",
            <label className="flex items-center gap-1.5 text-xs font-medium">
              Avisar
              <select value={diasAviso} onChange={(e) => acciones.cambiarDiasAviso(Number(e.target.value))} className="rounded-md border border-brand-border bg-white px-2 py-1 text-slate-900 focus:border-brand focus:outline-none">
                <option value={2}>2 días antes</option>
                <option value={3}>3 días antes</option>
              </select>
            </label>,
          )}
        </div>
      )}

      {tab === "cronograma" && (
        <div className="space-y-5">
          {porMes.length === 0 && <Vacio>No hay vencimientos futuros.</Vacio>}
          {porMes.length > 0 && (
            <div className="grid items-start gap-4 lg:grid-cols-3">
              {porMes.map(([ym, datos]) => (
                <section key={ym} className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-brand-border bg-slate-50/60">
                  <header className="border-b border-brand-border bg-brand-soft px-4 py-2.5 text-brand">
                    <h2 className="text-sm font-bold">{nombreMes(ym)[0].toUpperCase()}{nombreMes(ym).slice(1)} <span className="ml-1 rounded-full bg-white/80 px-2 py-0.5 text-xs">{datos.length}</span></h2>
                    <p className="text-xs font-medium opacity-80">{pesos(datos.filter((d) => !d.pagada).reduce((s, d) => s + d.monto, 0))} por cobrar</p>
                  </header>
                  <ul className="space-y-2 p-3">
                    {datos.map((d) => (
                      <li key={clave(d)} className={`rounded-xl border border-brand-border bg-white p-3 shadow-sm ${FILA_CLICABLE}`} {...filaClicable(() => setFicha(d.cliente))}>
                        <div className="flex items-start justify-between gap-2">
                          <button type="button" className="min-w-0 text-left text-sm font-semibold leading-snug text-brand hover:underline" onClick={() => setFicha(d.cliente)}>
                            {d.cliente.apellido}, {d.cliente.nombre}
                          </button>
                          <span className="shrink-0 text-sm font-bold text-slate-900">{pesos(d.monto)}</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">Vence {fecha(d.vence)} · cuota {d.cuota}/{d.total} · DNI {d.cliente.dni}</p>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          {d.pagada ? <Insignia tono="verde">Pagada</Insignia> : d.faltan < 0 ? <Insignia tono="rojo">Vencida</Insignia> : <Insignia tono="gris">Pendiente</Insignia>}
                          {!d.pagada && d.cuota === proximaCuota(d.prestamo)?.numero && (
                            <button type="button" className="rounded-lg border border-brand-border bg-white px-2.5 py-1 text-xs font-semibold text-brand hover:bg-brand-soft" onClick={(e) => { e.stopPropagation(); setCobrando(d); }}>
                              {d.faltan > 0 ? "Cobrar adelantada" : "Cobrar"}
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === "recibos" && (
        <Bloque titulo={`Recibos emitidos (${recibos.length})`}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-brand-border text-xs uppercase tracking-wide text-slate-500">
                  <th className="py-2">Recibo</th><th>Fecha</th><th>Cliente</th><th>Cuota</th><th>Medio</th><th className="text-right">Importe</th><th />
                </tr>
              </thead>
              <tbody>
                {[...recibos].reverse().map((r) => {
                  const c = clientes.find((x) => x.id === r.clienteId);
                  return (
                    <tr key={r.numero} className={`border-b border-brand-border/60 ${FILA_CLICABLE}`} {...filaClicable(() => setRecibo(r))}>
                      <td className="py-2 font-medium">{r.numero}</td>
                      <td>{fecha(r.fecha)}</td>
                      <td>{c ? `${c.apellido}, ${c.nombre}` : "—"}</td>
                      <td>{r.cuota === 0 ? "Cancelación" : r.cuota}</td>
                      <td>{r.medio}</td>
                      <td className="text-right font-medium">{pesos(r.monto)}</td>
                      <td className="text-right"><button type="button" className="font-medium text-brand hover:underline" onClick={() => setRecibo(r)}>Ver recibo</button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Bloque>
      )}

      {cobrando && (
        <Modal titulo="Registrar pago" onCerrar={() => setCobrando(null)} ancho="max-w-md">
          <p className="text-sm">
            <strong>{cobrando.cliente.nombre} {cobrando.cliente.apellido}</strong> · DNI {cobrando.cliente.dni}
            <br />Cuota {cobrando.cuota}/{cobrando.total} del préstamo N° {String(cobrando.prestamo.numero).padStart(6, "0")}
          </p>
          <p className="my-4 rounded-xl bg-brand-soft p-3 text-center text-2xl font-bold text-brand">{pesos(cobrando.monto)}</p>
          <label className="block text-sm font-semibold">
            Medio de pago
            <select className={`${INPUT} mt-1`} value={medio} onChange={(e) => setMedio(e.target.value as ReciboDemo["medio"])}>
              <option>Transferencia</option>
              <option>Efectivo</option>
            </select>
          </label>
          <div className="mt-5 flex justify-end gap-2">
            <button type="button" className={BOTON_SEC} onClick={() => setCobrando(null)}>Cancelar</button>
            <button type="button" className={BOTON} onClick={confirmarCobro}>Confirmar y emitir recibo</button>
          </div>
        </Modal>
      )}

      {recibo && clientes.find((c) => c.id === recibo.clienteId) && (
        <ReciboDePago recibo={recibo} cliente={clientes.find((c) => c.id === recibo.clienteId)!} onCerrar={() => setRecibo(null)} />
      )}

      {ficha && (
        <Modal titulo="Ficha del cliente en cobranzas" onCerrar={() => setFicha(null)} ancho="max-w-4xl">
          <FichaCliente cliente={ficha} />
        </Modal>
      )}
    </>
  );
}
