"use client";

import { useSyncExternalStore } from "react";
import {
  armarCuotas,
  crearEstadoInicial,
  hoyLocalISO,
  perfilPorTna,
  proximaCuota,
  totalPrestamo,
  type ClienteDemo,
  type EstadoDemo,
  type PrestamoDemo,
  type ReciboDemo,
  type SolicitudDemo,
} from "./datos";
import type { PerfilId } from "@/lib/credimarket/cotizar";

/**
 * Estado compartido por todas las pantallas de demostración. Se guarda en el navegador para que el recorrido
 * (solicitud → cliente → legajo → contrato → préstamo → cobro) sobreviva a los cambios de página; se reinicia
 * desde Configuración o cuando cambia el día (las fechas del ejemplo se arman respecto de "hoy").
 */
const CLAVE = "credimarket-demo-estado-v2";
const inicial: EstadoDemo = crearEstadoInicial(hoyLocalISO());

function leerGuardado(): EstadoDemo | null {
  if (typeof window === "undefined") return null;
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    if (!crudo) return null;
    const g = JSON.parse(crudo) as EstadoDemo;
    return g.hoy === hoyLocalISO() && Array.isArray(g.solicitudes) && Array.isArray(g.clientes) ? g : null;
  } catch {
    return null;
  }
}

let estado: EstadoDemo = leerGuardado() ?? inicial;
const oyentes = new Set<() => void>();

function emitir(siguiente: EstadoDemo) {
  estado = siguiente;
  try {
    window.localStorage.setItem(CLAVE, JSON.stringify(siguiente));
  } catch {
    /* sin almacenamiento: queda solo en memoria */
  }
  oyentes.forEach((f) => f());
}

export function useDemo(): EstadoDemo {
  return useSyncExternalStore(
    (f) => {
      oyentes.add(f);
      return () => oyentes.delete(f);
    },
    () => estado,
    () => inicial,
  );
}

const nuevoId = (pre: string) => `${pre}${Date.now().toString(36)}${Math.floor(Math.random() * 99)}`;

const soloDigitos = (v: string) => v.replace(/\D/g, "");
const num = (v: string | undefined) => Number(soloDigitos(v ?? "")) || 0;
const fmt = (n: number) => new Intl.NumberFormat("es-AR").format(n);
const nro = (n: number) => String(n).padStart(6, "0");

/** "María de los Ángeles Pérez" → nombre "María de los Ángeles", apellido "Pérez". */
function separarNombre(completo: string): { nombre: string; apellido: string } {
  const partes = completo.trim().split(/\s+/);
  return partes.length < 2 ? { nombre: completo.trim(), apellido: "" } : { nombre: partes.slice(0, -1).join(" "), apellido: partes[partes.length - 1] };
}

export interface DatosCliente {
  nombre: string;
  apellido: string;
  dni: string;
  telefono?: string;
  email?: string;
  direccion?: string;
  laboral?: ClienteDemo["laboral"];
  ingresoMensual?: number;
}

export interface ResultadoContrato {
  prestamo: PrestamoDemo;
  cliente: ClienteDemo;
  clienteNuevo: boolean;
  yaExistia: boolean;
}

