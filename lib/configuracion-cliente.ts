"use client";

import { useMemo, useSyncExternalStore } from "react";
import { CONFIGURACION_INICIAL, normalizarConfiguracion, paletaDesdeColor, type Configuracion } from "./configuracion";

/** Clave donde se guarda la configuración (demo: en el navegador) y la paleta ya calculada, que usa el script del <head>. */
export const CLAVE_CONFIG = "credimarket-config-v1";
export const CLAVE_PALETA = "credimarket-paleta-v1";
const EVENTO = "credimarket-config-cambio";

function leerCrudo(): string {
  try {
    return localStorage.getItem(CLAVE_CONFIG) ?? "";
  } catch {
    return "";
  }
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

function parsear(crudo: string): Configuracion {
  if (!crudo) return CONFIGURACION_INICIAL;
  try {
    return normalizarConfiguracion(JSON.parse(crudo));
  } catch {
    return CONFIGURACION_INICIAL;
  }
}

/** Configuración vigente. En el servidor y antes de hidratar devuelve los valores iniciales. */
export function useConfiguracion(): Configuracion {
  const crudo = useSyncExternalStore(suscribir, leerCrudo, () => "");
  return useMemo(() => parsear(crudo), [crudo]);
}

/** Guarda un cambio parcial. Devuelve un mensaje de error si no se pudo (por ejemplo, sin espacio en el navegador). */
export function guardarConfiguracion(cambio: Partial<Configuracion>): string | null {
  const nueva = normalizarConfiguracion({ ...parsear(leerCrudo()), ...cambio });
  try {
    localStorage.setItem(CLAVE_CONFIG, JSON.stringify(nueva));
    localStorage.setItem(CLAVE_PALETA, JSON.stringify(paletaDesdeColor(nueva.colorMenu)));
  } catch {
    return "No hay espacio en el navegador para guardar esto. Probá con una imagen más chica o eliminá alguna.";
  }
  window.dispatchEvent(new Event(EVENTO));
  return null;
}

export function restaurarConfiguracion() {
  try {
    localStorage.removeItem(CLAVE_CONFIG);
    localStorage.removeItem(CLAVE_PALETA);
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(EVENTO));
}
