"use client";

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/**
 * Campo de fecha con el estilo de la plataforma: todo el campo abre el calendario (no solo el ícono)
 * y el calendario usa los colores de la marca. El valor viaja como "aaaa-mm-dd", igual que un input date.
 */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DIAS = ["L", "M", "M", "J", "V", "S", "D"];

const dos = (n: number) => String(n).padStart(2, "0");
const aISO = (a: number, m: number, d: number) => `${a}-${dos(m + 1)}-${dos(d)}`;

function leer(iso: string): { a: number; m: number; d: number } | null {
  const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!x) return null;
  const a = Number(x[1]);
  const m = Number(x[2]) - 1;
  const d = Number(x[3]);
  const f = new Date(a, m, d);
  return f.getFullYear() === a && f.getMonth() === m && f.getDate() === d ? { a, m, d } : null;
}

function hoyLocal() {
  const f = new Date();
  return { a: f.getFullYear(), m: f.getMonth(), d: f.getDate() };
}

export function formatoFecha(iso: string): string {
  const f = leer(iso);
  return f ? `${dos(f.d)}/${dos(f.m + 1)}/${f.a}` : "";
}

interface Props {
  value: string;
  onChange: (iso: string) => void;
  id?: string;
  placeholder?: string;
  /** Clases del campo (por defecto, el estilo de los formularios de la plataforma). */
  className?: string;
  invalido?: boolean;
  /** Año más antiguo y más nuevo que se pueden elegir. */
  desde?: number;
  hasta?: number;
  /** Mostrar "Borrar" en el calendario. */
  permitirVacio?: boolean;
}

const CAMPO_BASE =
  "flex w-full items-center justify-between gap-3 rounded-md border bg-white px-4 py-3 text-left text-base text-slate-900 focus:border-brand focus:outline-none";

