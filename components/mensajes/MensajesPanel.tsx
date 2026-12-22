"use client";

import { useState } from "react";
import { MessageIcon } from "@/components/layout/icons";
import { PanelOpciones } from "@/components/layout/PanelOpciones";
import { PencilIcon } from "@/components/mensajes/PencilIcon";
import { MensajeCliente } from "./MensajeCliente";
import { MensajePersonalizado } from "./MensajePersonalizado";

const MENSAJES = [
  { id: "cliente", label: "Mensaje al cliente", titulo: "Mensaje al cliente", Icon: MessageIcon },
  { id: "personalizado", label: "Mensaje personalizado", titulo: "Mensaje personalizado", Icon: PencilIcon },
] as const;

type MensajeId = (typeof MENSAJES)[number]["id"];

/** Mensajes para enviar por WhatsApp: el mensaje al cliente del cotizador o uno propio. Opciones a la derecha (arriba en pantallas chicas). */
export function MensajesPanel() {
  const [mensaje, setMensaje] = useState<MensajeId>("cliente");
  const actual = MENSAJES.find((m) => m.id === mensaje) ?? MENSAJES[0];

  return (
    <div className="flex flex-col gap-6 xl:flex-row xl:items-start">
      <PanelOpciones titulo="Mensajes" opciones={MENSAJES} seleccion={mensaje} onSelect={setMensaje} desplazamiento="xl:mt-14" fija={false} />

      <div className="min-w-0 flex-1">
        <h1 className="mb-6 text-2xl font-bold text-brand">{actual.titulo}</h1>
        {mensaje === "cliente" ? <MensajeCliente /> : <MensajePersonalizado />}
      </div>
    </div>
  );
}
