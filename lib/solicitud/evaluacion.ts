/**
 * Solicitud de evaluación crediticia de Credimarket Financiero. Mismas secciones, preguntas y orden que el
 * formulario de Google que usa hoy la empresa. Es solo la definición: el formulario se dibuja a partir de acá.
 */

export type TipoCampo = "texto" | "parrafo" | "fecha" | "opciones" | "si-no";

export interface Campo {
  id: string;
  etiqueta: string;
  tipo: TipoCampo;
  requerido: boolean;
  opciones?: string[];
  ayuda?: string;
  placeholder?: string;
  inputMode?: "numeric" | "tel" | "email" | "text";
  /** Validación extra además de "no vacío". Devuelve el mensaje de error o null. */
  validar?: "dni" | "email" | "telefono";
}

export interface Seccion {
  id: string;
  titulo: string;
  descripcion?: string;
  campos: Campo[];
}

export const WHATSAPP_OFICIAL = "22102024539";
export const EMPRESA = {
  nombreComercial: "CREDIMARKET FINANCIERO",
  razonSocial: "MERCADO DE CREDITOS FINANCIEROS SAS",
  cuit: "30-71939751-0",
};

export const INTRODUCCION =
  "Complete este formulario para solicitar una evaluación crediticia. La presentación no garantiza la aprobación ni implica la aceptación de un crédito. Los datos serán utilizados para identificar al solicitante, verificar la información y analizar la solicitud.";

const SI_NO = ["Sí", "No"];

/** Pregunta inicial: si no quiere continuar, no se pide nada más. */
export const PREGUNTA_INICIAL: Campo = {
  id: "continuar",
  etiqueta: "¿Leíste la información inicial y querés continuar con la solicitud?",
  tipo: "opciones",
  requerido: true,
  opciones: ["Sí, deseo continuar", "No deseo continuar"],
};
export const RESPUESTA_CONTINUAR = "Sí, deseo continuar";

