// Configuración visual de la plataforma (la cambia el superadministrador desde "Configuración").
// En esta versión demo se guarda en el navegador (localStorage); con base de datos pasaría a una tabla por empresa.

/** Dónde va el menú de secciones en pantallas grandes (en celular siempre es el desplegable de arriba). */
export type PosicionMenu = "izquierda" | "derecha" | "arriba";
export const POSICIONES_MENU: { id: PosicionMenu; label: string }[] = [
  { id: "izquierda", label: "A la izquierda" },
  { id: "derecha", label: "A la derecha" },
  { id: "arriba", label: "Arriba" },
];

/** Diseño de la pantalla de ingreso. */
export type EstiloLogin = "dividido" | "dividido-derecha" | "centrado" | "simple";
export const ESTILOS_LOGIN: { id: EstiloLogin; nombre: string; descripcion: string }[] = [
  { id: "dividido", nombre: "Foto a la izquierda", descripcion: "La foto ocupa la mitad izquierda y el ingreso va a la derecha." },
  { id: "dividido-derecha", nombre: "Foto a la derecha", descripcion: "El ingreso a la izquierda y la foto en la mitad derecha." },
  { id: "centrado", nombre: "Foto de fondo", descripcion: "La foto ocupa toda la pantalla y el ingreso va en una tarjeta al centro." },
  { id: "simple", nombre: "Simple", descripcion: "Sin foto: fondo con el color de la marca y una tarjeta al centro." },
];

/** Imagen del login subida desde Configuración (ya achicada, como data URL). */
export type ImagenLogin = { id: string; nombre: string; datos: string };

export interface Configuracion {
  posicionMenu: PosicionMenu;
  estiloLogin: EstiloLogin;
  /** Color de la plataforma y del menú lateral (#rrggbb). */
  colorMenu: string;
  /** Logo propio como data URL; null = el de la marca. */
  logo: string | null;
  /** Id de la imagen del login elegida: una de LOGIN_PREDEFINIDAS o una de `imagenesLogin`. */
  loginSeleccion: string;
  imagenesLogin: ImagenLogin[];
}

export const COLOR_MENU_INICIAL = "#1B5FAD";

export const CONFIGURACION_INICIAL: Configuracion = {
  posicionMenu: "izquierda",
  estiloLogin: "dividido",
  colorMenu: COLOR_MENU_INICIAL,
  logo: null,
  loginSeleccion: "prestamos",
  imagenesLogin: [],
};

/** Imágenes de login que vienen con la plataforma. Para sumar una: copiar el archivo a `public/` y agregar una línea acá. */
export const LOGIN_PREDEFINIDAS: { id: string; nombre: string; src: string }[] = [{ id: "prestamos", nombre: "Préstamos", src: "/prestamos.jpg" }];

/** Colores sugeridos (todos oscuros: el texto del menú es blanco). */
export const COLORES_MENU: { nombre: string; color: string }[] = [
  { nombre: "Azul Credimarket", color: COLOR_MENU_INICIAL },
  { nombre: "Azul noche", color: "#14305c" },
  { nombre: "Verde Credimarket", color: "#1e8449" },
  { nombre: "Verde azulado", color: "#1a5f6f" },
  { nombre: "Violeta", color: "#4b3f8f" },
  { nombre: "Bordó", color: "#7a2e3a" },
  { nombre: "Marrón", color: "#5b3a29" },
  { nombre: "Grafito", color: "#1f2937" },
];

export const esColorHex = (valor: unknown): valor is string => typeof valor === "string" && /^#[0-9a-fA-F]{6}$/.test(valor);
export const esPosicionMenu = (valor: unknown): valor is PosicionMenu => POSICIONES_MENU.some((p) => p.id === valor);
export const esEstiloLogin = (valor: unknown): valor is EstiloLogin => ESTILOS_LOGIN.some((e) => e.id === valor);
/** Data URL de imagen que aceptamos (el tamaño se controla al guardar). */
export const esImagenDatos = (valor: unknown): valor is string => typeof valor === "string" && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(valor);

/** ¿El color es claro? El texto del menú es blanco, así que no se aceptan colores claros. */
export function esColorClaro(hex: string): boolean {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.62;
}

/** Combina lo guardado con los valores iniciales (por si falta algún campo o hay algo inválido). */
export function normalizarConfiguracion(crudo: unknown): Configuracion {
  const c = (crudo && typeof crudo === "object" ? crudo : {}) as Partial<Configuracion>;
  const imagenes = Array.isArray(c.imagenesLogin)
    ? c.imagenesLogin.filter((i): i is ImagenLogin => !!i && typeof i.id === "string" && typeof i.nombre === "string" && esImagenDatos(i.datos))
    : [];
  return {
    posicionMenu: esPosicionMenu(c.posicionMenu) ? c.posicionMenu : CONFIGURACION_INICIAL.posicionMenu,
    estiloLogin: esEstiloLogin(c.estiloLogin) ? c.estiloLogin : CONFIGURACION_INICIAL.estiloLogin,
    colorMenu: esColorHex(c.colorMenu) && !esColorClaro(c.colorMenu) ? c.colorMenu : CONFIGURACION_INICIAL.colorMenu,
    logo: esImagenDatos(c.logo) ? c.logo : null,
    loginSeleccion: typeof c.loginSeleccion === "string" && c.loginSeleccion ? c.loginSeleccion : CONFIGURACION_INICIAL.loginSeleccion,
    imagenesLogin: imagenes,
  };
}

/** URL (o data URL) de la imagen del login elegida; si la elegida ya no existe, vuelve a la primera predefinida. */
export function imagenLoginActual(config: Configuracion): string {
  const propia = config.imagenesLogin.find((i) => i.id === config.loginSeleccion);
  if (propia) return propia.datos;
  return (LOGIN_PREDEFINIDAS.find((p) => p.id === config.loginSeleccion) ?? LOGIN_PREDEFINIDAS[0]).src;
}

function hexAHsl(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = Math.round((h * 60 + 360) % 360);
  const l = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  return [h, Math.round(s * 100), Math.round(l * 100)];
}

/**
 * Variables de color de la plataforma a partir del color del menú. El menú toma el color elegido; los títulos, botones
 * y encabezados toman una variante más oscura del mismo tono. Es la misma paleta que globals.css cuando el color es el original.
 */
export function paletaDesdeColor(color: string): Record<string, string> {
  if (color.toLowerCase() === COLOR_MENU_INICIAL.toLowerCase()) {
    return { "--brand": "#134683", "--brand-hover": "#1b5fad", "--brand-mid": "#1b5fad", "--brand-soft": "#e8f3fd", "--brand-border": "#a9cbee", "--brand-accent": "#6fd09a", "--brand-deep": "#0e2f5a" };
  }
  const [h, s, l] = hexAHsl(color);
  const sat = Math.min(s, 70);
  const hsl = (luz: number, factor = 1) => `hsl(${h} ${Math.round(sat * factor)}% ${luz}%)`;
  return {
    "--brand": hsl(Math.max(14, Math.round(l * 0.72))),
    "--brand-hover": color,
    "--brand-mid": color,
    "--brand-soft": hsl(96, 0.7),
    "--brand-border": hsl(84, 0.6),
    "--brand-accent": "#6fd09a",
    "--brand-deep": hsl(Math.max(8, Math.round(l * 0.5))),
  };
}
