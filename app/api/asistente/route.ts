import { NextResponse } from "next/server";
import { authorize } from "@/lib/auth/guards";

/**
 * Asistente de IA: puente entre el chat de la app y el proveedor de IA que elija el usuario.
 * El navegador no puede llamar directo a los proveedores (CORS) y así la clave no queda en la URL.
 * La clave llega en cada pedido, se usa para esa consulta y no se guarda ni se registra en el servidor.
 *
 * Proveedores:
 *  - "anthropic": Claude (API Messages).
 *  - "openai": cualquier API compatible con OpenAI (OpenAI, Gemini, Groq, OpenRouter, Mistral, un servidor propio…).
 */

const TIMEOUT_MS = 60_000;
const MAX_MENSAJES = 40;
const MAX_CARACTERES = 12_000;

const SISTEMA_BASE = `Sos el asistente de IA de Credimarket Financiero (Mercado de Créditos Financieros SAS), integrado en su plataforma interna de gestión.
Respondé siempre en español rioplatense, de forma clara, amable y concisa. Podés ayudar con cualquier tema: dudas del trabajo diario, redacción de mensajes, cálculos, explicaciones financieras, ideas, resúmenes o preguntas generales.
La plataforma tiene estas secciones: Legajos, Contratos, Central de deudores, Scoring de clientes, Mensajes, Tasas, Cartera de clientes, Préstamos y cuotas, Cobranzas y vencimientos, Historial de cancelados, Historial del cliente, Cotizador de interés (con contrato de mutuo y pagaré), Historial de documentos y Tablero y reportes.
No tenés acceso a los datos de los clientes de la plataforma: si te preguntan por un cliente concreto, pedí que peguen los datos que quieran analizar. Nunca pidas ni aceptes claves, contraseñas, PIN ni códigos de verificación.
Si algo es una decisión de crédito, aclará que la evaluación y la aprobación las hace el equipo de la financiera.`;

interface Mensaje {
  role: "user" | "assistant";
  content: string;
}

interface Pedido {
  proveedor: "anthropic" | "openai";
  apiKey: string;
  modelo: string;
  baseUrl?: string;
  mensajes: Mensaje[];
  pagina?: string;
}

const respuestaError = (error: string, status: number) => NextResponse.json({ error }, { status });

/** Solo https y nunca hacia redes internas (el servidor no debe poder usarse para llegar a servicios privados). */
function baseUrlSegura(texto: string): URL | null {
  let url: URL;
  try {
    url = new URL(texto);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password) return null;
  const host = url.hostname.toLowerCase();
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) return null;
  if (host.includes(":")) return null; // IPv6 literal
  const ip = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ip) {
    const [a, b] = [Number(ip[1]), Number(ip[2])];
    if (a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return null;
  }
  return url;
}

function leerPedido(cuerpo: unknown): Pedido | string {
  if (!cuerpo || typeof cuerpo !== "object") return "Pedido inválido.";
  const c = cuerpo as Record<string, unknown>;
  if (c.proveedor !== "anthropic" && c.proveedor !== "openai") return "Elegí un proveedor de IA.";
  if (typeof c.apiKey !== "string" || c.apiKey.trim().length < 8 || c.apiKey.length > 400) return "Falta la clave de API (o es inválida).";
  if (typeof c.modelo !== "string" || !/^[\w.:/\-]{1,100}$/.test(c.modelo.trim())) return "El nombre del modelo no es válido.";
  if (!Array.isArray(c.mensajes) || c.mensajes.length === 0 || c.mensajes.length > MAX_MENSAJES) return "La conversación está vacía o es demasiado larga.";
  const mensajes: Mensaje[] = [];
  for (const m of c.mensajes) {
    if (!m || typeof m !== "object") return "Mensaje inválido.";
    const { role, content } = m as Record<string, unknown>;
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > MAX_CARACTERES) {
      return "Un mensaje está vacío o es demasiado largo.";
    }
    mensajes.push({ role, content });
  }
  if (mensajes[mensajes.length - 1].role !== "user") return "El último mensaje debe ser del usuario.";
  return {
    proveedor: c.proveedor,
    apiKey: c.apiKey.trim(),
    modelo: c.modelo.trim(),
    baseUrl: typeof c.baseUrl === "string" ? c.baseUrl.trim() : undefined,
    mensajes,
    pagina: typeof c.pagina === "string" ? c.pagina.slice(0, 80) : undefined,
  };
}

/** Texto de error legible a partir de la respuesta del proveedor (sin reenviar datos sensibles). */
async function errorDelProveedor(r: Response): Promise<string> {
  let detalle = "";
  try {
    const j = (await r.json()) as { error?: { message?: string } | string; message?: string };
    detalle = typeof j.error === "string" ? j.error : j.error?.message ?? j.message ?? "";
  } catch {
    /* sin cuerpo JSON */
  }
  if (r.status === 401 || r.status === 403) return "El proveedor rechazó la clave de API. Revisala en la configuración del asistente.";
  if (r.status === 404) return "El proveedor no encontró el modelo o la dirección. Revisá el nombre del modelo.";
  if (r.status === 429) return "El proveedor limitó las consultas (o no hay saldo). Probá de nuevo en un rato.";
  return `El proveedor respondió con un error (${r.status}).${detalle ? " " + detalle.slice(0, 200) : ""}`;
}

export async function POST(request: Request) {
  const auth = await authorize("documentos:leer");
  if (!auth.ok) return auth.response;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return respuestaError("Pedido inválido.", 400);
  }
  const pedido = leerPedido(cuerpo);
  if (typeof pedido === "string") return respuestaError(pedido, 400);

  const sistema = SISTEMA_BASE + (pedido.pagina ? `\nEl usuario está en la sección: ${pedido.pagina}.` : "");

  try {
    if (pedido.proveedor === "anthropic") {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": pedido.apiKey, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: pedido.modelo, max_tokens: 1500, system: sistema, messages: pedido.mensajes }),
        signal: AbortSignal.timeout(TIMEOUT_MS),
        cache: "no-store",
      });
      if (!r.ok) return respuestaError(await errorDelProveedor(r), 502);
      const j = (await r.json()) as { content?: { type: string; text?: string }[] };
      const texto = (j.content ?? []).filter((b) => b.type === "text").map((b) => b.text ?? "").join("").trim();
      return NextResponse.json({ respuesta: texto || "(El modelo no devolvió texto.)" });
    }

    // Compatible con OpenAI: Chat Completions.
    const base = baseUrlSegura(pedido.baseUrl || "https://api.openai.com/v1");
    if (!base) return respuestaError("La dirección del proveedor debe ser https y pública.", 400);
    const destino = base.toString().replace(/\/+$/, "") + "/chat/completions";
    const r = await fetch(destino, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${pedido.apiKey}` },
      body: JSON.stringify({
        model: pedido.modelo,
        messages: [{ role: "system", content: sistema }, ...pedido.mensajes],
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      redirect: "error",
    });
    if (!r.ok) return respuestaError(await errorDelProveedor(r), 502);
    const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
    const texto = (j.choices?.[0]?.message?.content ?? "").trim();
    return NextResponse.json({ respuesta: texto || "(El modelo no devolvió texto.)" });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return respuestaError(timeout ? "El proveedor tardó demasiado en responder." : "No se pudo conectar con el proveedor de IA.", 502);
  }
}
