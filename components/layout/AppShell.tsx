"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { AsistenteChat } from "@/components/asistente/AsistenteChat";
import { LogoMarca } from "@/components/configuracion/LogoMarca";
import { useConfiguracion } from "@/lib/configuracion-cliente";
import {
  BanIcon,
  BankIcon,
  CalculatorIcon,
  CalendarCheckIcon,
  CashIcon,
  ChartIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  FileTextIcon,
  FolderIcon,
  HistoryIcon,
  MenuIcon,
  MessageIcon,
  PercentIcon,
  SettingsIcon,
  ShieldIcon,
  TimelineIcon,
  UserPlusIcon,
  UsersIcon,
} from "./icons";

// Para sumar una sección nueva, agregá una entrada acá y su página en app/(app)/<ruta>.
type IconType = (props: { className?: string }) => ReactNode;
type NavItem = { href: string; label: string; Icon: IconType; /** Nombre corto para la barra superior. */ corto?: string };

const SECTIONS: NavItem[] = [
  { href: "/solicitudes", label: "Solicitudes", Icon: UserPlusIcon },
  { href: "/legajos", label: "Legajos", Icon: FolderIcon },
  { href: "/contratos", label: "Contratos", Icon: FileTextIcon },
  { href: "/central-deudores", label: "Central de deudores", Icon: BankIcon, corto: "Deudores" },
  { href: "/scoring", label: "Scoring de clientes", Icon: ShieldIcon, corto: "Scoring" },
  { href: "/mensajes", label: "Mensajes", Icon: MessageIcon },
  { href: "/tasas", label: "Tasas", Icon: PercentIcon },
];

// Gestión de cartera, préstamos y cobranzas (pantallas con datos de demostración).
const PROPUESTAS = [
  { href: "/clientes", label: "Cartera de clientes", Icon: UsersIcon, corto: "Clientes" },
  { href: "/prestamos", label: "Préstamos y cuotas", Icon: CashIcon, corto: "Préstamos" },
  { href: "/cobranzas", label: "Cobranzas y vencimientos", Icon: CalendarCheckIcon, corto: "Cobranzas" },
  { href: "/cancelados", label: "Historial de cancelados", Icon: BanIcon, corto: "Cancelados" },
  { href: "/historial-cliente", label: "Historial del cliente", Icon: TimelineIcon, corto: "Hist. cliente" },
  { href: "/cotizador", label: "Cotizador de interés", Icon: CalculatorIcon, corto: "Cotizador" },
  { href: "/historial-documentos", label: "Historial de documentos", Icon: HistoryIcon, corto: "Documentos" },
  { href: "/reportes", label: "Tablero y reportes", Icon: ChartIcon, corto: "Tablero" },
  { href: "/usuarios", label: "Usuarios y permisos", Icon: ShieldIcon, corto: "Usuarios" },
  { href: "/configuracion", label: "Configuración", Icon: SettingsIcon },
];

const CLAVE_MENU = "financiera_menu_colapsado";
let menuEnMemoria: boolean | null = null; // por si el navegador no deja usar localStorage
const oyentes = new Set<() => void>();

function leerMenuColapsado(): boolean {
  try {
    const guardado = localStorage.getItem(CLAVE_MENU);
    if (guardado !== null) return guardado === "1";
  } catch {
    /* sin almacenamiento: se usa la memoria */
  }
  if (menuEnMemoria !== null) return menuEnMemoria;
  // Sin preferencia guardada: desplegado en computadora y plegado (solo íconos) en tablet, donde el contenido necesita el lugar.
  return window.matchMedia("(max-width: 1023px)").matches;
}

function guardarMenuColapsado(valor: boolean) {
  menuEnMemoria = valor;
  try {
    localStorage.setItem(CLAVE_MENU, valor ? "1" : "0");
  } catch {
    /* idem */
  }
  oyentes.forEach((avisar) => avisar());
}

function suscribirMenu(avisar: () => void) {
  oyentes.add(avisar);
  window.addEventListener("storage", avisar);
  window.addEventListener("resize", avisar);
  return () => {
    oyentes.delete(avisar);
    window.removeEventListener("storage", avisar);
    window.removeEventListener("resize", avisar);
  };
}

interface AppShellProps {
  email: string;
  userName: string | null;
  roleLabel: string;
  tenantName: string;
  /** Rol sin permiso para crear documentos (solo lectura). */
  readOnly: boolean;
  canManageUsers: boolean;
  /** Las tasas son de uso interno: sólo las ven los administradores. */
  canViewRates: boolean;
  children: ReactNode;
}

