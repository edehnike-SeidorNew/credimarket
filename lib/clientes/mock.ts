// Datos de demostración: salen de la misma cartera que usan préstamos y cobranzas.
import { crearEstadoInicial, diasAtraso, hoyLocalISO } from "@/lib/demo/datos";
import { formatFechaCorta } from "@/lib/format/dateEs";

export type EstadoCliente = "Activo" | "En mora" | "Cancelado" | "Inactivo";

export interface ClienteMock {
  id: string;
  estado: EstadoCliente;
  // Datos personales (los pide el legajo)
  nombre: string;
  apellido: string;
  dni: string;
  email: string;
  telefono: string;
  direccion: string;
  codigoPostal: string;
  referencias: string;
  // Sin contrato hasta que se cargue uno para ese cliente
  contrato?: {
    montoPrestado: number;
    montoADevolver: number;
    cantidadCuotas: number;
    importeCuota: number;
    periodicidad: string;
    fechaPrimeraCuota: string;
    fechaContrato: string;
    fechaVencimientoPagare: string;
  };
}

const estadoDemo = crearEstadoInicial(hoyLocalISO());

export const CLIENTES_MOCK: ClienteMock[] = estadoDemo.clientes.map((c) => {
  const propios = estadoDemo.prestamos.filter((p) => p.clienteId === c.id);
  const activo = propios.find((p) => p.estado === "activo");
  const enMora = propios.some((p) => diasAtraso(p, estadoDemo.hoy) > 0);
  const estado: EstadoCliente = enMora ? "En mora" : activo ? "Activo" : propios.length ? "Cancelado" : "Inactivo";
  const ref = activo ?? propios[propios.length - 1];
  return {
    id: c.id,
    estado,
    nombre: c.nombre,
    apellido: c.apellido,
    dni: c.dni,
    email: c.email,
    telefono: c.telefono,
    direccion: c.direccion,
    codigoPostal: "",
    referencias: c.laboral,
    contrato: ref
      ? {
          montoPrestado: ref.capital,
          montoADevolver: ref.cuotas.reduce((s, q) => s + q.monto, 0),
          cantidadCuotas: ref.cuotas.length,
          importeCuota: ref.cuotas[0]?.monto ?? 0,
          periodicidad: "Mensual",
          fechaPrimeraCuota: formatFechaCorta(ref.cuotas[0]?.fecha ?? ref.fechaOtorgamiento),
          fechaContrato: formatFechaCorta(ref.fechaOtorgamiento),
          fechaVencimientoPagare: formatFechaCorta(ref.cuotas[ref.cuotas.length - 1]?.fecha ?? ref.fechaOtorgamiento),
        }
      : undefined,
  };
});