export const SECCIONES: Seccion[] = [
  {
    id: "personales",
    titulo: "Datos personales",
    campos: [
      { id: "nombre", etiqueta: "Nombre y apellido completos", tipo: "texto", requerido: true },
      { id: "dni", etiqueta: "DNI", tipo: "texto", requerido: true, inputMode: "numeric", validar: "dni", placeholder: "Solo números" },
      { id: "cuil", etiqueta: "CUIL o CUIT", tipo: "texto", requerido: true, inputMode: "numeric", placeholder: "Ej: 20-12345678-9" },
      { id: "nacimiento", etiqueta: "Fecha de nacimiento", tipo: "fecha", requerido: true },
      {
        id: "domicilio",
        etiqueta: "Domicilio actual: Calle, Número, Piso/Depto, Localidad, Provincia",
        tipo: "parrafo",
        requerido: true,
      },
      { id: "tiempoDomicilio", etiqueta: "¿Cuánto tiempo hace que vivís en ese domicilio?", tipo: "texto", requerido: true, placeholder: "Ej: 3 años" },
      { id: "telefono", etiqueta: "Teléfono de contacto", tipo: "texto", requerido: true, inputMode: "tel", validar: "telefono" },
      { id: "email", etiqueta: "Correo electrónico", tipo: "texto", requerido: true, inputMode: "email", validar: "email" },
      {
        id: "origen",
        etiqueta: "¿Cómo conociste o te contactaste con CREDIMARKET FINANCIERO?",
        tipo: "opciones",
        requerido: false,
        opciones: ["WhatsApp", "Instagram", "Facebook", "Recomendación de un cliente", "Vendedor/a o asesor/a de créditos", "Publicidad", "Otros"],
      },
    ],
  },
  {
    id: "credito",
    titulo: "Solicitud de crédito",
    descripcion: "Indique el monto, destino y plazo que necesita. La empresa puede aprobar condiciones diferentes.",
    campos: [
      { id: "monto", etiqueta: "Monto solicitado", tipo: "texto", requerido: true, inputMode: "numeric", placeholder: "Ej: 500000" },
      { id: "destino", etiqueta: "Destino del crédito", tipo: "texto", requerido: true },
      { id: "cuotas", etiqueta: "Cantidad de cuotas preferida", tipo: "texto", requerido: true, inputMode: "numeric", placeholder: "Ej: 6" },
      { id: "diaPago", etiqueta: "Fecha aproximada en la que podría pagar cada cuota", tipo: "texto", requerido: true, placeholder: "Ej: los días 10 de cada mes" },
    ],
  },
  {
    id: "trabajo",
    titulo: "Trabajo e ingresos",
    descripcion: "Declare su actividad e ingresos reales y verificables.",
    campos: [
      { id: "relacion", etiqueta: "¿Trabajás en relación de dependencia o por cuenta propia?", tipo: "texto", requerido: true },
      { id: "actividad", etiqueta: "Empresa, comercio o actividad", tipo: "texto", requerido: true },
      { id: "antiguedad", etiqueta: "Antigüedad laboral o en la actividad", tipo: "texto", requerido: true, placeholder: "Ej: 4 años" },
      { id: "ingreso", etiqueta: "Ingreso neto mensual aproximado", tipo: "texto", requerido: true, inputMode: "numeric" },
      { id: "demostrar", etiqueta: "¿Cómo podés demostrar ese ingreso?", tipo: "texto", requerido: true, placeholder: "Ej: recibos de sueldo, monotributo, extractos" },
      { id: "diaCobro", etiqueta: "¿Qué día cobrás normalmente?", tipo: "texto", requerido: true },
      { id: "cuenta", etiqueta: "Alias, CBU o CVU de una cuenta a tu nombre", tipo: "texto", requerido: true },
    ],
  },
  {
    id: "gastos",
    titulo: "Gastos, cuotas y deudas",
    descripcion: "La información completa permite evaluar si la cuota es compatible con sus ingresos.",
    campos: [
      { id: "tienePrestamos", etiqueta: "¿Actualmente poseés préstamos?", tipo: "si-no", requerido: true, opciones: ["Sí", "No"] },
      { id: "montoPrestamos", etiqueta: "¿Cuál es el monto aproximado que pagás?", tipo: "texto", requerido: true, placeholder: "Si no tenés, escribí 0" },
      { id: "alquiler", etiqueta: "¿Alquilás? ¿Cuánto pagás?", tipo: "texto", requerido: true, placeholder: "Si no alquilás, escribí 0" },
      { id: "obligaciones", etiqueta: "Obligaciones alimentarias u otros compromisos mensuales", tipo: "texto", requerido: true, placeholder: "Si no tenés, escribí Ninguna" },
      { id: "atrasos", etiqueta: "¿Tenés actualmente alguna cuota o deuda atrasada? Explicá cuál", tipo: "parrafo", requerido: true, placeholder: "Si no tenés, escribí No" },
      {
        id: "refinanciaciones",
        etiqueta: "¿Tuviste refinanciaciones, embargos o deudas en gestión de cobro? Explicá brevemente",
        tipo: "parrafo",
        requerido: true,
        placeholder: "Si no tuviste, escribí No",
      },
    ],
  },
  {
    id: "referencias",
    titulo: "Referencias y autorización",
    descripcion: "La referencia sólo confirma datos. No se convierte en garante ni queda obligada a pagar.",
    campos: [
      { id: "refNombre", etiqueta: "Nombre y apellido de la referencia", tipo: "texto", requerido: true },
      { id: "refVinculo", etiqueta: "Relación o vínculo con la referencia", tipo: "texto", requerido: true },
      { id: "refTelefono", etiqueta: "Teléfono de la referencia", tipo: "texto", requerido: true, inputMode: "tel", validar: "telefono" },
      { id: "refSabe", etiqueta: "¿La persona sabe que proporcionaste su número?", tipo: "si-no", requerido: true, opciones: SI_NO },
      {
        id: "refAutoriza",
        etiqueta: "¿Autorizás a CREDIMARKET FINANCIERO a contactar a esta persona para confirmar datos básicos?",
        tipo: "si-no",
        requerido: true,
        opciones: SI_NO,
      },
    ],
  },
  {
    id: "documentacion",
    titulo: "Documentación por WhatsApp",
    descripcion: `Después de enviar este formulario, CREDIMARKET FINANCIERO indicará qué documentos debe remitir al WhatsApp oficial ${WHATSAPP_OFICIAL}. No comparta claves, contraseñas, PIN, token ni códigos de verificación.`,
    campos: [
      { id: "tieneDni", etiqueta: "¿Tenés DNI vigente?", tipo: "si-no", requerido: true, opciones: SI_NO },
      { id: "tieneDomicilio", etiqueta: "¿Podés presentar un comprobante de domicilio donde residís?", tipo: "si-no", requerido: true, opciones: SI_NO },
      { id: "tieneIngresos", etiqueta: "¿Tenés comprobantes de ingresos según tu actividad?", tipo: "si-no", requerido: true, opciones: SI_NO },
      { id: "tieneGarante", etiqueta: "¿Contás con alguna persona que pueda actuar de garante en caso de ser requerido?", tipo: "si-no", requerido: true, opciones: SI_NO },
    ],
  },
  {
    id: "consentimiento",
    titulo: "Declaración y consentimiento",
    descripcion:
      `MERCADO DE CREDITOS FINANCIEROS SAS, nombre comercial CREDIMARKET FINANCIERO, utilizará los datos para identificar al solicitante, analizar la solicitud, verificar la información, contactar las referencias autorizadas, prevenir errores o fraudes y administrar la relación si posteriormente se aprueba y acepta un crédito. La información podrá ser tratada por personal y proveedores autorizados que participen en estas tareas o en el cumplimiento de obligaciones legales. Puede solicitar acceso, corrección o actualización mediante el WhatsApp oficial ${WHATSAPP_OFICIAL}. Entregar los datos es necesario para evaluar la solicitud. Completar este formulario no garantiza la aprobación ni significa que aceptó un préstamo.`,
    campos: [
      { id: "declaraVerdad", etiqueta: "¿Declarás que los datos proporcionados son verdaderos, completos y actuales?", tipo: "si-no", requerido: true, opciones: SI_NO },
      { id: "autorizaDatos", etiqueta: "¿Autorizás a MERCADO DE CREDITOS FINANCIEROS SAS a utilizar los datos para evaluar tu solicitud?", tipo: "si-no", requerido: true, opciones: SI_NO },
      {
        id: "autorizaVerificaciones",
        etiqueta: "¿Autorizás las verificaciones comerciales y crediticias legalmente permitidas necesarias para la evaluación?",
        tipo: "si-no",
        requerido: true,
        opciones: SI_NO,
      },
      {
        id: "entiende",
        etiqueta: "¿Entendés que este formulario no garantiza la aprobación ni implica la aceptación de un crédito?",
        tipo: "si-no",
        requerido: true,
        opciones: SI_NO,
      },
      {
        id: "confirmacion",
        etiqueta: "Para confirmar, escribí: Yo, [nombre y apellido], DNI [número], presto mi consentimiento para la evaluación de mi solicitud. Fecha: [día/mes/año].",
        tipo: "parrafo",
        requerido: true,
      },
    ],
  },
];

export type Respuestas = Record<string, string>;

/** Devuelve el mensaje de error de un campo o null si está bien. */
export function errorDeCampo(c: Campo, valor: string): string | null {
  const v = valor.trim();
  if (!v) return c.requerido ? "Esta pregunta es obligatoria" : null;
  if (c.validar === "dni" && !/^\d{7,8}$/.test(v.replace(/\./g, ""))) return "Ingresá un DNI válido (7 u 8 números)";
  if (c.validar === "email" && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return "Ingresá un correo electrónico válido";
  if (c.validar === "telefono" && v.replace(/\D/g, "").length < 8) return "Ingresá un teléfono válido";
  return null;
}

/** Texto de consentimiento armado con los datos ya cargados (el cliente igual lo puede editar). */
export function textoConsentimiento(r: Respuestas): string {
  const hoy = new Date();
  const fecha = `${String(hoy.getDate()).padStart(2, "0")}/${String(hoy.getMonth() + 1).padStart(2, "0")}/${hoy.getFullYear()}`;
  return `Yo, ${r.nombre?.trim() || "[nombre y apellido]"}, DNI ${r.dni?.trim() || "[número]"}, presto mi consentimiento para la evaluación de mi solicitud. Fecha: ${fecha}.`;
}
