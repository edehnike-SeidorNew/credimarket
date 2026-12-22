"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Selector de color con el estilo de la plataforma (reemplaza al del navegador).
 * Un cuadro para elegir intensidad y brillo, una barra de matiz y el valor en #rrggbb.
 */

type Hsv = { h: number; s: number; v: number };

const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

function hexAHsv(hex: string): Hsv {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  const n = m ? parseInt(m[1], 16) : 0x1b5fad;
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

function hsvAHex({ h, s, v }: Hsv): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  const hex = (u: number) => Math.round((u + m) * 255).toString(16).padStart(2, "0");
  return `#${hex(r)}${hex(g)}${hex(b)}`;
}

interface Props {
  value: string;
  onChange: (hex: string) => void;
}

export function SelectorColor({ value, onChange }: Props) {
  const [abierto, setAbierto] = useState(false);
  const [hsv, setHsv] = useState<Hsv>(() => hexAHsv(value));
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const cuadro = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLDivElement>(null);

  const colocar = useCallback(() => {
    const r = boton.current?.getBoundingClientRect();
    if (!r) return;
    const alto = panel.current?.offsetHeight ?? 300;
    const ancho = panel.current?.offsetWidth ?? 260;
    const entraAbajo = window.innerHeight - r.bottom >= alto + 16;
    setPos({
      top: entraAbajo || r.top < alto + 16 ? r.bottom + 8 : r.top - alto - 8,
      left: Math.max(12, Math.min(r.left, window.innerWidth - ancho - 12)),
    });
  }, []);

  useLayoutEffect(() => {
    if (abierto) colocar();
  }, [abierto, colocar]);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!panel.current?.contains(t) && !boton.current?.contains(t)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", tecla);
    window.addEventListener("scroll", colocar, true);
    window.addEventListener("resize", colocar);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", tecla);
      window.removeEventListener("scroll", colocar, true);
      window.removeEventListener("resize", colocar);
    };
  }, [abierto, colocar]);

  function alternar() {
    if (!abierto) setHsv(hexAHsv(value));
    setAbierto((a) => !a);
  }

  function cambiar(nuevo: Hsv) {
    setHsv(nuevo);
    onChange(hsvAHex(nuevo));
  }

  // Arrastre con el mouse o el dedo sobre el cuadro y la barra.
  function arrastrar(e: React.PointerEvent<HTMLDivElement>, tipo: "cuadro" | "barra") {
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const mover = (ev: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      const x = limitar((ev.clientX - r.left) / r.width, 0, 1);
      const y = limitar((ev.clientY - r.top) / r.height, 0, 1);
      cambiar(tipo === "cuadro" ? { h: hsv.h, s: x, v: 1 - y } : { h: x * 360, s: hsv.s, v: hsv.v });
    };
    mover(e);
    const onMove = (ev: PointerEvent) => mover(ev);
    const onUp = () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
  }

  function teclas(e: React.KeyboardEvent, tipo: "cuadro" | "barra") {
    const paso = e.shiftKey ? 0.1 : 0.02;
    const n = { ...hsv };
    if (tipo === "barra") {
      if (e.key === "ArrowLeft") n.h = (n.h - paso * 360 + 360) % 360;
      else if (e.key === "ArrowRight") n.h = (n.h + paso * 360) % 360;
      else return;
    } else {
      if (e.key === "ArrowLeft") n.s = limitar(n.s - paso, 0, 1);
      else if (e.key === "ArrowRight") n.s = limitar(n.s + paso, 0, 1);
      else if (e.key === "ArrowUp") n.v = limitar(n.v + paso, 0, 1);
      else if (e.key === "ArrowDown") n.v = limitar(n.v - paso, 0, 1);
      else return;
    }
    e.preventDefault();
    cambiar(n);
  }

  const actual = hsvAHex(hsv);

  return (
    <>
      <button
        ref={boton}
        type="button"
        onClick={alternar}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        aria-label="Elegir color"
        className="flex h-10 w-14 items-center justify-center rounded-md border border-brand-border bg-white p-1 hover:bg-brand-soft focus:border-brand focus:outline-none"
      >
        <span className="h-full w-full rounded-[3px] border border-black/10" style={{ backgroundColor: value }} />
      </button>

      {abierto &&
        createPortal(
          <div
            ref={panel}
            role="dialog"
            aria-label="Elegir color"
            style={{ position: "fixed", top: pos.top, left: pos.left }}
            className="z-[100] w-64 max-w-[calc(100vw-1.5rem)] rounded-2xl border border-brand-border bg-white p-3 shadow-xl"
          >
            <div
              ref={cuadro}
              role="slider"
              tabIndex={0}
              aria-label="Intensidad y brillo"
              aria-valuenow={Math.round(hsv.s * 100)}
              aria-valuetext={actual}
              onPointerDown={(e) => arrastrar(e, "cuadro")}
              onKeyDown={(e) => teclas(e, "cuadro")}
              className="relative h-40 w-full cursor-crosshair touch-none rounded-lg"
              style={{ backgroundColor: `hsl(${hsv.h}, 100%, 50%)`, backgroundImage: "linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent)" }}
            >
              <span
                className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
                style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, backgroundColor: actual }}
              />
            </div>

            <div
              ref={barra}
              role="slider"
              tabIndex={0}
              aria-label="Matiz"
              aria-valuemin={0}
              aria-valuemax={360}
              aria-valuenow={Math.round(hsv.h)}
              onPointerDown={(e) => arrastrar(e, "barra")}
              onKeyDown={(e) => teclas(e, "barra")}
              className="relative mt-3 h-3.5 w-full cursor-pointer touch-none rounded-full"
              style={{ backgroundImage: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)" }}
            >
              <span
                className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
                style={{ left: `${(hsv.h / 360) * 100}%`, backgroundColor: `hsl(${hsv.h}, 100%, 50%)` }}
              />
            </div>

            <div className="mt-3 flex items-center gap-2 border-t border-brand-border pt-3">
              <span className="h-8 w-8 shrink-0 rounded-md border border-black/10" style={{ backgroundColor: actual }} aria-hidden />
              <span className="text-sm font-semibold uppercase tracking-wide text-slate-700">{actual}</span>
              <button
                type="button"
                onClick={() => setAbierto(false)}
                className="ml-auto rounded-md bg-brand px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-hover"
              >
                Listo
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
