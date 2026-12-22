"use client";

import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConfigAsistente } from "@/lib/asistente-config";
import { useConfiguracion } from "@/lib/configuracion-cliente";

/**
 * Asistente de IA: pestaña fija en el borde derecho que despliega un chat.
 * Se conecta a Claude, OpenAI, Gemini o cualquier API compatible con OpenAI desde Configuración.
 * Sin proveedor configurado responde en modo demo (respuestas de ejemplo, sin salir de la app).
 * La conexión (proveedor, clave, modelo) vive en lib/asistente-config.ts; la clave queda solo en este navegador.
 */

interface Mensaje {
  id: number;
  role: "user" | "assistant";
  content: string;
  error?: boolean;
}

const SUGERENCIAS = [
  "¿Cómo armo una cotización para un cliente?",
  "Redactá un recordatorio de cuota por WhatsApp",
  "Explicame qué es el CFTEA en simple",
  "Armá un checklist de documentos para un legajo",
];

/** Respuestas de ejemplo del modo demo (sin IA real). */
function respuestaDemo(texto: string): string {
  const t = texto.toLowerCase();
  const aviso = "\n\n(Modo demo: para respuestas reales, conectá tu IA desde Configuración.)";
  if (/cotiza|cuota|tasa|interes|interés|prestamo|préstamo/.test(t) && /(c[oó]mo|armo|hago|calcul)/.test(t)) {
    return "Para cotizar:\n1. Entrá a «Cotizador de interés».\n2. Cargá el monto y el rango de cuotas (de 2 a 12).\n3. Elegí el perfil del cliente: Estándar o Preferencial.\n4. Tocá una fila para ver el detalle y el cuadro de amortización.\n5. Copiá la propuesta para enviarla por WhatsApp o pasá a «Contrato mutuo y pagaré».\n\nEl perfil lo define el equipo según la evaluación del cliente." + aviso;
  }
  if (/cftea|cft|costo financiero/.test(t)) {
    return "El CFTEA (Costo Financiero Total Efectivo Anual) es lo que realmente le cuesta el préstamo al cliente en un año: incluye el interés, el IVA sobre el interés, la comisión y los gastos o seguros. Por eso siempre es mayor que la tasa nominal. Sirve para comparar préstamos entre sí." + aviso;
  }
  if (/whatsapp|mensaje|recordatorio|cobranza|vencimiento|redact/.test(t)) {
    return "Hola [nombre], te escribimos de Credimarket Financiero. Te recordamos que tu cuota [N]/[total] de [monto] vence el [fecha]. Podés abonar por transferencia al alias [alias] y enviarnos el comprobante por este medio. ¡Gracias!" + aviso;
  }
  if (/legajo|document|dni|checklist|requisito/.test(t)) {
    return "Checklist de legajo:\n• DNI vigente (frente y dorso)\n• Comprobante de domicilio\n• Comprobantes de ingresos según su actividad\n• CBU/alias de una cuenta a su nombre\n• Datos de una referencia personal\n• Datos de un garante, si se requiere" + aviso;
  }
  if (/hola|buen[oa]s|qu[ié]n sos|qu[eé] hac[eé]s|ayuda/.test(t)) {
    return "¡Hola! Soy el asistente de Credimarket Financiero. Puedo ayudarte con cotizaciones, redacción de mensajes, dudas sobre legajos y contratos, cálculos o cualquier otra consulta." + aviso;
  }
  return "Entendido. Con una IA conectada, acá te respondería sobre «" + texto.slice(0, 80) + (texto.length > 80 ? "…" : "") + "» con todo el detalle que necesites, sea del trabajo diario o de cualquier otro tema." + aviso;
}

function nombreSeccion(pathname: string): string {
  const mapa: Record<string, string> = {
    "/legajos": "Legajos", "/contratos": "Contratos", "/central-deudores": "Central de deudores", "/scoring": "Scoring de clientes",
    "/mensajes": "Mensajes", "/tasas": "Tasas", "/clientes": "Cartera de clientes", "/prestamos": "Préstamos y cuotas",
    "/cobranzas": "Cobranzas y vencimientos", "/cancelados": "Historial de cancelados", "/historial-cliente": "Historial del cliente",
    "/cotizador": "Cotizador de interés", "/historial-documentos": "Historial de documentos", "/reportes": "Tablero y reportes",
  };
  return mapa[pathname] ?? "";
}

