/** Datos del MUTUANTE — fijos, no se cargan por formulario. Tomados del cotizador / contrato de Credimarket. */
export const MUTUANTE_INFO = {
  razonSocial: "MERCADO DE CRÉDITOS FINANCIEROS S.A.S.",
  nombreComercial: "Credimarket Financiero",
  cuit: "30-71939751-0",
  tipoSocietario: "Sociedad por Acciones Simplificada",
  ciudad: "Ciudad Autónoma de Buenos Aires",
  domicilio: "Pedernera 254, Piso 8, Depto. C (CPA 1406), Ciudad Autónoma de Buenos Aires",
  administradorNombre: "ROLANDO JAVIER OJEDA",
  /** Cómo figura en el bloque de firma. */
  administradorNombreFirma: "Rolando Javier Ojeda",
  // Pendientes de los datos reales de Credimarket: figuran entre corchetes para que se vean en el contrato.
  administradorDni: "[DNI a completar]",
  // Atención al cliente y cuenta de cobro. El teléfono es el WhatsApp oficial del formulario de solicitud.
  email: "[email de atención a completar]",
  telefono: "22102024539",
  aliasPago: "[alias de cobro a completar]",
};

/** Acreedor del contrato de refinanciación: figura como persona humana, no como la sociedad. */
export const REFINANCIACION_ACREEDOR = {
  nombre: "Rolando Javier Ojeda",
  documento: "[DNI a completar]",
  domicilio: "Pedernera 254, Piso 8, Depto. C (CPA 1406), Ciudad Autónoma de Buenos Aires",
};
