"use client";

import { useController, useFormContext } from "react-hook-form";
import { SelectorFecha, formatoFecha } from "@/components/ui/SelectorFecha";

/** "2026-10-05" -> "05/10/2026" (vacío si no hay fecha). */
export function formatDMY(value?: string) {
  return formatoFecha(value ?? "");
}

/**
 * Campo de fecha para los formularios (react-hook-form). Usa el mismo calendario que el resto de la plataforma
 * (todo el campo lo abre, con mes y año elegibles) y guarda el valor como "AAAA-MM-DD".
 */
export function DateField({ name, className = "" }: { name: string; className?: string }) {
  const { control } = useFormContext();
  const { field } = useController({ name, control });
  const value = typeof field.value === "string" ? field.value : "";
  return (
    <SelectorFecha
      value={value}
      onChange={(iso) => {
        field.onChange(iso);
        field.onBlur();
      }}
      className={`${className} flex w-full items-center justify-between gap-2 text-left`}
    />
  );
}
