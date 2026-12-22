"use client";

import { useState, type FormEvent } from "react";
import {
  CONFIG_ASISTENTE_VACIA,
  PRESETS,
  guardarConfigAsistente,
  presetDe,
  probarConexion,
  useConfigAsistente,
  type ConfigAsistente,
  type PresetId,
} from "@/lib/asistente-config";

const BOTON =
  "inline-flex items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50";
const BOTON_SEC =
  "inline-flex items-center justify-center rounded-md border border-brand-border bg-white px-4 py-2 text-sm font-medium text-brand transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50";
const CAMPO = "mt-1 w-full rounded-md border border-brand-border bg-white px-3 py-2 text-sm font-normal text-slate-900 focus:border-brand focus:outline-none";

/** Formulario para elegir con qué IA (proveedor, clave y modelo) responde el asistente del chat. */
export function AsistenteConfig() {
  const { config, conectado, preset: presetActual } = useConfigAsistente();
  const [borrador, setBorrador] = useState<ConfigAsistente | null>(null);
  const [verClave, setVerClave] = useState(false);
  const [probando, setProbando] = useState(false);
  const [resultado, setResultado] = useState<{ ok: boolean; texto: string } | null>(null);

  const actual = borrador ?? config;
  const preset = presetDe(actual.preset);
  const cambiado = borrador !== null && JSON.stringify(borrador) !== JSON.stringify(config);

  function editar(parcial: Partial<ConfigAsistente>) {
    setBorrador({ ...actual, ...parcial });
    setResultado(null);
  }

  function elegir(id: PresetId) {
    const p = presetDe(id);
    editar({ preset: id, modelo: p.modelo, baseUrl: p.baseUrl });
  }

  function limpio(): ConfigAsistente {
    return { ...actual, apiKey: actual.apiKey.trim(), modelo: actual.modelo.trim(), baseUrl: actual.baseUrl.trim() };
  }

  function guardar(e: FormEvent) {
    e.preventDefault();
    guardarConfigAsistente(limpio());
    setBorrador(null);
    setResultado({ ok: true, texto: "Guardado. El chat ya usa esta conexión." });
  }

  async function probar() {
    setProbando(true);
    setResultado(null);
    setResultado(await probarConexion(limpio()));
    setProbando(false);
  }

  function desconectar() {
    guardarConfigAsistente(CONFIG_ASISTENTE_VACIA);
    setBorrador(null);
    setResultado({ ok: true, texto: "Desconectado. El chat vuelve al modo demo y la clave se borró de este navegador." });
  }

  const faltaClave = preset.proveedor !== null && actual.apiKey.trim().length < 8;
  const faltaModelo = preset.proveedor !== null && !(actual.modelo.trim() || preset.modelo);
  const faltaDireccion = preset.proveedor === "openai" && !(actual.baseUrl.trim() || preset.baseUrl);

  return (
    <form onSubmit={guardar} className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-brand-soft px-4 py-3 text-sm">
        <span className={`inline-block h-2.5 w-2.5 rounded-full ${conectado ? "bg-green-500" : "bg-amber-400"}`} />
        {conectado ? (
          <span>
            Conectado a <strong>{presetActual.nombre}</strong> · modelo <strong>{config.modelo || presetActual.modelo}</strong>
          </span>
        ) : (
          <span>Sin conexión: el chat responde en modo demo, con respuestas de ejemplo.</span>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block text-sm font-semibold text-slate-800">
          Proveedor de IA
          <select value={actual.preset} onChange={(e) => elegir(e.target.value as PresetId)} className={CAMPO}>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>{p.nombre}</option>
            ))}
          </select>
        </label>
        <p className="self-end rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200">{preset.ayuda}</p>
      </div>

      {preset.proveedor !== null && (
        <>
          <label className="block text-sm font-semibold text-slate-800">
            Clave de API de la cuenta que quieras usar
            <div className="mt-1 flex gap-2">
              <input
                type={verClave ? "text" : "password"}
                value={actual.apiKey}
                onChange={(e) => editar({ apiKey: e.target.value })}
                autoComplete="off"
                spellCheck={false}
                placeholder="Pegá la clave acá"
                className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal"
              />
              <button type="button" onClick={() => setVerClave((v) => !v)} className={BOTON_SEC}>
                {verClave ? "Ocultar" : "Ver"}
              </button>
            </div>
          </label>

          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-sm font-semibold text-slate-800">
              Modelo
              <input value={actual.modelo} onChange={(e) => editar({ modelo: e.target.value })} spellCheck={false} placeholder={preset.modelo || "Nombre del modelo"} className={CAMPO} />
            </label>
            {preset.proveedor === "openai" && (
              <label className="block text-sm font-semibold text-slate-800">
                Dirección de la API (https)
                <input value={actual.baseUrl} onChange={(e) => editar({ baseUrl: e.target.value })} spellCheck={false} placeholder="https://api.ejemplo.com/v1" className={CAMPO} />
              </label>
            )}
          </div>

          <p className="text-xs text-slate-500">
            La clave queda guardada solo en este navegador. Se envía al servidor de la app únicamente para hacer cada consulta y no se almacena.
          </p>
        </>
      )}

      {resultado && (
        <p role="status" className={`rounded-lg px-3 py-2 text-sm ${resultado.ok ? "bg-green-50 text-green-800 ring-1 ring-green-200" : "bg-red-50 text-red-800 ring-1 ring-red-200"}`}>
          {resultado.texto}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!cambiado || faltaClave || faltaModelo || faltaDireccion} className={BOTON}>
          Guardar conexión
        </button>
        {preset.proveedor !== null && (
          <button type="button" onClick={probar} disabled={probando || faltaClave || faltaModelo || faltaDireccion} className={BOTON_SEC}>
            {probando ? "Probando…" : "Probar conexión"}
          </button>
        )}
        {cambiado && (
          <button type="button" onClick={() => { setBorrador(null); setResultado(null); }} className={BOTON_SEC}>
            Descartar cambios
          </button>
        )}
        {conectado && (
          <button type="button" onClick={desconectar} className="inline-flex items-center justify-center rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
            Desconectar y borrar la clave
          </button>
        )}
      </div>
    </form>
  );
}
