"use client";

import { useEffect, useRef, useState } from "react";
import { LoginDiseno } from "@/components/auth/LoginDiseno";
import type { EstiloLogin } from "@/lib/configuracion";

const ANCHO = 1280;
const ALTO = 760;

/** Formulario de mentira para la vista previa (no se puede escribir ni enviar). */
function FormularioMuestra() {
  return (
    <div aria-hidden className="space-y-3">
      <div className="h-11 rounded-xl border border-slate-200 bg-white" />
      <div className="h-11 rounded-xl border border-slate-200 bg-white" />
      <div className="flex h-11 items-center justify-center rounded-xl bg-brand text-sm font-bold text-white">Iniciar sesión</div>
    </div>
  );
}

/** Pantalla de ingreso en miniatura: se dibuja a tamaño de escritorio y se achica al ancho disponible. */
export function VistaLogin({ estilo, imagen }: { estilo: EstiloLogin; imagen: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(0.3);

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setEscala(el.clientWidth / ANCHO);
    medir();
    const o = new ResizeObserver(medir);
    o.observe(el);
    return () => o.disconnect();
  }, []);

  return (
    <div ref={caja} className="pointer-events-none relative w-full overflow-hidden rounded-md bg-black" style={{ height: ALTO * escala }} aria-hidden>
      <div className="origin-top-left" style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})` }}>
        <LoginDiseno estilo={estilo} imagen={imagen} formulario={<FormularioMuestra />} alto="fijo" />
      </div>
    </div>
  );
}
