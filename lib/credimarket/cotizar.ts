/**
 * Cálculo del cotizador de Credimarket (el mismo del artefacto): sistema francés con tasa integrada.
 * La TNA con IVA de cada perfil y plazo se convierte en tasa mensual (TNA / 12) y la cuota se redondea al peso.
 */

export const PLAZOS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

export type PerfilId = "estandar" | "preferencial";

export const PERFILES: { id: PerfilId; nombre: string; descripcion: string }[] = [
  { id: "estandar", nombre: "Estándar", descripcion: "Cliente nuevo aprobado, con ingresos y capacidad de pago verificados." },
  {
    id: "preferencial",
    nombre: "Preferencial",
    descripcion: "Canceló al menos un préstamo sin atrasos ni refinanciaciones por dificultades y mantiene capacidad de pago comprobada.",
  },
];

/** TNA con IVA (%) por perfil y cantidad de cuotas. */
export const ESCALAS: Record<PerfilId, Record<number, number>> = {
  estandar: { 2: 450, 3: 423, 4: 396, 5: 369, 6: 341, 7: 314, 8: 287, 9: 260, 10: 260, 11: 260, 12: 260 },
  preferencial: { 2: 430, 3: 403, 4: 376, 5: 349, 6: 321, 7: 294, 8: 267, 9: 240, 10: 240, 11: 240, 12: 240 },
};

export const IVA = 21;

export interface Plan {
  cuotas: number;
  /** TNA con IVA, en %. */
  tnaConIva: number;
  /** TNA sin IVA, en %. */
  tnaSinIva: number;
  cuotaFija: number;
  total: number;
  /** Costo financiero total efectivo anual, en %, sobre lo que recibe el cliente. */
  cftea: number | null;
}

export interface Cotizado {
  monto: number;
  comision: number;
  neto: number;
  planes: Plan[];
}

const r0 = (n: number) => Math.round(n);

/** Tasa mensual que iguala lo recibido con las cuotas pagadas (bisección). */
function tirMensual(neto: number, cuota: number, n: number): number | null {
  if (neto <= 0 || cuota * n <= neto) return null;
  let lo = 1e-9;
  let hi = 20;
  for (let k = 0; k < 200; k++) {
    const m = (lo + hi) / 2;
    const vp = (cuota * (1 - Math.pow(1 + m, -n))) / m;
    if (vp > neto) lo = m;
    else hi = m;
  }
  return (lo + hi) / 2;
}

export function cotizarPlan(monto: number, neto: number, cuotas: number, tnaConIva: number): Plan {
  const j = tnaConIva / 100 / 12;
  const cuotaFija = r0((monto * j) / (1 - Math.pow(1 + j, -cuotas)));
  const tir = tirMensual(neto, cuotaFija, cuotas);
  return {
    cuotas,
    tnaConIva,
    tnaSinIva: tnaConIva / (1 + IVA / 100),
    cuotaFija,
    total: cuotaFija * cuotas,
    cftea: tir === null ? null : (Math.pow(1 + tir, 12) - 1) * 100,
  };
}

export function cotizar(opts: {
  monto: number;
  perfil: PerfilId;
  comisionPct?: number;
  ivaEnComision?: boolean;
  cuotas?: readonly number[];
}): Cotizado {
  const { monto, perfil, comisionPct = 0, ivaEnComision = false, cuotas = PLAZOS } = opts;
  const base = (monto * comisionPct) / 100;
  const comision = r0(base * (ivaEnComision ? 1 + IVA / 100 : 1));
  const neto = monto - comision;
  return { monto, comision, neto, planes: cuotas.map((n) => cotizarPlan(monto, neto, n, ESCALAS[perfil][n])) };
}

const NF = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const pesos = (n: number) => `$ ${NF.format(n)}`;
export const pesosEnteros = (n: number) => `$${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(n)}`;
export const porcentaje = (n: number) => `${NF.format(n)}%`;
export const plural = (n: number) => `${n} cuotas`;

/** Mensaje al cliente para WhatsApp: planes habilitados (cuota fija) y próximos pasos. Es el del artefacto. */
export function mensajeCliente(c: Cotizado): string {
  const l = ["✅ RESULTADO DE TU SOLICITUD: PREAPROBADO"];
  l.push(`💰 Monto preaprobado: ${pesosEnteros(c.monto)}`);
  l.push(`🏦 Recibís en tu cuenta: ${pesosEnteros(c.neto)}`);
  l.push("📋 Planes disponibles (cuota fija):");
  for (const p of c.planes) l.push(`• ${plural(p.cuotas)} de ${pesosEnteros(p.cuotaFija)}`);
  l.push("📌 Próximos pasos:");
  l.push("1️⃣ Respondé con la cantidad de cuotas que elegís.");
  l.push("2️⃣ Te enviamos los requisitos para completar la validación.");
  l.push("3️⃣ Una vez aprobada la documentación, firmás el contrato y coordinamos la acreditación.");
  return l.join("\n");
}
