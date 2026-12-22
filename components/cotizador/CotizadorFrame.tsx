"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Muestra el cotizador (public/cotizador-credimarket.html) dentro de la plataforma, con sus colores y componentes.
 * El marco se agranda según su contenido, así la página scrollea una sola vez, igual que el resto de las pantallas.
 */
export function CotizadorFrame() {
  const marco = useRef<HTMLIFrameElement>(null);
  const [alto, setAlto] = useState(900);

  useEffect(() => {
    const el = marco.current;
    if (!el) return;
    let observador: ResizeObserver | null = null;
    const ajustar = () => {
      const doc = el.contentDocument;
      if (!doc?.body) return;
      setAlto(Math.ceil(doc.documentElement.scrollHeight));
    };
    const alCargar = () => {
      observador?.disconnect();
      const doc = el.contentDocument;
      if (!doc?.body) return;
      observador = new ResizeObserver(ajustar);
      observador.observe(doc.body);
      ajustar();
    };
    el.addEventListener("load", alCargar);
    if (el.contentDocument?.readyState === "complete") alCargar();
    return () => {
      el.removeEventListener("load", alCargar);
      observador?.disconnect();
    };
  }, []);

  return (
    <iframe
      ref={marco}
      src="/cotizador-credimarket.html?embed=1&v=10"
      title="Cotizador de préstamos"
      scrolling="no"
      className="block w-full border-0"
      style={{ height: alto }}
    />
  );
}
