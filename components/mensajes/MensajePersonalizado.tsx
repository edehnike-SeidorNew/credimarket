"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { BOTON_SEC, Bloque, INPUT } from "@/components/demo/ui";
import { MUTUANTE_INFO } from "@/lib/data/contratoFijo";
import { PERFILES, cotizar, pesosEnteros, plural } from "@/lib/credimarket/cotizar";
import { PARAMETROS_INICIALES, ParametrosCotizacion, type Parametros } from "./ParametrosCotizacion";
import { VistaMensaje } from "./VistaMensaje";

const CLAVE = "credimarket-mensaje-personalizado-v1";
const EJEMPLO =
  "Hola {nombre}, te escribimos de {empresa}.\n\nTu solicitud fue preaprobada por {monto}. Recibís {recibe} en tu cuenta.\n\nPlanes disponibles:\n{planes}\n\nRespondé con la cantidad de cuotas que elegís y seguimos con el trámite. Cualquier duda, escribinos al {whatsapp}.";

const VARIABLES = [
  { v: "{nombre}", d: "Nombre del cliente" },
  { v: "{monto}", d: "Monto aprobado" },
  { v: "{recibe}", d: "Lo que recibe en su cuenta" },
  { v: "{perfil}", d: "Perfil del cliente" },
  { v: "{planes}", d: "Lista de cuotas elegidas" },
  { v: "{empresa}", d: "Nombre comercial" },
  { v: "{whatsapp}", d: "WhatsApp oficial" },
];

const oyentes = new Set<() => void>();
const suscribir = (f: () => void) => {
  oyentes.add(f);
  return () => oyentes.delete(f);
};
const leer = () => {
  try {
    return localStorage.getItem(CLAVE) ?? EJEMPLO;
  } catch {
    return EJEMPLO;
  }
};
function guardar(texto: string) {
  try {
    localStorage.setItem(CLAVE, texto);
  } catch {
    /* sin almacenamiento: queda solo mientras la pantalla está abierta */
  }
  oyentes.forEach((f) => f());
}

/** Mensaje propio: texto libre con variables del cliente y de la cotización. Se guarda en este navegador. */
export function MensajePersonalizado() {
  const plantilla = useSyncExternalStore(suscribir, leer, () => EJEMPLO);
  const [p, setP] = useState<Parametros>(PARAMETROS_INICIALES);
  const [nombre, setNombre] = useState("María");
  const area = useRef<HTMLTextAreaElement>(null);

  const c = cotizar({ monto: p.monto, perfil: p.perfil, comisionPct: p.comisionPct, ivaEnComision: p.ivaEnComision, cuotas: p.cuotas });
  const valores: Record<string, string> = {
    nombre: nombre.trim() || "cliente",
    monto: pesosEnteros(c.monto),
    recibe: pesosEnteros(c.neto),
    perfil: PERFILES.find((x) => x.id === p.perfil)?.nombre ?? "",
    planes: c.planes.map((x) => `• ${plural(x.cuotas)} de ${pesosEnteros(x.cuotaFija)}`).join("\n"),
    empresa: MUTUANTE_INFO.nombreComercial,
    whatsapp: MUTUANTE_INFO.telefono,
  };
  const texto = plantilla.replace(/\{(\w+)\}/g, (m, k: string) => valores[k] ?? m);

  function insertar(v: string) {
    const el = area.current;
    if (!el) return guardar(plantilla + v);
    const { selectionStart: a, selectionEnd: b } = el;
    guardar(plantilla.slice(0, a) + v + plantilla.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + v.length, a + v.length);
    });
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-6 2xl:grid-cols-2">
        <Bloque
          titulo="Tu mensaje"
          derecha={
            <button type="button" className="text-xs font-semibold text-white underline" onClick={() => guardar(EJEMPLO)}>
              Restaurar ejemplo
            </button>
          }
        >
          <textarea
            ref={area}
            className={`${INPUT} min-h-56 resize-y font-[inherit] leading-relaxed`}
            value={plantilla}
            onChange={(e) => guardar(e.target.value)}
            aria-label="Texto del mensaje"
          />
          <p className="mb-2 mt-3 text-sm font-semibold text-slate-800">Variables (tocá una para insertarla donde está el cursor)</p>
          <div className="flex flex-wrap gap-2">
            {VARIABLES.map((x) => (
              <button key={x.v} type="button" title={x.d} onClick={() => insertar(x.v)} className={`${BOTON_SEC} !px-3 !py-1.5 font-mono text-xs`}>
                {x.v}
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-slate-500">El texto se guarda solo en este navegador y queda para la próxima vez.</p>
        </Bloque>

        <Bloque titulo="Vista previa">
          <VistaMensaje texto={texto} />
        </Bloque>
      </div>

      <Bloque titulo="Datos que completan las variables">
        <label className="mb-4 block max-w-sm">
          <span className="mb-1 block text-sm font-semibold text-slate-800">Nombre del cliente</span>
          <input className={INPUT} value={nombre} onChange={(e) => setNombre(e.target.value)} />
        </label>
        <ParametrosCotizacion valor={p} onChange={setP} />
      </Bloque>
    </div>
  );
}
