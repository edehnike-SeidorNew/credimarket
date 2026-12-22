"use client";

import { useMemo, useSyncExternalStore } from "react";

/**
 * Conexión del asistente de IA: qué proveedor, clave y modelo usa el chat.
 * Se configura en Configuración y se guarda solo en este navegador (localStorage).
 */

export type PresetId = "demo" | "anthropic" | "openai" | "gemini" | "otro";

export interface Preset {
  id: PresetId;
  nombre: string;
  proveedor: "anthropic" | "openai" | null;
  baseUrl: string;
  modelo: string;
  ayuda: string;
}

export const PRESETS: Preset[] = [
  { id: "demo", nombre: "Demo (sin conexión)", proveedor: null, baseUrl: "", modelo: "", ayuda: "Respuestas de ejemplo para mostrar cómo se ve. No usa ninguna IA real." },
  { id: "anthropic", nombre: "Claude (Anthropic)", proveedor: "anthropic", baseUrl: "", modelo: "claude-sonnet-5-5", ayuda: "Clave de console.anthropic.com. Modelos: claude-sonnet-5-5, claude-opus-5-5, claude-haiku-5-5." },
  { id: "openai", nombre: "ChatGPT (OpenAI)", proveedor: "openai", baseUrl: "https://api.openai.com/v1", modelo: "gpt-4o-mini", ayuda: "Clave de platform.openai.com." },
  { id: "gemini", nombre: "Gemini (Google)", proveedor: "openai", baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai", modelo: "gemini-2.0-flash", ayuda: "Clave de Google AI Studio." },
  { id: "otro", nombre: "Otra IA (compatible con OpenAI)", proveedor: "openai", baseUrl: "", modelo: "", ayuda: "Groq, OpenRouter, Mistral, DeepSeek o un servidor propio: pegá su dirección https y el modelo." },
];

export interface ConfigAsistente {
  preset: PresetId;
  apiKey: string;
  modelo: string;
  baseUrl: string;
}

export const CONFIG_ASISTENTE_VACIA: ConfigAsistente = { preset: "demo", apiKey: "", modelo: "", baseUrl: "" };

const KEY = "credimarket-asistente-v1";
const EVENTO = "credimarket-asistente-config";

export const presetDe = (id: PresetId): Preset => PRESETS.find((p) => p.id === id) ?? PRESETS[0];

function leerCrudo(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener("storage", avisar);
  };
}

function parsear(crudo: string): ConfigAsistente {
  try {
    const j = JSON.parse(crudo) as Partial<ConfigAsistente>;
    if (!j || !PRESETS.some((p) => p.id === j.preset)) return CONFIG_ASISTENTE_VACIA;
    return { preset: j.preset as PresetId, apiKey: String(j.apiKey ?? ""), modelo: String(j.modelo ?? ""), baseUrl: String(j.baseUrl ?? "") };
  } catch {
    return CONFIG_ASISTENTE_VACIA;
  }
}

export function guardarConfigAsistente(c: ConfigAsistente) {
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(EVENTO));
}

/** Configuración actual del asistente, reactiva (se actualiza si cambia en otra pantalla o pestaña). */
export function useConfigAsistente() {
  const crudo = useSyncExternalStore(suscribir, leerCrudo, () => "");
  const config = useMemo(() => parsear(crudo), [crudo]);
  const preset = presetDe(config.preset);
  const conectado = preset.proveedor !== null && config.apiKey.trim().length >= 8;
  return { config, preset, conectado };
}

/** Pide una respuesta corta para comprobar que la clave, el modelo y la dirección funcionan. */
export async function probarConexion(c: ConfigAsistente): Promise<{ ok: boolean; texto: string }> {
  const p = presetDe(c.preset);
  if (p.proveedor === null) return { ok: false, texto: "Elegí un proveedor para probar la conexión." };
  try {
    const r = await fetch("/api/asistente", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        proveedor: p.proveedor,
        apiKey: c.apiKey.trim(),
        modelo: c.modelo.trim() || p.modelo,
        baseUrl: c.baseUrl.trim() || p.baseUrl,
        pagina: "",
        mensajes: [{ role: "user", content: "Respondé únicamente con la palabra: listo" }],
      }),
    });
    const j = (await r.json().catch(() => ({}))) as { respuesta?: string; error?: string };
    if (!r.ok || !j.respuesta) return { ok: false, texto: j.error || "No se pudo obtener respuesta." };
    return { ok: true, texto: `Conectado. La IA respondió: «${j.respuesta.trim().slice(0, 60)}»` };
  } catch {
    return { ok: false, texto: "No se pudo conectar. Revisá tu conexión e intentá de nuevo." };
  }
}
