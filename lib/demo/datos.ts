/**
 * Datos de demostración de la financiera (en memoria): clientes, préstamos, cuotas y pagos.
 * Todo es ficticio. Se reinicia al recargar la página.
 */
import { sumarMeses } from "@/lib/cotizador/calcular";
import { ESCALAS, cotizarPlan, type PerfilId } from "@/lib/credimarket/cotizar";

export type EstadoPrestamo = "activo" | "cancelado" | "refinanciado";

export interface ClienteDemo {
  id: string;
  nombre: string;
  apellido: string;
  dni: string;
  telefono: string;
  email: string;
  direccion: string;
  /** Situación laboral: define qué documentación se pidió. */
  laboral: "En relación de dependencia" | "Monotributista";
  ingresoMensual: number;
  /** Alias, CBU o CVU de la cuenta a su nombre (lo informa en la solicitud). */
  cuenta?: string;
  /** Etapas del legajo, para el control "está todo bien". */
  legajo: { documentacion: boolean; referencias: boolean; bcra: boolean; veraz: boolean };
}

export interface CuotaDemo {
  numero: number;
  fecha: string;
  monto: number;
  /** Fecha en que se pagó; vacío si sigue pendiente. */
  pagadaEl?: string;
  recibo?: string;
}

export interface PrestamoDemo {
  id: string;
  numero: number;
  clienteId: string;
  capital: number;
  fechaOtorgamiento: string;
  cuotas: CuotaDemo[];
  estado: EstadoPrestamo;
  canceladoEl?: string;
  /** Si nació de refinanciar otro. */
  refinanciaA?: string;
  nota?: string;
  /** Perfil de tasas con el que se otorgó (Estándar o Preferencial). */
  perfil?: PerfilId;
  /** Número del contrato de mutuo del que nació, si se emitió desde Contratos. */
  contratoNumero?: string;
}

export interface ReciboDemo {
  numero: string;
  prestamoId: string;
  clienteId: string;
  cuota: number;
  monto: number;
  fecha: string;
  medio: "Transferencia" | "Efectivo";
}

export interface DocumentoDemo {
  id: string;
  fecha: string;
  tipo: string;
  clienteId: string;
  detalle: string;
}

/** Solicitud de evaluación crediticia recibida por /solicitar. Al aprobarla nace el cliente. */
export interface SolicitudDemo {
  id: string;
  fecha: string;
  nombre: string;
  dni: string;
  telefono: string;
  email: string;
  domicilio: string;
  monto: number;
  cuotas: number;
  destino: string;
  laboral: ClienteDemo["laboral"];
  ingreso: number;
  estado: "pendiente" | "aprobada" | "rechazada";
  clienteId?: string;
  /** Respuestas completas del formulario (id de pregunta → respuesta). */
  respuestas: Record<string, string>;
}

export interface EstadoDemo {
  hoy: string;
  solicitudes: SolicitudDemo[];
  clientes: ClienteDemo[];
  prestamos: PrestamoDemo[];
  recibos: ReciboDemo[];
  documentos: DocumentoDemo[];
  /** Cuántos días antes del vencimiento se avisa al cliente. */
  diasAviso: number;
}

// ── Fechas ─────────────────────────────────────────────────────────────────────────────────────────
export function hoyLocalISO(): string {
  const d = new Date();
  const dos = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
}