export function AppShell({ email, userName, roleLabel, tenantName, readOnly, canManageUsers, canViewRates, children }: AppShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  // Menú de escritorio plegado (sólo íconos). Por defecto va desplegado; en celular se usa siempre el desplegable.
  const colapsadoGuardado = useSyncExternalStore(suscribirMenu, leerMenuColapsado, () => false);
  const { posicionMenu } = useConfiguracion();
  const arriba = posicionMenu === "arriba";
  const derecha = posicionMenu === "derecha";
  // El plegado del menú lateral no se aplica con el menú arriba.
  const colapsado = colapsadoGuardado && !arriba;
  // Con el menú arriba (en escritorio) se ven solo los nombres, cortos, para que todo entre en una fila; el usuario queda con la inicial y el botón de salir.
  const usuarioCompacto = colapsado || arriba;
  const [tip, setTip] = useState<{ label: string; top: number; left?: number; right?: number } | null>(null);
  const anchoCompleto = ["/cotizador", "/contratos", "/legajos", "/clientes", "/mensajes", "/tasas", "/usuarios"].includes(pathname); // el panel de tipos queda pegado al borde derecho
  const initial = ((userName ?? email).trim().charAt(0) || "A").toUpperCase();
  // La pantalla de usuarios es solo para administradores (igual se verifica en el servidor).
  const propuestas = PROPUESTAS.filter((p) => (p.href !== "/usuarios" && p.href !== "/configuracion") || canManageUsers);
  const secciones = SECTIONS.filter((s) => s.href !== "/tasas" || canViewRates);

  function mostrarTip(e: { currentTarget: HTMLElement }, label: string, siempre = false) {
    if (!colapsado && !siempre) return;
    const r = e.currentTarget.getBoundingClientRect();
    setTip(derecha ? { label, top: r.top + r.height / 2, right: window.innerWidth - r.left + 10 } : { label, top: r.top + r.height / 2, left: r.right + 10 });
  }

  function alternarMenu() {
    setTip(null);
    guardarMenuColapsado(!colapsadoGuardado);
  }

  function navLink(href: string, label: string, Icon: IconType, tenue = false, corto?: string) {
    const active = pathname === href || pathname.startsWith(`${href}/`);
    const inactiveColor = tenue ? "text-white/65" : "text-white/80";
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setMenuOpen(false)}
        aria-current={active ? "page" : undefined}
        aria-label={colapsado ? label : undefined}
        title={arriba ? label : undefined}
        onMouseEnter={(e) => mostrarTip(e, label)}
        onFocus={(e) => mostrarTip(e, label)}
        onMouseLeave={() => setTip(null)}
        onBlur={() => setTip(null)}
        className={`flex items-center gap-2.5 rounded-xl ${arriba ? "px-2.5 py-2 md:px-1.5 md:py-1.5" : "px-2.5 py-2"} text-sm font-medium transition-colors ${
          colapsado ? "md:justify-center md:gap-0 md:px-0" : arriba ? "md:gap-0 md:whitespace-nowrap md:text-[12px]" : ""
        } ${active ? "bg-white/15 text-white" : `${inactiveColor} hover:bg-white/10 hover:text-white`}`}
      >
        <Icon className={`h-5 w-5 shrink-0 ${active ? "text-brand-accent" : ""} ${arriba ? "md:hidden" : ""}`} />
        <span className={colapsado || arriba ? "md:hidden" : ""}>{label}</span>
        {arriba && <span className="hidden md:inline">{corto ?? label}</span>}
      </Link>
    );
  }

  return (
    <div className="relative flex min-h-dvh flex-col bg-brand-mid md:block md:h-screen md:overflow-hidden md:p-3">
      <div className="flex items-center justify-between px-4 py-3 md:hidden">
        <LogoMarca alto={44} />
        <button
          type="button"
          aria-label={menuOpen ? "Cerrar menú" : "Abrir menú"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((o) => !o)}
          className="rounded-xl p-2 text-white hover:bg-white/15"
        >
          {menuOpen ? <CloseIcon /> : <MenuIcon />}
        </button>
      </div>

      {/* En celular el panel blanco crece hasta el borde inferior; en escritorio la altura la fija el contenedor. */}
      <div className={`flex flex-1 flex-col md:h-full md:gap-3 ${arriba ? "md:flex-col" : derecha ? "md:flex-row-reverse" : "md:flex-row"}`}>
        <aside
          className={`${menuOpen ? "flex" : "hidden"} relative shrink-0 flex-col px-4 pb-4 text-white md:flex ${
            arriba
              ? "md:h-auto md:flex-row md:items-center md:gap-2 md:px-2 md:py-1"
              : `md:h-full md:p-0 md:transition-[width] md:duration-200 ${colapsado ? "md:w-16" : "md:w-56"}`
          }`}
        >
          {/* Flecha blanca para plegar o expandir el menú (sólo escritorio), dentro del verde. */}
          {!arriba && (
          <button
            type="button"
            onClick={alternarMenu}
            onMouseEnter={(e) => mostrarTip(e, colapsado ? "Expandir" : "Contraer", true)}
            onFocus={(e) => mostrarTip(e, colapsado ? "Expandir" : "Contraer", true)}
            onMouseLeave={() => setTip(null)}
            onBlur={() => setTip(null)}
            aria-label={colapsado ? "Expandir menú" : "Contraer menú"}
            className={`absolute z-20 hidden h-7 w-7 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/15 hover:text-white md:flex ${
              colapsado ? "left-1/2 top-[58px] -translate-x-1/2" : derecha ? "left-0 top-8" : "right-0 top-8"
            }`}
          >
            {colapsado !== derecha ? <ChevronRightIcon className="h-5 w-5" /> : <ChevronLeftIcon className="h-5 w-5" />}
          </button>
          )}

          <div className={`hidden md:block ${arriba ? "md:shrink-0" : `pb-8 pt-5 ${colapsado ? "px-0" : "px-5"}`}`}>
            {colapsado ? (
              <Image src="/logo-circulo.png" alt="Credimarket" width={512} height={512} priority unoptimized className="mx-auto h-11 w-11 drop-shadow-sm" />
            ) : (
              <LogoMarca alto={arriba ? 40 : 92} />
            )}
          </div>

          <nav
            aria-label="Secciones"
            className={`flex-1 [scrollbar-color:rgba(255,255,255,0.3)_transparent] [scrollbar-width:thin] ${
              arriba ? "space-y-1 md:flex md:min-w-0 md:flex-wrap md:items-center md:gap-x-0.5 md:gap-y-0 md:space-y-0" : "space-y-1 overflow-y-auto"
            }`}
          >
            {secciones.map(({ href, label, Icon, corto }) => navLink(href, label, Icon, false, corto))}

            <p className={`px-2.5 pb-1 pt-5 text-xs font-semibold uppercase tracking-wide text-white/60 ${colapsado ? "md:hidden" : ""} ${arriba ? "md:hidden" : ""}`}>
              Gestión
            </p>
            {colapsado && <div aria-hidden className="mx-2 my-3 hidden border-t border-white/20 md:block" />}
            {arriba && <div aria-hidden className="mx-1 hidden h-6 w-px bg-white/25 md:block" />}
            {propuestas.map(({ href, label, Icon, corto }) => navLink(href, label, Icon, false, corto))}
          </nav>

          <div
            className={`mt-2 flex items-center gap-2 border-t border-white/20 px-2 pt-4 ${
              colapsado ? "md:flex-col md:gap-2 md:px-0" : ""
            } ${arriba ? "md:mt-0 md:shrink-0 md:border-l md:border-t-0 md:pl-3 md:pt-0" : ""}`}
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent text-sm font-bold text-brand-deep"
              title={usuarioCompacto ? `${userName ?? email} · ${roleLabel}` : undefined}
            >
              {initial}
            </span>
            <div className={`min-w-0 flex-1 ${usuarioCompacto ? "md:hidden" : ""}`}>
              <p className="truncate text-[13px] font-semibold leading-tight" title={`${roleLabel} · ${tenantName}`}>
                {roleLabel}
              </p>
              <p className="truncate text-xs text-white/75" title={email}>
                {userName ?? email}
              </p>
            </div>
            <LogoutButton />
          </div>
        </aside>

        {/* Nombre de la sección al pasar el mouse con el menú plegado (va fijo para que no lo recorte el scroll del menú). */}
        {tip && (
          <span
            role="tooltip"
            style={{ top: tip.top, left: tip.left, right: tip.right }}
            className={`pointer-events-none fixed z-50 hidden whitespace-nowrap -translate-y-1/2 rounded-md bg-brand-deep px-2.5 py-1.5 text-xs font-medium text-white shadow-lg ring-1 ring-brand-accent/50 md:block`}
          >
            {tip.label}
          </span>
        )}

        <main className={`min-w-0 flex-1 rounded-t-3xl bg-slate-50 px-4 py-6 [scrollbar-color:#a9cbcd_transparent] [scrollbar-width:thin] md:h-full md:overflow-y-auto md:rounded-3xl ${anchoCompleto ? "md:pl-8 md:pr-4" : "md:px-8"} md:py-8`}>
          {readOnly && (
            <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              Tu rol es de solo lectura: podés consultar, pero no generar ni descargar documentos nuevos.
            </p>
          )}
          <div>{children}</div>
        </main>
      </div>
      <AsistenteChat />
    </div>
  );
}
