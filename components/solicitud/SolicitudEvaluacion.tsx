"use client";

import { useRef, useState } from "react";
import { SelectorFecha } from "@/components/ui/SelectorFecha";
import { cotizar, pesosEnteros } from "@/lib/credimarket/cotizar";
import { acciones } from "@/lib/demo/store";
import {
  EMPRESA,
  INTRODUCCION,
  PREGUNTA_INICIAL,
  RESPUESTA_CONTINUAR,
  SECCIONES,
  WHATSAPP_OFICIAL,
  errorDeCampo,
  textoConsentimiento,
  type Campo,
  type Respuestas,
} from "@/lib/solicitud/evaluacion";

const ENTRADA =
  "mt-2 w-full rounded-md border border-brand-border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-brand focus:outline-none";

function Tarjeta({ titulo, descripcion, children }: { titulo?: string; descripcion?: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-brand-border bg-white">
      {titulo && (
        <div className="bg-brand px-5 py-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-white">{titulo}</h2>
        </div>
      )}
      <div className="space-y-6 p-5 sm:p-6">
        {descripcion && <p className="text-sm leading-relaxed text-slate-600">{descripcion}</p>}
        {children}
      </div>
    </section>
  );
}

function Pregunta({
  campo,
  valor,
  error,
  onChange,
  extra,
}: {
  campo: Campo;
  valor: string;
  error?: string;
  onChange: (v: string) => void;
  extra?: React.ReactNode;
}) {
  const id = `q-${campo.id}`;
  const opciones = campo.opciones ?? [];
  return (
    <div data-pregunta={campo.id}>
      <label htmlFor={campo.tipo === "opciones" || campo.tipo === "si-no" ? undefined : id} className="block text-base font-semibold text-slate-900">
        {campo.etiqueta}
        {campo.requerido && <span className="ml-1 text-red-600" aria-label="obligatoria">*</span>}
      </label>

      {(campo.tipo === "opciones" || campo.tipo === "si-no") && (
        <div role="radiogroup" aria-label={campo.etiqueta} className={`mt-3 gap-2 ${campo.tipo === "si-no" ? "flex flex-wrap" : "grid sm:grid-cols-2"}`}>
          {opciones.map((o) => {
            const activa = valor === o;
            return (
              <label
                key={o}
                className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-4 py-2.5 text-base ring-1 transition-colors ${
                  activa ? "bg-brand-soft font-semibold text-brand ring-2 ring-brand-mid" : "bg-white text-slate-800 ring-brand-border hover:bg-brand-soft/60"
                } ${campo.tipo === "si-no" ? "min-w-28" : ""}`}
              >
                <input type="radio" name={id} value={o} checked={activa} onChange={() => onChange(o)} className="h-4 w-4 accent-brand" />
                {o}
              </label>
            );
          })}
        </div>
      )}

      {campo.tipo === "texto" && (
        <input id={id} className={ENTRADA} value={valor} placeholder={campo.placeholder} inputMode={campo.inputMode} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
      )}
      {campo.tipo === "fecha" && <SelectorFecha id={id} value={valor} invalido={!!error} onChange={onChange} />}
      {campo.tipo === "parrafo" && (
        <textarea id={id} rows={3} className={`${ENTRADA} resize-y`} value={valor} placeholder={campo.placeholder} aria-invalid={!!error} onChange={(e) => onChange(e.target.value)} />
      )}

      {extra}
      {error && (
        <p role="alert" className="mt-2 text-sm font-medium text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

/** Solicitud de evaluación crediticia: el formulario público que ve el cliente. En la demo la solicitud queda en la bandeja de Solicitudes del equipo (solo en este navegador). */
export function SolicitudEvaluacion() {
  const [r, setR] = useState<Respuestas>({});
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [enviada, setEnviada] = useState(false);
  const arriba = useRef<HTMLDivElement>(null);

  const set = (id: string, v: string) => {
    setR((a) => ({ ...a, [id]: v }));
    if (errores[id]) setErrores((e) => ({ ...e, [id]: "" }));
  };
  const sigue = r[PREGUNTA_INICIAL.id] === RESPUESTA_CONTINUAR;
  const decidioNo = !!r[PREGUNTA_INICIAL.id] && !sigue;

  // Cuota orientativa con las tasas del perfil Estándar, para que el cliente se ubique (no es una oferta).
  const monto = Number((r.monto ?? "").replace(/\D/g, ""));
  const cuotas = Number((r.cuotas ?? "").replace(/\D/g, ""));
  const orientativa = monto >= 1000 && cuotas >= 2 && cuotas <= 12 ? cotizar({ monto, perfil: "estandar", cuotas: [cuotas] }).planes[0] : null;

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const nuevos: Record<string, string> = {};
    for (const s of SECCIONES) for (const c of s.campos) {
      const m = errorDeCampo(c, r[c.id] ?? "");
      if (m) nuevos[c.id] = m;
    }
    setErrores(nuevos);
    const primero = Object.keys(nuevos)[0];
    if (primero) {
      document.querySelector(`[data-pregunta="${primero}"]`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    acciones.recibirSolicitud(r); // en la demo queda en la bandeja de Solicitudes del equipo
    setEnviada(true);
    arriba.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (enviada) {
    const texto = `Hola, completé la solicitud de evaluación crediticia en ${EMPRESA.nombreComercial}. Mi nombre es ${r.nombre} y mi DNI es ${r.dni}.`;
    return (
      <div ref={arriba} className="overflow-hidden rounded-2xl border border-brand-border bg-white text-center">
        <div className="bg-brand px-6 py-8 text-white">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-accent text-3xl font-bold text-brand-deep">✓</div>
          <h1 className="mt-4 text-2xl font-bold">¡Recibimos tu solicitud!</h1>
        </div>
        <div className="space-y-4 p-6 sm:p-8">
          <p className="text-base text-slate-700">
            Gracias, <strong>{r.nombre}</strong>. Vamos a evaluar tu solicitud de <strong>{pesosEnteros(monto)}</strong> en <strong>{cuotas} cuotas</strong> y nos
            comunicamos con vos por WhatsApp.
          </p>
          <p className="text-sm text-slate-600">
            Completar el formulario no garantiza la aprobación ni implica la aceptación de un crédito. {EMPRESA.nombreComercial} te va a indicar qué documentos enviar al
            WhatsApp oficial <strong>{WHATSAPP_OFICIAL}</strong>. No compartas claves, contraseñas, PIN, token ni códigos de verificación.
          </p>
          <a
            href={`https://wa.me/549${WHATSAPP_OFICIAL}?text=${encodeURIComponent(texto)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center justify-center rounded-xl bg-[#25D366] px-6 py-3 text-base font-bold text-white hover:brightness-95"
          >
            Escribir al WhatsApp oficial
          </a>
          <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">Demo: la solicitud quedó en la bandeja de Solicitudes de este navegador; no se envió a ningún servidor.</p>
          <button
            type="button"
            className="block w-full text-sm font-semibold text-brand underline"
            onClick={() => {
              setR({});
              setErrores({});
              setEnviada(false);
            }}
          >
            Completar otra solicitud
          </button>
        </div>
      </div>
    );
  }

  return (
    <form ref={arriba as never} onSubmit={enviar} noValidate className="space-y-6">
      <section className="overflow-hidden rounded-lg border border-brand-border bg-white">
        <div className="bg-gradient-to-br from-brand-mid to-brand px-6 py-7 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-white/80">{EMPRESA.nombreComercial}</p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">Solicitud de evaluación crediticia</h1>
          <p className="mt-2 text-sm text-white/90">
            {EMPRESA.razonSocial} · CUIT {EMPRESA.cuit}
          </p>
          <p className="text-sm text-white/90">WhatsApp oficial: {WHATSAPP_OFICIAL}</p>
        </div>
        <div className="space-y-6 p-5 sm:p-6">
          <p className="text-sm leading-relaxed text-slate-700">{INTRODUCCION}</p>
          <Pregunta campo={PREGUNTA_INICIAL} valor={r[PREGUNTA_INICIAL.id] ?? ""} onChange={(v) => set(PREGUNTA_INICIAL.id, v)} />
          {decidioNo && (
            <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm text-slate-700">
              Gracias por tu interés. Si más adelante querés solicitar una evaluación, volvé a esta página o escribinos al WhatsApp oficial {WHATSAPP_OFICIAL}.
            </p>
          )}
        </div>
      </section>

      {sigue &&
        SECCIONES.map((s) => (
          <Tarjeta key={s.id} titulo={s.titulo} descripcion={s.descripcion}>
            {s.campos.map((c) => (
              <Pregunta
                key={c.id}
                campo={c}
                valor={r[c.id] ?? ""}
                error={errores[c.id]}
                onChange={(v) => set(c.id, v)}
                extra={
                  c.id === "cuotas" && orientativa ? (
                    <p className="mt-3 rounded-xl bg-brand-soft px-4 py-3 text-sm text-slate-700">
                      Referencia orientativa: una cuota fija de aproximadamente <strong className="text-brand">{pesosEnteros(orientativa.cuotaFija)}</strong> por mes. La empresa puede
                      aprobar condiciones diferentes.
                    </p>
                  ) : c.id === "confirmacion" ? (
                    <button type="button" onClick={() => set("confirmacion", textoConsentimiento(r))} className="mt-3 text-sm font-semibold text-brand underline">
                      Completar con mis datos
                    </button>
                  ) : null
                }
              />
            ))}
          </Tarjeta>
        ))}

      {sigue && (
        <div className="space-y-3">
          {Object.values(errores).some(Boolean) && (
            <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
              Faltan completar algunas preguntas obligatorias. Revisalas arriba.
            </p>
          )}
          <button type="submit" className="min-h-12 w-full rounded-xl bg-brand px-6 py-3 text-base font-bold text-white transition-colors hover:bg-brand-hover sm:w-auto">
            Enviar solicitud
          </button>
          <p className="text-xs text-slate-500">Nunca compartas claves, contraseñas, PIN, token ni códigos de verificación.</p>
        </div>
      )}
    </form>
  );
}
