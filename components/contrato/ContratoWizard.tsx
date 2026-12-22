"use client";

import { useEffect, useRef, useState } from "react";
import { useDemo } from "@/lib/demo/store";
import type { PerfilId } from "@/lib/credimarket/cotizar";
import { FormProvider, useForm, type DefaultValues, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contratoDatosSchema, type ContratoDatosSchema } from "@/lib/validation/contratoSchema";
import { StepIndicator } from "@/components/legajo/StepIndicator";
import { StepFormularioContrato, aplicarCotizacion, rellenarCliente } from "./StepFormularioContrato";
import { StepRevisionContrato } from "./StepRevisionContrato";

// Los montos arrancan vacíos (se muestran con placeholder) para poder escribir sin borrar un "0".
const defaultValues: DefaultValues<ContratoDatosSchema> = {
  numeroContrato: "",
  mutuarioNombre: "",
  mutuarioDni: "",
  mutuarioDomicilio: "",
  mutuarioEmail: "",
  mutuarioCbu: "",
  mutuarioAlias: "",
  cantidadCuotas: 1,
  periodicidadPago: "mensual",
  fechaPrimeraCuota: "",
  fechaContrato: "",
  fechaVencimientoPagare: "",
  garanteNombre: "",
  garanteDni: "",
};

const STEPS = ["Datos del contrato", "Contrato final"];

const CONTRATO_STEP1_FIELDS: (keyof ContratoDatosSchema)[] = [
  "numeroContrato",
  "mutuarioNombre",
  "mutuarioDni",
  "mutuarioDomicilio",
  "mutuarioEmail",
  "mutuarioCbu",
  "mutuarioAlias",
  "montoPrestado",
  "montoADevolver",
  "cantidadCuotas",
  "importeCuota",
  "periodicidadPago",
  "fechaPrimeraCuota",
  "tna",
  "tem",
  "tea",
  "cftea",
  "fechaContrato",
  "fechaVencimientoPagare",
];

/** Datos que llegan desde el Cotizador de interés (monto, cuotas y perfil elegidos). */
export interface CotizacionInicial {
  monto?: number;
  cuotas?: number;
  perfil?: PerfilId;
  /** DNI de un cliente de la cartera: sus datos personales completan el contrato. */
  dni?: string;
}

export function ContratoWizard({ inicial }: { inicial?: CotizacionInicial }) {
  const [perfil, setPerfil] = useState<PerfilId>(inicial?.perfil ?? "estandar");
  const [step, setStep] = useState(0);
  const [datos, setDatos] = useState<ContratoDatosSchema | null>(null);

  const methods = useForm<ContratoDatosSchema>({
    resolver: zodResolver(contratoDatosSchema) as Resolver<ContratoDatosSchema>,
    defaultValues,
    mode: "onBlur",
  });

  // El número del contrato sigue al del próximo préstamo de la cartera (mientras no se escriba otro a mano).
  const { clientes, prestamos } = useDemo();
  const numeroAuto = useRef("");
  useEffect(() => {
    const sugerido = String(prestamos.length + 1).padStart(6, "0");
    const actual = methods.getValues("numeroContrato");
    if (!actual || actual === numeroAuto.current) {
      methods.setValue("numeroContrato", sugerido);
      numeroAuto.current = sugerido;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prestamos.length]);

  // Si se llegó desde una solicitud aprobada o el legajo, el mutuario ya viene completo con los datos del cliente.
  const clienteInicial = inicial?.dni ? clientes.find((c) => c.dni === inicial.dni) : undefined;
  useEffect(() => {
    if (clienteInicial) rellenarCliente(methods.setValue, clienteInicial);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clienteInicial?.id]);

  // Si se llegó desde el Cotizador, el formulario ya viene completo con esa cotización.
  useEffect(() => {
    if (!inicial?.monto) return;
    methods.setValue("montoPrestado", inicial.monto);
    if (inicial.cuotas) methods.setValue("cantidadCuotas", inicial.cuotas);
    aplicarCotizacion(methods.getValues, methods.setValue, inicial.perfil ?? "estandar");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function goNext() {
    const valid = await methods.trigger(CONTRATO_STEP1_FIELDS);
    if (!valid) return;
    const parsed = contratoDatosSchema.safeParse(methods.getValues());
    if (!parsed.success) return;
    setDatos(parsed.data);
    setStep(1);
  }

  function goBack() {
    setStep(0);
  }

  return (
    <FormProvider {...methods}>
      <div className="space-y-6">
        <StepIndicator steps={STEPS} current={step} />

        {step === 0 && <StepFormularioContrato perfil={perfil} onPerfil={setPerfil} />}
        {step === 1 && datos && (
          <StepRevisionContrato datos={datos} />
        )}

        <div className="flex justify-between border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={goBack}
            disabled={step === 0}
            className="rounded-md border border-brand-border px-4 py-2 text-sm font-medium text-brand hover:bg-brand-soft disabled:opacity-40"
          >
            Atrás
          </button>
          {step === 0 && (
            <button
              type="button"
              onClick={goNext}
              className="rounded-md bg-brand px-4 py-2 text-sm font-medium text-white hover:bg-brand-hover"
            >
              Siguiente
            </button>
          )}
        </div>
      </div>
    </FormProvider>
  );
}
