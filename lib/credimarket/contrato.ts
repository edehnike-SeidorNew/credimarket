import { ESCALAS, cotizarPlan, type PerfilId } from "./cotizar";
import { sumarMeses } from "@/lib/cotizador/calcular";

const AR = new Intl.NumberFormat("es-AR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const ar = (n: number) => AR.format(n);

export interface CamposCotizados {
  montoADevolver: string;
  importeCuota: string;
  tna: string;
  tem: string;
  tea: string;
  cftea: string;
  punitorio: string;
  periodicidadPago: "mensual";
  fechaContrato: string;
  fechaPrimeraCuota: string;
  fechaVencimientoPagare: string;
}

/**
 * Completa los datos económicos del contrato con las tasas de Credimarket (las mismas del cotizador):
 * cuota fija, total, TNA sin IVA, TEM, TEA, CFTEA, punitorio sugerido (50% de la TEM) y fechas mensuales.
 * Devuelve un mensaje de error si la cantidad de cuotas no tiene tasa.
 */
export function camposDesdeCotizacion(opts: { monto: number; cuotas: number; perfil: PerfilId; hoy: string }): CamposCotizados | string {
  const { monto, cuotas, perfil, hoy } = opts;
  if (!(monto > 0)) return "Cargá primero el importe a prestar.";
  const tna = ESCALAS[perfil][cuotas];
  if (!Number.isInteger(cuotas) || tna === undefined) return "El cotizador tiene tasas de 2 a 12 cuotas: indicá una cantidad en ese rango.";

  const plan = cotizarPlan(monto, monto, cuotas, tna);
  const tem = plan.tnaSinIva / 12;
  const tea = (Math.pow(1 + tem / 100, 12) - 1) * 100;
  return {
    montoADevolver: ar(plan.total),
    importeCuota: ar(plan.cuotaFija),
    tna: ar(plan.tnaSinIva),
    tem: ar(tem),
    tea: ar(tea),
    cftea: plan.cftea === null ? "" : ar(plan.cftea),
    punitorio: ar(Math.round(tem * 50) / 100),
    periodicidadPago: "mensual",
    fechaContrato: hoy,
    fechaPrimeraCuota: sumarMeses(hoy, 1),
    fechaVencimientoPagare: sumarMeses(hoy, cuotas),
  };
}
