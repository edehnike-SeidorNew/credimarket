"use client";

import type { ReactNode } from "react";
import { LogoMarca } from "@/components/configuracion/LogoMarca";
import { imagenLoginActual, type EstiloLogin } from "@/lib/configuracion";
import { useConfiguracion } from "@/lib/configuracion-cliente";

/**
 * Maqueta de la pantalla de ingreso en cada estilo. La usan el ingreso real y la vista previa de Configuración
 * (con un formulario de mentira adentro), así lo que se ve al elegir es lo que queda.
 */
export function LoginDiseno({ estilo, imagen, formulario, alto = "pantalla" }: { estilo: EstiloLogin; imagen: string; formulario: ReactNode; alto?: "pantalla" | "fijo" }) {
  const altoPagina = alto === "fijo" ? "h-full" : "min-h-screen";
  const altoTarjeta = alto === "fijo" ? "md:h-[600px]" : "";

  const titulo = (
    <>
      <h1 className="text-3xl font-bold text-brand">Iniciar sesión</h1>
      <p className="mt-1 text-sm text-slate-600">Ingresá con tu cuenta</p>
    </>
  );

  if (estilo === "centrado" || estilo === "simple") {
    const conFoto = estilo === "centrado";
    return (
      <div
        className={`relative flex ${altoPagina} items-center justify-center overflow-hidden bg-cover bg-center px-4 py-8 ${conFoto ? "bg-brand-deep" : "bg-gradient-to-br from-brand to-brand-mid"}`}
        style={conFoto ? { backgroundImage: `url(${imagen})` } : undefined}
      >
        {conFoto && <div aria-hidden className="pointer-events-none absolute inset-0 bg-brand-deep/60" />}
        {!conFoto && (
          <>
            <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-accent/15" />
            <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-brand-accent/15" />
          </>
        )}
        <main className="relative w-full max-w-[460px] rounded-3xl bg-white p-8 shadow-2xl md:p-10">
          <div className="mb-6 flex justify-center">
            <LogoMarca sobre="blanco" alto={96} />
          </div>
          {titulo}
          <div className="mt-6">{formulario}</div>
        </main>
      </div>
    );
  }

  const derecha = estilo === "dividido-derecha";
  return (
    <div className={`relative flex ${altoPagina} items-center justify-center overflow-hidden bg-gradient-to-br from-brand to-brand-mid px-4 py-8`}>
      <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-accent/15" />
      <div aria-hidden className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-brand-accent/15" />
      <div className="relative w-full max-w-5xl rounded-[2rem] border border-white/25 bg-white/10 p-3 shadow-2xl backdrop-blur-sm">
        <div className={`grid overflow-hidden rounded-3xl bg-white md:grid-cols-2 ${altoTarjeta}`}>
          <aside
            className={`relative flex min-h-[260px] flex-col justify-between bg-brand-deep bg-cover bg-center p-8 text-white md:p-10 ${derecha ? "md:order-last" : ""}`}
            style={{ backgroundImage: `url(${imagen})` }}
          >
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-brand-deep/95 via-brand-deep/55 to-brand/45" />
            <div className="relative">
              <LogoMarca alto={88} />
            </div>
            <div className="relative mt-8">
              <div aria-hidden className="mb-4 h-1 w-14 rounded-full bg-brand-accent" />
              <h2 className="text-3xl font-bold leading-tight md:text-4xl">Gestioná tus legajos y contratos de forma simple</h2>
              <p className="mt-3 max-w-sm text-base text-white/90">Armá la documentación de tus clientes, generá contratos y pagarés y descargalos en Word, PDF o Excel.</p>
            </div>
          </aside>
          <section className="flex flex-col justify-center p-8 md:p-12">
            {titulo}
            <div className="mt-6">{formulario}</div>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Pantalla de ingreso real: toma el estilo, la imagen y el logo guardados en Configuración. */
export function LoginPantalla({ formulario }: { formulario: ReactNode }) {
  const config = useConfiguracion();
  return <LoginDiseno estilo={config.estiloLogin} imagen={imagenLoginActual(config)} formulario={formulario} />;
}
