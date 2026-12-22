import { LogoMarca } from "@/components/configuracion/LogoMarca";

/** Barra superior de la página pública: solo el logo (no hay menú ni sesión), alineado con el formulario. */
export function Navbar() {
  return (
    <header className="sticky top-0 z-20 border-b border-brand-border bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-[72px] max-w-[760px] items-center px-4">
        <LogoMarca sobre="blanco" alto={56} />
      </div>
    </header>
  );
}
