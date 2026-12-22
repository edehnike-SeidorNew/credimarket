"use client";

import { useConfiguracion } from "@/lib/configuracion-cliente";

/**
 * Logo de la marca sobre fondo de color (menú y login). El original ya trae su tarjeta blanca;
 * un logo propio se muestra dentro de un círculo blanco, y el nombre de Credimarket se mantiene siempre.
 * `alto` es la altura en píxeles de la tarjeta.
 */
export function LogoMarca({ alto, className = "", sobre = "color", sinNombre = false }: { alto: number; className?: string; sobre?: "color" | "blanco"; /** Muestra solo el emblema; el nombre va aparte, como texto. */ sinNombre?: boolean }) {
  const { logo } = useConfiguracion();
  if (logo && sobre === "blanco") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logo subido por el usuario (data URL)
      <img src={logo} alt="Credimarket Financiero" className={`w-auto max-w-[220px] object-contain ${className}`} style={{ height: alto }} />
    );
  }
  if (sobre === "blanco") {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- logo de la marca
      <img src="/logo.png" alt="Credimarket Financiero" width={1320} height={1047} className={className} style={{ height: alto, width: "auto" }} />
    );
  }
  // Sobre el color del menú: emblema en círculo + el nombre escrito al lado (o debajo, si el logo es grande).
  const vertical = alto >= 80;
  const circulo = vertical && !sinNombre ? Math.round(alto * 0.68) : alto;
  return (
    <span className={`inline-flex items-center text-white ${vertical ? "flex-col gap-1.5" : "gap-2.5"} ${className}`}>
      {logo ? (
        // Logo propio: va en un círculo blanco y el nombre de Credimarket se mantiene debajo / al lado.
        <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-white shadow-sm" style={{ height: circulo, width: circulo, padding: Math.round(circulo * 0.14) }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- logo subido por el usuario (data URL) */}
          <img src={logo} alt="" className="h-full w-full object-contain" />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- logo de la marca
        <img src="/logo-circulo.png" alt="" width={512} height={512} style={{ height: circulo, width: circulo }} className="shrink-0 drop-shadow-sm" />
      )}
      {!sinNombre && (
        // Nombre tomado del logo original (mismas letras y colores, aclarados para leerse sobre el fondo de color).
        // eslint-disable-next-line @next/next/no-img-element -- logo de la marca
        <img src="/logo-nombre.png" alt="" width={1320} height={322} style={vertical ? { width: Math.round(alto * 1.65), height: "auto" } : { height: Math.round(alto * 0.62), width: "auto" }} />
      )}
      <span className="sr-only">Credimarket Financiero</span>
    </span>
  );
}