export function SelectorFecha({ value, onChange, id, placeholder = "dd/mm/aaaa", className, invalido, desde, hasta, permitirVacio = true }: Props) {
  const hoy = hoyLocal();
  const actual = leer(value);
  const [abierto, setAbierto] = useState(false);
  const [vista, setVista] = useState({ a: actual?.a ?? hoy.a, m: actual?.m ?? hoy.m });
  const raiz = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const idPanel = useId();

  // El calendario se dibuja fuera de la tarjeta (portal) para que no lo recorte su overflow, y se abre hacia arriba si abajo no entra.
  const colocar = useCallback(() => {
    const r = boton.current?.getBoundingClientRect();
    if (!r) return;
    const alto = panel.current?.offsetHeight ?? 340;
    const ancho = panel.current?.offsetWidth ?? 304;
    const entraAbajo = window.innerHeight - r.bottom >= alto + 16;
    const top = entraAbajo || r.top < alto + 16 ? r.bottom + 8 : r.top - alto - 8;
    const left = Math.max(12, Math.min(r.left, window.innerWidth - ancho - 12));
    setPos({ top, left });
  }, []);

  useLayoutEffect(() => {
    if (abierto) colocar();
  }, [abierto, colocar, vista]);

  const anioMin = desde ?? hoy.a - 100;
  const anioMax = hasta ?? hoy.a + 10;
  const anios: number[] = [];
  for (let a = anioMax; a >= anioMin; a--) anios.push(a);
  if (!anios.includes(vista.a)) anios.push(vista.a);

  useEffect(() => {
    if (!abierto) return;
    const fuera = (e: MouseEvent) => {
      const t = e.target as Node;
      if (raiz.current && !raiz.current.contains(t) && !panel.current?.contains(t)) setAbierto(false);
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
    if (!abierto) {
      const f = leer(value);
      setVista({ a: f?.a ?? hoy.a, m: f?.m ?? hoy.m });
    }
    setAbierto((v) => !v);
  }

  function mover(delta: number) {
    setVista((v) => {
      const total = v.a * 12 + v.m + delta;
      return { a: Math.floor(total / 12), m: ((total % 12) + 12) % 12 };
    });
  }

  function elegir(d: number) {
    onChange(aISO(vista.a, vista.m, d));
    setAbierto(false);
  }

  // Lunes = 0
  const primero = (new Date(vista.a, vista.m, 1).getDay() + 6) % 7;
  const cantidad = new Date(vista.a, vista.m + 1, 0).getDate();
  const celdas: (number | null)[] = [...Array(primero).fill(null), ...Array.from({ length: cantidad }, (_, i) => i + 1)];

  const esActual = (d: number) => actual !== null && actual.a === vista.a && actual.m === vista.m && actual.d === d;
  const esHoy = (d: number) => hoy.a === vista.a && hoy.m === vista.m && hoy.d === d;

  const campo = className ?? `${CAMPO_BASE} mt-2 ${invalido ? "border-red-500" : "border-brand-border"}`;

  return (
    <div ref={raiz} className="relative">
      <button ref={boton} type="button" id={id} onClick={alternar} aria-haspopup="dialog" aria-expanded={abierto} aria-controls={idPanel} className={campo}>
        <span className={value ? "" : "text-slate-400"}>{value ? formatoFecha(value) : placeholder}</span>
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-brand" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M16 3v4M8 3v4M3 10h18" />
        </svg>
      </button>

      {abierto &&
        createPortal(
        <div ref={panel} id={idPanel} role="dialog" aria-label="Elegir fecha" style={{ position: "fixed", top: pos.top, left: pos.left }} className="z-[100] w-[19rem] max-w-[calc(100vw-1.5rem)] rounded-2xl border border-brand-border bg-white p-3 shadow-xl">
          <div className="mb-2 flex items-center gap-1.5">
            <button type="button" onClick={() => mover(-1)} aria-label="Mes anterior" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-brand hover:bg-brand-soft">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <select value={vista.m} onChange={(e) => setVista((v) => ({ ...v, m: Number(e.target.value) }))} aria-label="Mes" className="min-w-0 flex-1 rounded-lg border border-brand-border bg-white px-2 py-1.5 text-sm font-semibold capitalize text-brand">
              {MESES.map((n, i) => (
                <option key={n} value={i}>{n}</option>
              ))}
            </select>
            <select value={vista.a} onChange={(e) => setVista((v) => ({ ...v, a: Number(e.target.value) }))} aria-label="Año" className="w-[4.6rem] shrink-0 rounded-lg border border-brand-border bg-white px-2 py-1.5 text-sm font-semibold text-brand">
              {anios.sort((x, y) => y - x).map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
            <button type="button" onClick={() => mover(1)} aria-label="Mes siguiente" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-brand hover:bg-brand-soft">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {DIAS.map((d, i) => (
              <span key={i} className="py-1 text-xs font-bold text-slate-500">{d}</span>
            ))}
            {celdas.map((d, i) =>
              d === null ? (
                <span key={`v${i}`} />
              ) : (
                <button
                  key={d}
                  type="button"
                  onClick={() => elegir(d)}
                  aria-label={`${d} de ${MESES[vista.m]} de ${vista.a}`}
                  aria-pressed={esActual(d)}
                  className={`grid h-9 place-items-center rounded-lg text-sm transition-colors ${
                    esActual(d) ? "bg-brand font-bold text-white" : esHoy(d) ? "font-bold text-brand ring-1 ring-brand-mid hover:bg-brand-soft" : "text-slate-800 hover:bg-brand-soft"
                  }`}
                >
                  {d}
                </button>
              ),
            )}
          </div>

          <div className="mt-2 flex items-center justify-between border-t border-brand-border pt-2 text-sm font-semibold">
            <button type="button" onClick={() => { onChange(aISO(hoy.a, hoy.m, hoy.d)); setAbierto(false); }} className="rounded-lg px-2 py-1 text-brand hover:bg-brand-soft">
              Hoy
            </button>
            {permitirVacio && value && (
              <button type="button" onClick={() => { onChange(""); setAbierto(false); }} className="rounded-lg px-2 py-1 text-slate-600 hover:bg-slate-100">
                Borrar
              </button>
            )}
          </div>
        </div>,
        document.body,
        )}
    </div>
  );
}