export function sumarDiasISO(iso: string, dias: number): string {
  const [a, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

export function diasEntre(desde: string, hasta: string): number {
  const f = (s: string) => {
    const [a, m, d] = s.split("-").map(Number);
    return Date.UTC(a, m - 1, d);
  };
  return Math.round((f(hasta) - f(desde)) / 86400000);
}

// ── Cálculos de un préstamo ────────────────────────────────────────────────────────────────────────
export function cuotasPagadas(p: PrestamoDemo): number {
  return p.cuotas.filter((c) => c.pagadaEl).length;
}

export function proximaCuota(p: PrestamoDemo): CuotaDemo | null {
  return p.cuotas.find((c) => !c.pagadaEl) ?? null;
}

/** Días de atraso de la cuota más vieja impaga (0 si está al día). */
export function diasAtraso(p: PrestamoDemo, hoy: string): number {
  if (p.estado !== "activo") return 0;
  const c = proximaCuota(p);
  if (!c) return 0;
  return Math.max(0, diasEntre(c.fecha, hoy));
}

export function saldoPendiente(p: PrestamoDemo): number {
  return p.cuotas.filter((c) => !c.pagadaEl).reduce((s, c) => s + c.monto, 0);
}

export function totalPrestamo(p: PrestamoDemo): number {
  return p.cuotas.reduce((s, c) => s + c.monto, 0);
}

/** Cronograma mensual con las tasas de Credimarket (cuota fija, sistema francés). Si el plan no es válido, devuelve null. */
export function armarCuotas(capital: number, cantidad: number, fechaOtorgamiento: string, perfil: PerfilId = "estandar"): CuotaDemo[] | null {
  const tna = ESCALAS[perfil][cantidad];
  if (!(capital > 0) || !Number.isInteger(cantidad) || tna === undefined) return null;
  const { cuotaFija } = cotizarPlan(capital, capital, cantidad, tna);
  return Array.from({ length: cantidad }, (_, i) => ({ numero: i + 1, fecha: sumarMeses(fechaOtorgamiento, i + 1), monto: cuotaFija }));
}

/** Perfil cuyas tasas coinciden con la TNA sin IVA (en %) de un contrato; Estándar si no hay coincidencia. */
export function perfilPorTna(cuotas: number, tnaSinIva: number): PerfilId {
  const coincide = (p: PerfilId) => {
    const t = ESCALAS[p][cuotas];
    return t !== undefined && Math.abs(t / 1.21 - tnaSinIva) < 0.05;
  };
  return coincide("preferencial") && !coincide("estandar") ? "preferencial" : "estandar";
}

// ── Scoring ────────────────────────────────────────────────────────────────────────────────────────
export type CategoriaScoring = "Excelente" | "Bueno" | "Regular" | "Riesgoso";

export interface Scoring {
  puntos: number; // 0 a 1000
  categoria: CategoriaScoring;
  /** Puntos que aportó cada factor, para mostrar de dónde sale. */
  factores: { nombre: string; puntos: number; maximo: number; detalle: string }[];
  /** Monto máximo sugerido para un próximo préstamo. */
  montoSugerido: number;
}

/** Semilla estable a partir del DNI para los datos externos simulados (antecedentes comerciales y BCRA). */
export function semillaDni(dni: string): number {
  let h = 7;
  for (const ch of dni.replace(/\D/g, "")) h = (h * 31 + Number(ch) + 3) % 9973;
  return h;
}

export interface ConsultaExterna {
  veraz: { score: number; categoria: string; deudaTotal: number; consultas90: number; juicios: number; chequesRechazados: number };
  bcra: { situacion: number; entidades: number; deudaTotal: number };
}

/** Respuesta simulada de antecedentes comerciales y de la Central de deudores del BCRA para un DNI. */
export function consultarExterno(dni: string): ConsultaExterna {
  const s = semillaDni(dni);
  const score = 380 + (s % 560);
  const situacion = score >= 700 ? 1 : score >= 560 ? 2 : score >= 470 ? 3 : 4;
  return {
    veraz: {
      score,
      categoria: score >= 800 ? "Muy bajo riesgo" : score >= 650 ? "Bajo riesgo" : score >= 520 ? "Riesgo medio" : "Riesgo alto",
      deudaTotal: situacion === 1 ? (s % 7) * 90000 : (s % 11) * 140000 + 80000,
      consultas90: s % 6,
      juicios: situacion >= 4 ? 1 : 0,
      chequesRechazados: situacion >= 3 ? (s % 3) : 0,
    },
    bcra: { situacion, entidades: 1 + (s % 4), deudaTotal: situacion === 1 ? (s % 5) * 120000 : (s % 9) * 170000 + 100000 },
  };
}

export function calcularScoring(cliente: ClienteDemo, prestamos: PrestamoDemo[], hoy: string): Scoring {
  const externo = consultarExterno(cliente.dni);
  const propios = prestamos.filter((p) => p.clienteId === cliente.id);

  // 1) Antecedentes comerciales: hasta 400 puntos
  const pVeraz = Math.round(((externo.veraz.score - 300) / 700) * 400);
  // 2) Cómo pagó con nosotros: hasta 400 puntos
  const cuotasVencidas = propios.flatMap((p) => p.cuotas.filter((c) => c.fecha <= hoy));
  const pagadasEnTermino = cuotasVencidas.filter((c) => c.pagadaEl && diasEntre(c.fecha, c.pagadaEl) <= 3).length;
  const impagas = cuotasVencidas.filter((c) => !c.pagadaEl);
  const maxAtraso = impagas.reduce((m, c) => Math.max(m, diasEntre(c.fecha, hoy)), 0);
  let pHistorial = cuotasVencidas.length === 0 ? 240 : Math.round((pagadasEnTermino / cuotasVencidas.length) * 400);
  pHistorial -= Math.min(200, maxAtraso * 4);
  pHistorial = Math.max(0, pHistorial);
  // 3) BCRA: hasta 200 puntos
  const pBcra = { 1: 200, 2: 130, 3: 60, 4: 0, 5: 0 }[Math.min(5, externo.bcra.situacion) as 1 | 2 | 3 | 4 | 5];

  const puntos = Math.max(0, Math.min(1000, pVeraz + pHistorial + pBcra));
  const categoria: CategoriaScoring = puntos >= 800 ? "Excelente" : puntos >= 620 ? "Bueno" : puntos >= 450 ? "Regular" : "Riesgoso";
  const base = Math.round((cliente.ingresoMensual * 0.35) / 1000) * 1000;
  const mult = { Excelente: 2.5, Bueno: 1.8, Regular: 1, Riesgoso: 0 }[categoria];
  return {
    puntos,
    categoria,
    factores: [
      { nombre: "Antecedentes comerciales", puntos: pVeraz, maximo: 400, detalle: `Score ${externo.veraz.score} · ${externo.veraz.categoria}` },
      {
        nombre: "Historial de pagos propio",
        puntos: pHistorial,
        maximo: 400,
        detalle: cuotasVencidas.length ? `${pagadasEnTermino} de ${cuotasVencidas.length} cuotas pagadas en término` : "Cliente nuevo, sin historial",
      },
      { nombre: "Central de deudores (BCRA)", puntos: pBcra, maximo: 200, detalle: `Situación ${externo.bcra.situacion} en ${externo.bcra.entidades} entidades` },
    ],
    montoSugerido: Math.round((base * mult) / 10000) * 10000,
  };
}

// ── Datos iniciales ────────────────────────────────────────────────────────────────────────────────
const CLIENTES: ClienteDemo[] = [
  { id: "c1", nombre: "Carolina", apellido: "Méndez", dni: "30111222", telefono: "11 2345-6789", email: "carolina@ejemplo.com", direccion: "Av. Siempreviva 742, Morón", laboral: "En relación de dependencia", ingresoMensual: 780000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c2", nombre: "Martín", apellido: "Rossi", dni: "27456789", telefono: "11 3456-7890", email: "martin.rossi@ejemplo.com", direccion: "Belgrano 1540, Ituzaingó", laboral: "Monotributista", ingresoMensual: 620000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c3", nombre: "Sofía", apellido: "Peralta", dni: "35222333", telefono: "11 4567-8901", email: "sofia.peralta@ejemplo.com", direccion: "San Martín 320, Haedo", laboral: "En relación de dependencia", ingresoMensual: 910000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c4", nombre: "Diego", apellido: "Herrera", dni: "29876543", telefono: "11 5678-9012", email: "diego.herrera@ejemplo.com", direccion: "Mitre 88, Castelar", laboral: "Monotributista", ingresoMensual: 540000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c5", nombre: "Lucía", apellido: "Fernández", dni: "33444555", telefono: "11 6789-0123", email: "lucia.fernandez@ejemplo.com", direccion: "Rivadavia 2210, Morón", laboral: "En relación de dependencia", ingresoMensual: 850000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c6", nombre: "Pablo", apellido: "Giménez", dni: "31555666", telefono: "11 7890-1234", email: "pablo.gimenez@ejemplo.com", direccion: "Sarmiento 975, Merlo", laboral: "En relación de dependencia", ingresoMensual: 700000, legajo: { documentacion: true, referencias: true, bcra: true, veraz: true } },
  { id: "c7", nombre: "Valeria", apellido: "Domínguez", dni: "36777888", telefono: "11 8901-2345", email: "valeria.dominguez@ejemplo.com", direccion: "Alsina 450, Ramos Mejía", laboral: "Monotributista", ingresoMensual: 580000, legajo: { documentacion: true, referencias: false, bcra: true, veraz: false } },
  { id: "c8", nombre: "Nicolás", apellido: "Acosta", dni: "38999000", telefono: "11 9012-3456", email: "nicolas.acosta@ejemplo.com", direccion: "Moreno 1200, Ciudadela", laboral: "En relación de dependencia", ingresoMensual: 660000, legajo: { documentacion: false, referencias: false, bcra: false, veraz: false } },
];

interface Semilla {
  clienteId: string;
  capital: number;
  cuotas: number;
  /** Hace cuántos días se otorgó (préstamos ya cancelados). */
  hace?: number;
  /** Días hasta el vencimiento de la próxima cuota impaga (negativo = ya vencida). */
  venceEn?: number;
  /** Cuántas cuotas se pagaron en término (el resto, pendientes). */
  pagadas: number;
  estado?: EstadoPrestamo;
  /** Días tarde con que se pagó la última cuota. */
  tarde?: number;
}

const SEMILLAS: Semilla[] = [
  { clienteId: "c1", capital: 300000, cuotas: 3, venceEn: 2, pagadas: 1 },
  { clienteId: "c2", capital: 200000, cuotas: 4, venceEn: 0, pagadas: 1 },
  { clienteId: "c3", capital: 500000, cuotas: 3, venceEn: 1, pagadas: 2 },
  { clienteId: "c4", capital: 150000, cuotas: 2, venceEn: -12, pagadas: 0 },
  { clienteId: "c5", capital: 400000, cuotas: 4, venceEn: 3, pagadas: 0 },
  { clienteId: "c6", capital: 250000, cuotas: 3, venceEn: -4, pagadas: 2, tarde: 6 },
  { clienteId: "c6", capital: 120000, cuotas: 2, hace: 210, pagadas: 2, estado: "cancelado" },
  { clienteId: "c3", capital: 200000, cuotas: 3, hace: 240, pagadas: 3, estado: "cancelado" },
  { clienteId: "c1", capital: 100000, cuotas: 2, hace: 190, pagadas: 2, estado: "cancelado" },
  { clienteId: "c5", capital: 180000, cuotas: 3, hace: 260, pagadas: 3, estado: "cancelado" },
];

/** Dos solicitudes pendientes de ejemplo, para que la bandeja no arranque vacía. */
function solicitudesIniciales(hoy: string): SolicitudDemo[] {
  const base = (id: string, hace: number, o: Omit<SolicitudDemo, "id" | "fecha" | "estado">): SolicitudDemo => ({ id, fecha: sumarDiasISO(hoy, -hace), estado: "pendiente", ...o });
  return [
    base("s1", 1, {
      nombre: "Julián Benítez", dni: "34567890", telefono: "11 4321-8765", email: "julian.benitez@ejemplo.com", domicilio: "Güemes 640, Haedo",
      monto: 400000, cuotas: 4, destino: "Arreglos en el hogar", laboral: "En relación de dependencia", ingreso: 950000,
      respuestas: { cuenta: "julian.benitez.mp", nombre: "Julián Benítez", dni: "34567890", monto: "400000", cuotas: "4", destino: "Arreglos en el hogar", relacion: "En relación de dependencia", ingreso: "950000", tieneDni: "Sí", tieneIngresos: "Sí", tieneGarante: "No" },
    }),
    base("s2", 0, {
      nombre: "Camila Torres", dni: "37123456", telefono: "11 5566-7788", email: "camila.torres@ejemplo.com", domicilio: "Italia 1180, Morón",
      monto: 250000, cuotas: 3, destino: "Capital de trabajo", laboral: "Monotributista", ingreso: 720000,
      respuestas: { cuenta: "camila.torres.cvu", nombre: "Camila Torres", dni: "37123456", monto: "250000", cuotas: "3", destino: "Capital de trabajo", relacion: "Monotributista", ingreso: "720000", tieneDni: "Sí", tieneIngresos: "Sí", tieneGarante: "Sí" },
    }),
  ];
}

export function crearEstadoInicial(hoy: string): EstadoDemo {
  const prestamos: PrestamoDemo[] = [];
  const recibos: ReciboDemo[] = [];
  const documentos: DocumentoDemo[] = [];
  let nroRecibo = 1;

  SEMILLAS.forEach((s, i) => {
    const otorg = s.venceEn !== undefined ? sumarMeses(sumarDiasISO(hoy, s.venceEn), -(s.pagadas + 1)) : sumarDiasISO(hoy, -(s.hace ?? 0));
    const cuotas = armarCuotas(s.capital, s.cuotas, otorg) ?? [];
    const id = `p${i + 1}`;
    cuotas.forEach((c) => {
      if (c.numero <= s.pagadas) {
        const ultima = c.numero === s.pagadas;
        c.pagadaEl = sumarDiasISO(c.fecha, ultima && s.tarde ? s.tarde : 0);
        c.recibo = `R-${String(nroRecibo).padStart(5, "0")}`;
        recibos.push({
          numero: c.recibo,
          prestamoId: id,
          clienteId: s.clienteId,
          cuota: c.numero,
          monto: c.monto,
          fecha: c.pagadaEl,
          medio: nroRecibo % 2 ? "Transferencia" : "Efectivo",
        });
        nroRecibo++;
      }
    });
    const cancelado = s.estado === "cancelado";
    prestamos.push({
      id,
      numero: i + 1,
      clienteId: s.clienteId,
      capital: s.capital,
      fechaOtorgamiento: otorg,
      cuotas,
      estado: s.estado ?? "activo",
      canceladoEl: cancelado ? cuotas[cuotas.length - 1]?.pagadaEl : undefined,
    });
    documentos.push({ id: `d-c${i}`, fecha: otorg, tipo: "Contrato de mutuo", clienteId: s.clienteId, detalle: `Préstamo N° ${String(i + 1).padStart(6, "0")} · $ ${new Intl.NumberFormat("es-AR").format(s.capital)}` });
    documentos.push({ id: `d-p${i}`, fecha: otorg, tipo: "Pagaré sin protesto", clienteId: s.clienteId, detalle: `Préstamo N° ${String(i + 1).padStart(6, "0")}` });
  });

  recibos.forEach((r, i) => documentos.push({ id: `d-r${i}`, fecha: r.fecha, tipo: "Recibo de pago", clienteId: r.clienteId, detalle: `${r.numero} · cuota ${r.cuota}` }));
  documentos.sort((a, b) => (a.fecha < b.fecha ? 1 : -1));

  return { hoy, solicitudes: solicitudesIniciales(hoy), clientes: CLIENTES, prestamos, recibos, documentos, diasAviso: 3 };
}

export { sumarMeses };
