"use client";

import { useState } from "react";
import { BOTON, BOTON_SEC } from "@/components/demo/ui";

/** Mensaje en una burbuja de WhatsApp, con botones para copiarlo o abrirlo en WhatsApp. */
export function VistaMensaje({ texto }: { texto: string }) {
  const [aviso, setAviso] = useState("");

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado. Pegalo en WhatsApp o en el email.");
    } catch {
      setAviso("No se pudo copiar: seleccioná el texto del mensaje.");
    }
  }

  return (
    <div>
      <div className="rounded-2xl bg-[#e7ded3] p-4">
        <div className="max-w-xl whitespace-pre-wrap rounded-2xl rounded-tl-sm bg-[#d9fdd3] px-4 py-3 text-sm leading-relaxed text-slate-900 shadow-sm">
          {texto.trim() || "El mensaje está vacío."}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="button" className={BOTON} disabled={!texto.trim()} onClick={copiar}>
          Copiar mensaje
        </button>
        <a
          className={`${BOTON_SEC} ${texto.trim() ? "" : "pointer-events-none opacity-50"}`}
          href={`https://wa.me/?text=${encodeURIComponent(texto)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir en WhatsApp
        </a>
        <span role="status" className="text-sm text-slate-600">
          {aviso}
        </span>
      </div>
    </div>
  );
}
