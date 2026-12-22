"use client";

import { useEffect } from "react";
import { paletaDesdeColor } from "@/lib/configuracion";
import { useConfiguracion } from "@/lib/configuracion-cliente";

/** Aplica a toda la página la paleta del color elegido en Configuración (las variables --brand… de globals.css). */
export function AplicarPaleta() {
  const { colorMenu } = useConfiguracion();
  useEffect(() => {
    const raiz = document.documentElement;
    for (const [variable, valor] of Object.entries(paletaDesdeColor(colorMenu))) raiz.style.setProperty(variable, valor);
  }, [colorMenu]);
  return null;
}

/** Script del <head>: pone la paleta guardada antes de pintar, para que no parpadee el color original al abrir. */
export const SCRIPT_PALETA = `try{var p=JSON.parse(localStorage.getItem("credimarket-paleta-v1")||"null");if(p){var r=document.documentElement;for(var k in p){r.style.setProperty(k,p[k])}}}catch(e){}`;