function IconoChispa({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" />
      <path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
    </svg>
  );
}

export function AsistenteChat() {
  const pathname = usePathname();
  // Con el menú de la plataforma a la derecha, el asistente se despliega desde la izquierda para no taparlo.
  const { posicionMenu } = useConfiguracion();
  const izquierda = posicionMenu === "derecha";
  const { config, preset, conectado } = useConfigAsistente();

  const [abierto, setAbierto] = useState(false);
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [texto, setTexto] = useState("");
  const [pensando, setPensando] = useState(false);
  const idRef = useRef(0);
  const finRef = useRef<HTMLDivElement>(null);
  const entradaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    finRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [mensajes, pensando, abierto]);

  useEffect(() => {
    if (abierto) entradaRef.current?.focus();
  }, [abierto]);

  useEffect(() => {
    if (!abierto) return;
    const alTeclear = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") setAbierto(false);
    };
    window.addEventListener("keydown", alTeclear);
    return () => window.removeEventListener("keydown", alTeclear);
  }, [abierto]);

  async function enviar(contenido: string) {
    const limpio = contenido.trim();
    if (!limpio || pensando) return;
    const nuevo: Mensaje = { id: ++idRef.current, role: "user", content: limpio };
    const historial = [...mensajes.filter((m) => !m.error), nuevo];
    setMensajes((m) => [...m, nuevo]);
    setTexto("");
    setPensando(true);

    const agregar = (content: string, error = false) =>
      setMensajes((m) => [...m, { id: ++idRef.current, role: "assistant", content, error }]);

    try {
      if (!conectado) {
        await new Promise((r) => setTimeout(r, 700));
        agregar(respuestaDemo(limpio));
        return;
      }
      const control = new AbortController();
      abortRef.current = control;
      const r = await fetch("/api/asistente", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: control.signal,
        body: JSON.stringify({
          proveedor: preset.proveedor,
          apiKey: config.apiKey,
          modelo: config.modelo || preset.modelo,
          baseUrl: config.baseUrl || preset.baseUrl,
          pagina: nombreSeccion(pathname),
          mensajes: historial.slice(-30).map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const j = (await r.json().catch(() => ({}))) as { respuesta?: string; error?: string };
      if (!r.ok || !j.respuesta) agregar(j.error || "No se pudo obtener la respuesta del asistente.", true);
      else agregar(j.respuesta);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) agregar("No se pudo conectar. Revisá tu conexión e intentá de nuevo.", true);
    } finally {
      abortRef.current = null;
      setPensando(false);
    }
  }

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    void enviar(texto);
  }

  function alTeclear(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void enviar(texto);
    }
  }

  function nuevaConversacion() {
    abortRef.current?.abort();
    setMensajes([]);
    setPensando(false);
  }

  const estado = conectado ? `${preset.nombre.split(" (")[0]} · ${config.modelo || preset.modelo}` : "Modo demo";

  return (
    <>
      {!abierto && (
        <button
          type="button"
          onClick={() => setAbierto(true)}
          aria-label="Abrir el asistente de IA"
          style={{ position: "fixed", ...(izquierda ? { left: 0 } : { right: 0 }), top: "50%", transform: "translateY(-50%)", zIndex: 40 }}
          className={`flex flex-col items-center gap-2 ${izquierda ? "rounded-r-2xl" : "rounded-l-2xl"} bg-[#1B5FAD] px-2.5 py-4 text-white shadow-lg transition-colors hover:bg-[#134683] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#27AE60]`}
        >
          <IconoChispa />
          <span className="text-xs font-bold tracking-wide" style={{ writingMode: "vertical-rl" }}>
            Asistente IA
          </span>
        </button>
      )}

      {abierto && <div className="fixed inset-0 z-40 bg-slate-900/25 md:hidden" onClick={() => setAbierto(false)} aria-hidden="true" />}

      <aside
        role="dialog"
        aria-label="Asistente de IA"
        aria-hidden={!abierto}
        style={{
          position: "fixed", top: 0, bottom: 0, zIndex: 50, width: "min(420px, 100vw)", ...(izquierda ? { left: 0 } : { right: 0 }),
          transform: abierto ? "translateX(0)" : `translateX(${izquierda ? "-105%" : "105%"})`, transition: "transform .25s ease",
          visibility: abierto ? "visible" : "hidden",
        }}
        className={`flex flex-col ${izquierda ? "border-r" : "border-l"} border-slate-200 bg-white shadow-2xl`}
      >
        <header className="flex items-center gap-3 bg-[#1B5FAD] px-4 py-3 text-white">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15">
            <IconoChispa />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold leading-tight">Asistente IA</p>
            <p className="flex items-center gap-1.5 truncate text-xs text-white/85">
              <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${conectado ? "bg-[#27AE60]" : "bg-amber-300"}`} />
              {estado}
            </p>
          </div>
          <button type="button" onClick={nuevaConversacion} title="Nueva conversación" aria-label="Nueva conversación" className="rounded-lg p-2 hover:bg-white/15">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          </button>
          <Link href="/configuracion#asistente" onClick={() => setAbierto(false)} title="Elegir la IA en Configuración" aria-label="Configurar la IA en Configuración" className="rounded-lg p-2 hover:bg-white/15">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3h0a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h0a1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8v0a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>
          </Link>
          <button type="button" onClick={() => setAbierto(false)} title="Cerrar" aria-label="Cerrar el asistente" className="rounded-lg p-2 hover:bg-white/15">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </header>

        {(
          <>
            <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4" aria-live="polite">
              {mensajes.length === 0 && (
                <div className="space-y-4">
                  <div className="rounded-2xl rounded-tl-sm bg-white p-4 text-sm text-slate-800 shadow-sm ring-1 ring-slate-200">
                    <p className="font-bold text-[#1B5FAD]">¡Hola! Soy tu asistente.</p>
                    <p className="mt-1">Preguntame lo que necesites: cotizaciones, mensajes a clientes, dudas de legajos y contratos, cálculos o cualquier otro tema.</p>
                    {!conectado && (
                      <p className="mt-2 text-xs text-slate-600">
                        Estás en modo demo. <Link href="/configuracion#asistente" onClick={() => setAbierto(false)} className="font-semibold text-[#1B5FAD] underline">Conectá tu IA en Configuración</Link> (Claude, ChatGPT, Gemini u otra) para respuestas reales.
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    {SUGERENCIAS.map((s) => (
                      <button key={s} type="button" onClick={() => void enviar(s)} className="rounded-xl border border-[#A9CBEE] bg-[#E8F3FD] px-3 py-2 text-left text-sm font-medium text-[#134683] hover:bg-[#d7eafb]">
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {mensajes.map((m) => (
                <div key={m.id} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[88%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                      m.role === "user"
                        ? "rounded-br-sm bg-[#1B5FAD] text-white"
                        : m.error
                          ? "rounded-tl-sm bg-red-50 text-red-800 ring-1 ring-red-200"
                          : "rounded-tl-sm bg-white text-slate-800 ring-1 ring-slate-200"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {pensando && (
                <div className="flex justify-start" role="status" aria-label="El asistente está escribiendo">
                  <div className="flex gap-1 rounded-2xl rounded-tl-sm bg-white px-4 py-3 ring-1 ring-slate-200">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-[#1B5FAD]/60" style={{ animationDelay: `${i * 0.15}s` }} />
                    ))}
                  </div>
                </div>
              )}
              <div ref={finRef} />
            </div>

            <form onSubmit={alEnviar} className="border-t border-slate-200 bg-white p-3">
              <div className="flex items-end gap-2">
                <textarea
                  ref={entradaRef}
                  value={texto}
                  onChange={(e) => setTexto(e.target.value)}
                  onKeyDown={alTeclear}
                  rows={2}
                  maxLength={4000}
                  placeholder="Escribí tu consulta…"
                  aria-label="Mensaje para el asistente"
                  className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-300 px-3 py-2.5 text-sm focus:border-[#1B5FAD] focus:outline-2 focus:outline-[#1B5FAD]"
                />
                <button
                  type="submit"
                  disabled={pensando || !texto.trim()}
                  aria-label="Enviar"
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#27AE60] text-white transition-opacity hover:bg-[#1f9a54] disabled:opacity-40"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-slate-500">Enter envía · Shift+Enter nueva línea. Las respuestas de la IA pueden tener errores: verificá los datos importantes.</p>
            </form>
          </>
        )}
      </aside>
    </>
  );
}