export const acciones = {
  /** Vuelve a los datos de ejemplo originales (borra lo cargado durante la demo). */
  reiniciar() {
    try {
      window.localStorage.removeItem(CLAVE);
    } catch {
      /* nada */
    }
    emitir(crearEstadoInicial(hoyLocalISO()));
  },

  /** Entra una solicitud de evaluación completada en /solicitar. Queda pendiente de revisión. */
  recibirSolicitud(r: Record<string, string>): SolicitudDemo {
    const nueva: SolicitudDemo = {
      id: nuevoId("s"),
      fecha: estado.hoy,
      nombre: (r.nombre ?? "").trim(),
      dni: soloDigitos(r.dni ?? ""),
      telefono: r.telefono ?? "",
      email: r.email ?? "",
      domicilio: r.domicilio ?? "",
      monto: num(r.monto),
      cuotas: num(r.cuotas),
      destino: r.destino ?? "",
      laboral: /depend/i.test(r.relacion ?? "") ? "En relación de dependencia" : "Monotributista",
      ingreso: num(r.ingreso),
      estado: "pendiente",
      respuestas: r,
    };
    emitir({ ...estado, solicitudes: [nueva, ...estado.solicitudes] });
    return nueva;
  },

  /** Aprueba la solicitud: nace el cliente (o se reutiliza si ya estaba por DNI) con el legajo por completar. */
  aprobarSolicitud(id: string): ClienteDemo | null {
    const s = estado.solicitudes.find((x) => x.id === id);
    if (!s) return null;
    const existente = estado.clientes.find((c) => c.dni === s.dni);
    const { nombre, apellido } = separarNombre(s.nombre);
    const cliente: ClienteDemo = existente ?? {
      id: nuevoId("c"),
      nombre,
      apellido,
      dni: s.dni,
      telefono: s.telefono,
      email: s.email,
      direccion: s.domicilio,
      laboral: s.laboral,
      ingresoMensual: s.ingreso,
      cuenta: s.respuestas.cuenta || undefined,
      // La consulta a Veraz y al BCRA se hace al aprobar; falta la documentación y verificar las referencias.
      legajo: { documentacion: false, referencias: false, bcra: true, veraz: true },
    };
    emitir({
      ...estado,
      clientes: existente ? estado.clientes : [...estado.clientes, cliente],
      solicitudes: estado.solicitudes.map((x) => (x.id === id ? { ...x, estado: "aprobada" as const, clienteId: cliente.id } : x)),
      documentos: [
        { id: nuevoId("d"), fecha: estado.hoy, tipo: "Solicitud de evaluación", clienteId: cliente.id, detalle: `Aprobada · $ ${fmt(s.monto)} en ${s.cuotas} cuotas` },
        ...estado.documentos,
      ],
    });
    return cliente;
  },

  rechazarSolicitud(id: string) {
    emitir({ ...estado, solicitudes: estado.solicitudes.map((x) => (x.id === id ? { ...x, estado: "rechazada" as const } : x)) });
  },

  /** Se armó y descargó el legajo: el cliente queda con documentación y referencias completas (y se crea si no estaba). */
  legajoEntregado(d: DatosCliente): ClienteDemo {
    const dni = soloDigitos(d.dni);
    const existente = estado.clientes.find((c) => c.dni === dni);
    const base: ClienteDemo = existente ?? {
      id: nuevoId("c"),
      nombre: d.nombre,
      apellido: d.apellido,
      dni,
      telefono: d.telefono ?? "",
      email: d.email ?? "",
      direccion: d.direccion ?? "",
      laboral: d.laboral ?? "En relación de dependencia",
      ingresoMensual: d.ingresoMensual ?? 0,
      legajo: { documentacion: false, referencias: false, bcra: true, veraz: true },
    };
    const cliente: ClienteDemo = { ...base, legajo: { ...base.legajo, documentacion: true, referencias: true } };
    emitir({
      ...estado,
      clientes: existente ? estado.clientes.map((c) => (c.id === cliente.id ? cliente : c)) : [...estado.clientes, cliente],
      documentos: [{ id: nuevoId("d"), fecha: estado.hoy, tipo: "Legajo de cliente", clienteId: cliente.id, detalle: "Legajo completo, listo para el contrato" }, ...estado.documentos],
    });
    return cliente;
  },

  /**
   * Se emitió el contrato de mutuo: queda el préstamo activo con su cronograma (el del contrato), el cliente en la
   * cartera y el contrato y el pagaré en el historial. Si ya se emitió el mismo número para ese cliente, no duplica.
   */
  emitirContrato(d: {
    numeroContrato: string;
    nombreCompleto: string;
    dni: string;
    domicilio: string;
    email: string;
    capital: number;
    cuotas: number;
    importeCuota: number;
    tnaSinIva: number;
    fechaContrato: string;
    fechaPrimeraCuota: string;
  }): ResultadoContrato | null {
    const dni = soloDigitos(d.dni);
    const numeroContrato = nro(num(d.numeroContrato) || estado.prestamos.length + 1);
    let cliente = estado.clientes.find((c) => c.dni === dni);
    const yaEmitido = cliente && estado.prestamos.find((p) => p.clienteId === cliente!.id && p.contratoNumero === numeroContrato);
    if (yaEmitido && cliente) return { prestamo: yaEmitido, cliente, clienteNuevo: false, yaExistia: true };

    const fechas = armarFechas(d.fechaPrimeraCuota, d.cuotas);
    if (!(d.capital > 0) || d.cuotas < 1) return null;
    const clienteNuevo = !cliente;
    if (!cliente) {
      const { nombre, apellido } = separarNombre(d.nombreCompleto);
      cliente = { id: nuevoId("c"), nombre, apellido, dni, telefono: "", email: d.email, direccion: d.domicilio, laboral: "En relación de dependencia", ingresoMensual: 0, legajo: { documentacion: false, referencias: false, bcra: true, veraz: true } };
    }
    const numero = estado.prestamos.length + 1;
    const prestamo: PrestamoDemo = {
      id: nuevoId("p"),
      numero,
      clienteId: cliente.id,
      capital: d.capital,
      fechaOtorgamiento: d.fechaContrato,
      cuotas: fechas.map((fecha, i) => ({ numero: i + 1, fecha, monto: d.importeCuota })),
      estado: "activo",
      perfil: perfilPorTna(d.cuotas, d.tnaSinIva),
      contratoNumero: numeroContrato,
      nota: `Contrato de mutuo N° ${numeroContrato}`,
    };
    const det = `Préstamo N° ${nro(numero)}`;
    emitir({
      ...estado,
      clientes: clienteNuevo ? [...estado.clientes, cliente] : estado.clientes,
      prestamos: [...estado.prestamos, prestamo],
      documentos: [
        { id: nuevoId("d"), fecha: d.fechaContrato, tipo: "Contrato de mutuo", clienteId: cliente.id, detalle: `${det} · $ ${fmt(d.capital)}` },
        { id: nuevoId("d"), fecha: d.fechaContrato, tipo: "Pagaré sin protesto", clienteId: cliente.id, detalle: det },
        ...estado.documentos,
      ],
    });
    return { prestamo, cliente, clienteNuevo, yaExistia: false };
  },

  /** Registra el pago de la próxima cuota impaga y emite el recibo. */
  registrarPago(prestamoId: string, medio: ReciboDemo["medio"]): ReciboDemo | null {
    const p = estado.prestamos.find((x) => x.id === prestamoId);
    const cuota = p && proximaCuota(p);
    if (!p || !cuota) return null;
    const numero = `R-${String(estado.recibos.length + 1).padStart(5, "0")}`;
    const recibo: ReciboDemo = { numero, prestamoId, clienteId: p.clienteId, cuota: cuota.numero, monto: cuota.monto, fecha: estado.hoy, medio };
    const cuotas = p.cuotas.map((c) => (c.numero === cuota.numero ? { ...c, pagadaEl: estado.hoy, recibo: numero } : c));
    const completo = cuotas.every((c) => c.pagadaEl);
    emitir({
      ...estado,
      recibos: [...estado.recibos, recibo],
      documentos: [{ id: nuevoId("d"), fecha: estado.hoy, tipo: "Recibo de pago", clienteId: p.clienteId, detalle: `${numero} · cuota ${cuota.numero}` }, ...estado.documentos],
      prestamos: estado.prestamos.map((x) =>
        x.id === prestamoId ? { ...x, cuotas, estado: completo ? "cancelado" : x.estado, canceladoEl: completo ? estado.hoy : x.canceladoEl } : x,
      ),
    });
    return recibo;
  },

  /** Da de alta un préstamo y deja el contrato y el pagaré en el historial de documentos. */
  altaPrestamo(clienteId: string, capital: number, cantidad: number, fecha: string, perfil: PerfilId = "estandar"): PrestamoDemo | null {
    const cuotas = armarCuotas(capital, cantidad, fecha, perfil);
    if (!cuotas) return null;
    const numero = estado.prestamos.length + 1;
    const nuevo: PrestamoDemo = { id: nuevoId("p"), numero, clienteId, capital, fechaOtorgamiento: fecha, cuotas, estado: "activo", perfil };
    const det = `Préstamo N° ${String(numero).padStart(6, "0")}`;
    emitir({
      ...estado,
      prestamos: [...estado.prestamos, nuevo],
      documentos: [
        { id: nuevoId("d"), fecha, tipo: "Contrato de mutuo", clienteId, detalle: `${det} · $ ${new Intl.NumberFormat("es-AR").format(capital)}` },
        { id: nuevoId("d"), fecha, tipo: "Pagaré sin protesto", clienteId, detalle: det },
        ...estado.documentos,
      ],
    });
    return nuevo;
  },

  /** Edita el importe de las cuotas pendientes y la fecha de la próxima. */
  editarPrestamo(prestamoId: string, importeCuota: number, fechaProxima: string, nota: string) {
    emitir({
      ...estado,
      prestamos: estado.prestamos.map((p) => {
        if (p.id !== prestamoId) return p;
        const prox = proximaCuota(p);
        if (!prox) return p;
        const desde = [...p.cuotas].filter((c) => !c.pagadaEl);
        const fechas = armarFechas(fechaProxima, desde.length);
        const cuotas = p.cuotas.map((c) => {
          const i = desde.findIndex((d) => d.numero === c.numero);
          return i < 0 ? c : { ...c, monto: importeCuota, fecha: fechas[i] };
        });
        return { ...p, cuotas, nota: nota || p.nota };
      }),
    });
  },

  /** Refinancia: el préstamo viejo queda refinanciado y nace uno nuevo por el saldo (con quita opcional). */
  refinanciar(prestamoId: string, quita: number, cantidad: number): PrestamoDemo | null {
    const p = estado.prestamos.find((x) => x.id === prestamoId);
    if (!p) return null;
    const saldo = p.cuotas.filter((c) => !c.pagadaEl).reduce((s, c) => s + c.monto, 0);
    const base = Math.max(1000, saldo - quita);
    const cuotas = armarCuotas(base, cantidad, estado.hoy, p.perfil ?? "estandar");
    if (!cuotas) return null;
    const numero = estado.prestamos.length + 1;
    const nuevo: PrestamoDemo = {
      id: nuevoId("p"),
      numero,
      clienteId: p.clienteId,
      capital: base,
      fechaOtorgamiento: estado.hoy,
      cuotas,
      estado: "activo",
      refinanciaA: p.id,
      perfil: p.perfil,
      nota: `Refinanciación del préstamo N° ${String(p.numero).padStart(6, "0")}`,
    };
    emitir({
      ...estado,
      prestamos: [...estado.prestamos.map((x) => (x.id === prestamoId ? { ...x, estado: "refinanciado" as const, canceladoEl: estado.hoy } : x)), nuevo],
      documentos: [{ id: nuevoId("d"), fecha: estado.hoy, tipo: "Contrato de refinanciación", clienteId: p.clienteId, detalle: `Saldo $ ${new Intl.NumberFormat("es-AR").format(saldo)} · quita $ ${new Intl.NumberFormat("es-AR").format(quita)}` }, ...estado.documentos],
    });
    return nuevo;
  },

  /** Cancelación anticipada: se cobra el saldo en un solo pago. */
  cancelarAnticipado(prestamoId: string) {
    const p = estado.prestamos.find((x) => x.id === prestamoId);
    if (!p) return;
    const total = p.cuotas.filter((c) => !c.pagadaEl).reduce((s, c) => s + c.monto, 0);
    const numero = `R-${String(estado.recibos.length + 1).padStart(5, "0")}`;
    emitir({
      ...estado,
      recibos: [...estado.recibos, { numero, prestamoId, clienteId: p.clienteId, cuota: 0, monto: total, fecha: estado.hoy, medio: "Transferencia" }],
      prestamos: estado.prestamos.map((x) =>
        x.id === prestamoId ? { ...x, estado: "cancelado" as const, canceladoEl: estado.hoy, cuotas: x.cuotas.map((c) => (c.pagadaEl ? c : { ...c, pagadaEl: estado.hoy, recibo: numero })) } : x,
      ),
    });
  },

  cambiarDiasAviso(dias: number) {
    emitir({ ...estado, diasAviso: dias });
  },

  /** Alta de un cliente nuevo (por ejemplo, desde el legajo). */
  altaCliente(c: Omit<ClienteDemo, "id">): ClienteDemo {
    const nuevo = { ...c, id: nuevoId("c") };
    emitir({ ...estado, clientes: [...estado.clientes, nuevo] });
    return nuevo;
  },
};

function armarFechas(primera: string, cantidad: number): string[] {
  const [a, m, d] = primera.split("-").map(Number);
  return Array.from({ length: cantidad }, (_, i) => {
    const total = m - 1 + i;
    const anio = a + Math.floor(total / 12);
    const mes = ((total % 12) + 12) % 12;
    const ultimo = new Date(Date.UTC(anio, mes + 1, 0)).getUTCDate();
    return new Date(Date.UTC(anio, mes, Math.min(d, ultimo))).toISOString().slice(0, 10);
  });
}

export { totalPrestamo };
