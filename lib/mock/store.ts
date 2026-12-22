import type { LegajoRecord } from "@/lib/types/legajo";
import type { ContratoRecord } from "@/lib/types/contrato";

// globalThis para sobrevivir al hot-reload de Next.js en desarrollo.
const g = globalThis as unknown as {
  __financieraMockLegajos?: LegajoRecord[];
  __financieraMockContratos?: ContratoRecord[];
};
g.__financieraMockLegajos ??= [];
g.__financieraMockContratos ??= [];

export const mockLegajoStore = {
  all(): LegajoRecord[] {
    return g.__financieraMockLegajos!;
  },
  add(record: LegajoRecord): void {
    g.__financieraMockLegajos!.push(record);
  },
};

export const mockContratoStore = {
  all(): ContratoRecord[] {
    return g.__financieraMockContratos!;
  },
  add(record: ContratoRecord): void {
    g.__financieraMockContratos!.push(record);
  },
};
