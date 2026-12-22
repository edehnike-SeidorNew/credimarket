"use client";

import { useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { acciones } from "@/lib/demo/store";
import {
  COLORES_MENU,
  COLOR_MENU_INICIAL,
  ESTILOS_LOGIN,
  LOGIN_PREDEFINIDAS,
  POSICIONES_MENU,
  esColorClaro,
  esColorHex,
  imagenLoginActual,
  type EstiloLogin,
  type PosicionMenu,
} from "@/lib/configuracion";
import { guardarConfiguracion, restaurarConfiguracion, useConfiguracion } from "@/lib/configuracion-cliente";
import { achicarImagen } from "./imagen";
import { AsistenteConfig } from "./AsistenteConfig";
import { LogoMarca } from "./LogoMarca";
import { SelectorColor } from "@/components/ui/SelectorColor";
import { VistaLogin } from "./VistaLogin";

const MAX_IMAGENES_PROPIAS = 3;

const BOTON =
  "inline-flex items-center justify-center rounded-md bg-brand px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-50";
const BOTON_SEC =
  "inline-flex items-center justify-center rounded-md border border-brand-border bg-white px-4 py-2 text-sm font-medium text-brand transition-colors hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50";

function Seccion({ titulo, ayuda, children }: { titulo: string; ayuda?: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-lg border border-brand-border bg-white">
      <div className="bg-brand px-5 py-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-white">{titulo}</h2>
      </div>
      <div className="p-5">
        {ayuda && <p className="mb-4 text-sm text-slate-600">{ayuda}</p>}
        {children}
      </div>
    </section>
  );
}

/** Dibujito de cómo queda el menú en cada posición. */
function EsquemaMenu({ posicion }: { posicion: PosicionMenu }) {
  const menu = <div className="rounded-sm bg-brand-mid" style={posicion === "arriba" ? { height: 10 } : { width: 16 }} />;
  const contenido = <div className="flex-1 rounded-sm bg-slate-200" />;
  return (
    <div aria-hidden className={`flex h-14 w-20 gap-1 rounded-md bg-brand-border/60 p-1 ${posicion === "arriba" ? "flex-col" : posicion === "derecha" ? "flex-row-reverse" : "flex-row"}`}>
      {menu}
      {contenido}
    </div>
  );
}

/** Configuración visual de la plataforma. Cada cambio se guarda y se ve al instante. */
export function ConfiguracionPanel() {
  const config = useConfiguracion();
  const [color, setColor] = useState<string | null>(null);
  const [mensaje, setMensaje] = useState<{ texto: string; error: boolean } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [ampliado, setAmpliado] = useState<EstiloLogin | null>(null);
  const archivoLogo = useRef<HTMLInputElement>(null);
  const archivoLogin = useRef<HTMLInputElement>(null);

  const colorEditado = color ?? config.colorMenu;
  const imagenActual = imagenLoginActual(config);
  const opcionesImagen = [
    ...LOGIN_PREDEFINIDAS.map((p) => ({ id: p.id, nombre: p.nombre, src: p.src, propia: false })),
    ...config.imagenesLogin.map((i) => ({ id: i.id, nombre: i.nombre, src: i.datos, propia: true })),
  ];
  const estiloAmpliado = ESTILOS_LOGIN.find((e) => e.id === ampliado);

  function aviso(texto: string, error = false) {
    setMensaje({ texto, error });
  }

  function aplicar(cambio: Parameters<typeof guardarConfiguracion>[0], texto: string) {
    const fallo = guardarConfiguracion(cambio);
    if (fallo) aviso(fallo, true);
    else aviso(texto);
    return !fallo;
  }

  function aplicarColor(nuevo: string) {
    if (!esColorHex(nuevo)) return aviso("Escribí el color como #rrggbb, por ejemplo #1B5FAD.", true);
    if (esColorClaro(nuevo)) return aviso("Ese color es muy claro: el texto del menú es blanco y no se leería. Elegí uno más oscuro.", true);
    setColor(null);
    aplicar({ colorMenu: nuevo }, "Color actualizado");
  }

  async function subirLogo(archivo: File | undefined) {
    if (!archivo) return;
    setOcupado(true);
    try {
      const datos = await achicarImagen(archivo, { maxAncho: 600, maxAlto: 600, formato: "png", limite: 500_000 });
      aplicar({ logo: datos }, "Logo actualizado");
    } catch (e) {
      aviso(e instanceof Error ? e.message : "No se pudo leer la imagen.", true);
    } finally {
      setOcupado(false);
    }
  }

  async function subirImagenLogin(archivo: File | undefined) {
    if (!archivo) return;
    if (config.imagenesLogin.length >= MAX_IMAGENES_PROPIAS) return aviso(`Podés tener hasta ${MAX_IMAGENES_PROPIAS} imágenes propias. Eliminá una para subir otra.`, true);
    setOcupado(true);
    try {
      const datos = await achicarImagen(archivo, { maxAncho: 1100, maxAlto: 1100, formato: "jpeg", limite: 350_000 });
      const id = `propia-${Date.now()}`;
      aplicar({ imagenesLogin: [...config.imagenesLogin, { id, nombre: archivo.name.replace(/\.[^.]+$/, "").slice(0, 40) || "Imagen", datos }], loginSeleccion: id }, "Imagen agregada y elegida para el ingreso");
    } catch (e) {
      aviso(e instanceof Error ? e.message : "No se pudo leer la imagen.", true);
    } finally {
      setOcupado(false);
    }
  }

  function quitarImagen(id: string) {
    if (!window.confirm("¿Eliminar esta imagen de las opciones del ingreso?")) return;
    aplicar({ imagenesLogin: config.imagenesLogin.filter((i) => i.id !== id), loginSeleccion: config.loginSeleccion === id ? LOGIN_PREDEFINIDAS[0].id : config.loginSeleccion }, "Imagen eliminada");
  }

  function restaurarTodo() {
    if (!window.confirm("¿Volver a la configuración original? Se pierden el logo y las imágenes que subiste.")) return;
    restaurarConfiguracion();
    setColor(null);
    aviso("Configuración original restaurada");
  }


  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-brand">Configuración</h1>
        <p className="mt-1 text-sm text-slate-600">
          Personalizá cómo se ve la plataforma: colores, logo, posición del menú y pantalla de ingreso. Los cambios se ven al instante.
        </p>
      </div>

      <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
        Modo demo: la configuración se guarda solo en este navegador. Con la base de datos conectada queda guardada para toda la empresa.
      </p>

      {mensaje && (
        <p role="status" className={`rounded-xl border px-4 py-3 text-sm ${mensaje.error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
          {mensaje.texto}
        </p>
      )}

      <Seccion titulo="Colores" ayuda="El color elegido se aplica al menú lateral y a los títulos, botones y encabezados de toda la plataforma.">
        <div className="flex flex-wrap gap-2.5">
          {COLORES_MENU.map((c) => {
            const activo = c.color.toLowerCase() === config.colorMenu.toLowerCase();
            return (
              <button
                key={c.color}
                type="button"
                title={c.nombre}
                aria-label={c.nombre}
                aria-pressed={activo}
                onClick={() => aplicarColor(c.color)}
                style={{ backgroundColor: c.color }}
                className={`h-11 w-11 rounded-full border border-black/20 ${activo ? "ring-2 ring-brand ring-offset-2 ring-offset-white" : ""}`}
              />
            );
          })}
        </div>
        <div className="mt-5 flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium text-slate-700">
            Otro color
            <span className="mt-1 flex items-center gap-2">
              <SelectorColor value={esColorHex(colorEditado) ? colorEditado : COLOR_MENU_INICIAL} onChange={setColor} />
              <input
                value={colorEditado}
                onChange={(e) => setColor(e.target.value)}
                maxLength={7}
                aria-label="Color en formato #rrggbb"
                className="w-28 rounded-md border border-brand-border bg-white px-3 py-2 text-sm text-slate-900 focus:border-brand focus:outline-none"
              />
            </span>
          </label>
          <button type="button" className={BOTON} disabled={color === null || color.toLowerCase() === config.colorMenu.toLowerCase()} onClick={() => aplicarColor(colorEditado)}>
            Aplicar color
          </button>
          <button type="button" className={BOTON_SEC} disabled={config.colorMenu.toLowerCase() === COLOR_MENU_INICIAL.toLowerCase()} onClick={() => aplicarColor(COLOR_MENU_INICIAL)}>
            Volver al original
          </button>
        </div>
      </Seccion>

      <Seccion titulo="Menú lateral" ayuda="Dónde va el menú de secciones en pantallas grandes. En el celular siempre es el desplegable de arriba.">
        <div className="flex flex-wrap gap-3">
          {POSICIONES_MENU.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={p.id === config.posicionMenu}
              onClick={() => aplicar({ posicionMenu: p.id }, `Menú ${p.label.toLowerCase()}`)}
              className={`flex flex-col items-center gap-2 rounded-xl p-3 ring-2 transition-colors ${p.id === config.posicionMenu ? "bg-brand-soft ring-brand" : "bg-white ring-brand-border hover:bg-brand-soft"}`}
            >
              <EsquemaMenu posicion={p.id} />
              <span className="text-sm font-semibold text-slate-800">
                {p.id === config.posicionMenu ? "✓ " : ""}
                {p.label}
              </span>
            </button>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Logo" ayuda="Aparece en el menú y en la pantalla de ingreso. Mejor una imagen con fondo transparente (PNG). Los documentos (Word, PDF, Excel) siguen usando el logo original de la marca.">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex flex-col items-center gap-1.5">
            <div className="grid h-28 min-w-28 place-items-center rounded-xl border border-brand-border bg-brand-mid p-2">
              <LogoMarca alto={96} sinNombre />
            </div>
            <span className="text-xs font-semibold text-slate-600">Credimarket Financiero</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <input
              ref={archivoLogo}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => {
                void subirLogo(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <button type="button" className={BOTON} disabled={ocupado} onClick={() => archivoLogo.current?.click()}>
              Subir otro logo
            </button>
            {config.logo && (
              <button type="button" className={BOTON_SEC} onClick={() => aplicar({ logo: null }, "Logo original restaurado")}>
                Volver al logo original
              </button>
            )}
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Imagen de la pantalla de ingreso" ayuda="Elegí una de las opciones o subí una propia (hasta tres). Se usa en los estilos con foto.">
        <div className="flex flex-wrap gap-3">
          {opcionesImagen.map((o) => {
            const activa = o.id === config.loginSeleccion;
            return (
              <div key={o.id} className={`relative w-36 overflow-hidden rounded-lg ring-2 ${activa ? "ring-brand" : "ring-transparent"}`}>
                <button type="button" disabled={activa} aria-pressed={activa} onClick={() => aplicar({ loginSeleccion: o.id }, "Imagen del ingreso actualizada")} className="block w-full text-left">
                  {/* eslint-disable-next-line @next/next/no-img-element -- miniatura */}
                  <img src={o.src} alt={o.nombre} className="aspect-[4/3] w-full object-cover" />
                  <span className="block truncate bg-brand-soft px-2 py-1.5 text-xs font-semibold text-slate-800">
                    {activa ? "✓ " : ""}
                    {o.nombre}
                  </span>
                </button>
                {o.propia && (
                  <button type="button" onClick={() => quitarImagen(o.id)} aria-label={`Eliminar ${o.nombre}`} className="absolute right-1.5 top-1.5 rounded-md bg-black/55 px-2 py-1 text-xs font-bold text-white hover:bg-red-700">
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <input
          ref={archivoLogin}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(e) => {
            void subirImagenLogin(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <button type="button" className={`${BOTON_SEC} mt-4`} disabled={ocupado} onClick={() => archivoLogin.current?.click()}>
          Subir otra imagen
        </button>
      </Seccion>

      <Seccion titulo="Estilo de la pantalla de ingreso" ayuda="Elegí cómo se arma la pantalla de ingreso. Las vistas usan la imagen, el logo y el color que tenés elegidos. Tocá una vista para verla en grande.">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {ESTILOS_LOGIN.map((e) => {
            const activo = e.id === config.estiloLogin;
            return (
              <div key={e.id} title={e.descripcion} className={`rounded-lg p-2 ring-2 ${activo ? "bg-brand-soft ring-brand" : "ring-brand-border"}`}>
                <button type="button" onClick={() => setAmpliado(e.id)} className="group relative block w-full text-left" aria-label={`Ver ${e.nombre} en grande`}>
                  <VistaLogin estilo={e.id} imagen={imagenActual} />
                  <span className="pointer-events-none absolute inset-0 grid place-items-center rounded-md bg-black/0 text-xs font-bold text-white opacity-0 transition group-hover:bg-black/40 group-hover:opacity-100">
                    Ver en grande
                  </span>
                </button>
                <p className="mt-2 px-1 text-[13px] font-semibold leading-tight text-slate-800 sm:min-h-[2.1rem]">
                  {activo ? "✓ " : ""}
                  {e.nombre}
                </p>
                <button type="button" disabled={activo} onClick={() => aplicar({ estiloLogin: e.id }, "Estilo de ingreso actualizado")} className={`${BOTON} mt-1.5 w-full`}>
                  {activo ? "En uso" : "Usar"}
                </button>
              </div>
            );
          })}
        </div>
        <p className="mt-4 text-sm text-slate-600">
          Para ver el ingreso real, cerrá sesión o abrí <Link href="/login" target="_blank" className="font-semibold text-brand underline">la pantalla de ingreso</Link> en otra pestaña.
        </p>
      </Seccion>

      <div id="asistente" className="scroll-mt-4">
        <Seccion titulo="Asistente de IA (chat)" ayuda="Elegí con qué IA responde el chat del panel lateral: Claude, ChatGPT, Gemini u otra compatible. Cargá la clave de la cuenta que quieras usar y podés cambiarla cuando quieras.">
          <AsistenteConfig />
        </Seccion>
      </div>

      <div className="flex justify-end">
        <button type="button" className={BOTON_SEC} onClick={restaurarTodo}>
          Restaurar configuración original
        </button>
      </div>

      <section className="rounded-2xl border border-brand-border bg-white p-5">
        <h2 className="text-lg font-bold text-brand">Datos de ejemplo de la demo</h2>
        <p className="mt-1 text-sm text-slate-600">
          Lo que se cargue durante la demo (solicitudes, clientes, contratos, préstamos y pagos) se guarda en este navegador para poder seguir el recorrido completo. Volvé a empezar cuando quieras.
        </p>
        <button
          type="button"
          className={`${BOTON_SEC} mt-3`}
          onClick={() => {
            if (window.confirm("Se borra lo cargado en la demo y vuelven los datos de ejemplo originales. ¿Continuar?")) {
              acciones.reiniciar();
              aviso("Datos de ejemplo restablecidos");
            }
          }}
        >
          Restablecer los datos de ejemplo
        </button>
      </section>

      {ampliado && estiloAmpliado && (
        <div
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4"
          onMouseDown={(ev) => {
            if (ev.target === ev.currentTarget) setAmpliado(null);
          }}
          onKeyDown={(ev) => ev.key === "Escape" && setAmpliado(null)}
        >
          <div role="dialog" aria-modal="true" aria-label={estiloAmpliado.nombre} className="max-h-full w-full max-w-5xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-brand">{estiloAmpliado.nombre}</h3>
                <p className="text-sm text-slate-500">{estiloAmpliado.descripcion}</p>
              </div>
              <button type="button" autoFocus onClick={() => setAmpliado(null)} className={BOTON_SEC}>
                Cerrar
              </button>
            </div>
            <VistaLogin estilo={estiloAmpliado.id} imagen={imagenActual} />
            <div className="mt-3 flex justify-end">
              <button
                type="button"
                disabled={estiloAmpliado.id === config.estiloLogin}
                onClick={() => {
                  aplicar({ estiloLogin: estiloAmpliado.id }, "Estilo de ingreso actualizado");
                  setAmpliado(null);
                }}
                className={BOTON}
              >
                {estiloAmpliado.id === config.estiloLogin ? "Es el estilo actual" : "Usar este estilo"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
