"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  BarChart3,
  BellRing,
  BookOpen,
  Boxes,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  Contact,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageCircle,
  Package,
  PawPrint,
  ReceiptText,
  Scissors,
  Settings,
  ShoppingCart,
  ShieldAlert,
  Tags,
  Users,
  Wallet,
  ScrollText,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/admin/actions/auth";
import { PushToggle } from "@/components/admin/push-toggle";
import type { RolUsuario } from "@/generated/prisma/enums";
import type { Soporte } from "@/lib/soporte";

type NavItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles: RolUsuario[];
};

const NAV: NavItem[] = [
  {
    href: "/admin",
    label: "Dashboard",
    icon: LayoutDashboard,
    roles: ["ADMIN", "GROOMER", "CASHIER"],
  },
  {
    href: "/admin/agenda",
    label: "Agenda",
    icon: CalendarDays,
    roles: ["ADMIN", "GROOMER", "CASHIER"],
  },
  {
    href: "/admin/bloqueos",
    label: "Bloqueos",
    icon: CalendarOff,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/recordatorios",
    label: "Recordatorios",
    icon: BellRing,
    roles: ["ADMIN", "GROOMER", "CASHIER"],
  },
  {
    href: "/admin/pos",
    label: "POS",
    icon: ShoppingCart,
    roles: ["ADMIN", "GROOMER", "CASHIER"],
  },
  {
    href: "/admin/caja",
    label: "Caja",
    icon: Wallet,
    roles: ["ADMIN", "CASHIER"],
  },
  {
    href: "/admin/gastos",
    label: "Gastos",
    icon: ReceiptText,
    roles: ["ADMIN", "CASHIER"],
  },
  {
    href: "/admin/pedidos",
    label: "Pedidos",
    icon: ClipboardList,
    roles: ["ADMIN", "CASHIER", "GROOMER"],
  },
  {
    href: "/admin/clientes",
    label: "Clientes",
    icon: Contact,
    roles: ["ADMIN", "CASHIER", "GROOMER"],
  },
  {
    href: "/admin/productos",
    label: "Productos",
    icon: Package,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/categorias",
    label: "Categorías",
    icon: Tags,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/servicios",
    label: "Servicios",
    icon: Scissors,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/groomers",
    label: "Groomers",
    icon: Users,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/usuarios",
    label: "Usuarios",
    icon: KeyRound,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/inventario",
    label: "Inventario",
    icon: Boxes,
    roles: ["ADMIN", "CASHIER"],
  },
  {
    href: "/admin/reportes",
    label: "Reportes",
    icon: BarChart3,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/configuracion",
    label: "Configuración",
    icon: Settings,
    roles: ["ADMIN"],
  },
  {
    href: "/admin/manuales",
    label: "Manuales",
    icon: BookOpen,
    roles: ["ADMIN", "GROOMER", "CASHIER"],
  },
  {
    href: "/admin/auditoria",
    label: "Auditoría",
    icon: ScrollText,
    roles: ["ADMIN"],
  },
];

const ROL_LABEL: Record<RolUsuario, string> = {
  ADMIN: "Administrador",
  GROOMER: "Groomer",
  CASHIER: "Cajero",
};

export function AdminShell({
  user,
  brandName,
  logoUrl,
  alertas,
  soporte,
  children,
}: {
  user: {
    id: string;
    nombre: string;
    email: string | null;
    rol: RolUsuario;
  };
  brandName: string;
  logoUrl: string | null;
  alertas: {
    solicitudes: number;
    verificaciones: number;
    pedidosPendientes: number;
    citasWeb: number;
    recordatorios: number;
    citasSinAsignar: number;
    stockBajo: number;
    cajaAbierta: boolean;
  };
  soporte: Soporte;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const items = NAV.filter((item) => item.roles.includes(user.rol));
  const [menuAbierto, setMenuAbierto] = useState(false);

  useEffect(() => {
    if (!menuAbierto) return;

    const overflowPrevio = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function alPresionarTecla(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuAbierto(false);
    }

    window.addEventListener("keydown", alPresionarTecla);

    return () => {
      document.body.style.overflow = overflowPrevio;
      window.removeEventListener("keydown", alPresionarTecla);
    };
  }, [menuAbierto]);

  const pendientes: {
    label: string;
    href: string;
    icono: typeof LayoutDashboard;
    tono: "amber" | "rojo" | "azul";
  }[] = [];

  if (
    (user.rol === "ADMIN" || user.rol === "CASHIER") &&
    alertas.solicitudes > 0
  ) {
    pendientes.push({
      label: `${alertas.solicitudes} ${
        alertas.solicitudes === 1 ? "cliente espera" : "clientes esperan"
      } OTP`,
      href: "/admin/pedidos#solicitudes",
      icono: MessageCircle,
      tono: "rojo",
    });
  }

  if (
    (user.rol === "ADMIN" || user.rol === "CASHIER") &&
    alertas.verificaciones > 0
  ) {
    pendientes.push({
      label: `${alertas.verificaciones} ${
        alertas.verificaciones === 1 ? "pedido por verificar" : "pedidos por verificar"
      }`,
      href: "/admin/pedidos",
      icono: ShieldAlert,
      tono: "amber",
    });
  }

  if (
    (user.rol === "ADMIN" || user.rol === "CASHIER") &&
    alertas.pedidosPendientes > 0 &&
    alertas.solicitudes === 0 &&
    alertas.verificaciones === 0
  ) {
    pendientes.push({
      label: `${alertas.pedidosPendientes} ${
        alertas.pedidosPendientes === 1 ? "pedido pendiente" : "pedidos pendientes"
      }`,
      href: "/admin/pedidos",
      icono: ClipboardList,
      tono: "amber",
    });
  }

  if (alertas.recordatorios > 0) {
    pendientes.push({
      label: `${alertas.recordatorios} ${
        alertas.recordatorios === 1 ? "recordatorio" : "recordatorios"
      } por enviar`,
      href: "/admin/recordatorios",
      icono: BellRing,
      tono: "azul",
    });
  }

  if (alertas.citasSinAsignar > 0) {
    pendientes.push({
      label: `${alertas.citasSinAsignar} ${
        alertas.citasSinAsignar === 1 ? "cita sin groomer" : "citas sin groomer"
      }`,
      href: "/admin/agenda",
      icono: CalendarDays,
      tono: "amber",
    });
  }

  if (
    (user.rol === "ADMIN" || user.rol === "CASHIER") &&
    alertas.stockBajo > 0
  ) {
    pendientes.push({
      label: `${alertas.stockBajo} ${
        alertas.stockBajo === 1 ? "producto con stock bajo" : "productos con stock bajo"
      }`,
      href: "/admin/inventario",
      icono: Boxes,
      tono: "rojo",
    });
  }

  if (user.rol === "CASHIER" && !alertas.cajaAbierta) {
    pendientes.push({
      label: "Caja sin abrir",
      href: "/admin/caja",
      icono: Wallet,
      tono: "rojo",
    });
  }

  const iniciales = user.nombre
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join("")
    .toUpperCase();

  function activo(href: string) {
    if (href === "/admin") return pathname === "/admin";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function contenidoSidebar(esMovil: boolean) {
    const cerrarMenu = () => {
      if (esMovil) setMenuAbierto(false);
    };

    return (
      <>
        {esMovil && (
          <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-white/10 bg-marino px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="max-h-8 w-auto max-w-20 shrink-0 object-contain"
                />
              ) : (
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <PawPrint className="size-4" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-xs leading-snug font-extrabold break-words">
                  {brandName}
                </p>
                <p className="mt-0.5 text-[8px] font-bold tracking-[0.16em] text-cielo/60 uppercase">
                  Panel interno
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMenuAbierto(false)}
              aria-label="Cerrar menú"
              className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/15"
            >
              <X className="size-4.5" aria-hidden="true" />
            </button>
          </div>
        )}

        <nav className="space-y-0.5 px-3 py-3">
          {items.map(({ href, label, icon: Icono }) => {
            const seleccionado = activo(href);

            return (
              <Link
                key={href}
                href={href}
                onClick={cerrarMenu}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-bold transition ${
                  seleccionado
                    ? "bg-white/10 text-white"
                    : "text-cielo/65 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icono className="size-4.5" aria-hidden="true" />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto shrink-0 border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-rojo text-xs font-extrabold text-white">
              {iniciales}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-extrabold">{user.nombre}</p>
              <p className="text-[10px] font-semibold text-cielo/55">
                {ROL_LABEL[user.rol]}
              </p>
            </div>
            <form action={logoutAction} className="shrink-0">
              <button
                type="submit"
                aria-label="Cerrar sesión"
                title="Cerrar sesión"
                className="flex size-9 items-center justify-center rounded-xl border border-white/10 text-cielo/65 transition hover:border-rojo/40 hover:bg-rojo hover:text-white"
              >
                <LogOut className="size-4" aria-hidden="true" />
              </button>
            </form>
          </div>

          <div className="mt-4 space-y-1">
            <PushToggle />
            <Link
              href="/admin/cuenta"
              onClick={cerrarMenu}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold text-cielo/60 transition hover:bg-white/5 hover:text-white"
            >
              <KeyRound className="size-3.5" aria-hidden="true" />
              Cambiar mi contraseña
            </Link>
            <Link
              href="/"
              onClick={cerrarMenu}
              className="flex items-center gap-2 rounded-lg px-2 py-2 text-xs font-bold text-cielo/60 transition hover:bg-white/5 hover:text-white"
            >
              <ExternalLink className="size-3.5" aria-hidden="true" />
              Ver sitio público
            </Link>
          </div>

          {(soporte.whatsappUrl || soporte.email) && (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
              <p className="text-[9px] font-extrabold tracking-[0.12em] text-cielo/55 uppercase">
                Soporte
              </p>
              <p className="mt-0.5 text-[11px] font-extrabold text-white">
                {soporte.nombre}
              </p>
              {soporte.horario && (
                <p className="text-[9px] font-semibold text-cielo/50">
                  {soporte.horario}
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-1.5">
                {soporte.whatsappUrl && (
                  <a
                    href={soporte.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[9px] font-extrabold text-white transition hover:bg-white/15"
                  >
                    <MessageCircle className="size-3" aria-hidden="true" />
                    WhatsApp
                  </a>
                )}
                {soporte.email && (
                  <a
                    href={`mailto:${soporte.email}`}
                    className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1 text-[9px] font-extrabold text-white transition hover:bg-white/15"
                  >
                    <Mail className="size-3" aria-hidden="true" />
                    Correo
                  </a>
                )}
              </div>
            </div>
          )}
        </div>
      </>
    );
  }

  return (
    <div className="min-h-dvh bg-arena lg:flex">
      <aside className="sidebar-scroll fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-y-auto overscroll-contain bg-marino text-white lg:flex print:hidden">
        {contenidoSidebar(false)}
      </aside>

      {menuAbierto && (
        <div
          id="menu-admin"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className="fixed inset-0 z-50 flex lg:hidden print:hidden"
        >
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => setMenuAbierto(false)}
            className="absolute inset-0 bg-marino/50 backdrop-blur-[2px]"
          />
          <aside className="sidebar-scroll relative z-10 flex h-full w-[min(20rem,86vw)] max-w-full flex-col overflow-y-auto overscroll-contain bg-marino text-white shadow-float">
            {contenidoSidebar(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-marino/8 bg-white/95 backdrop-blur print:hidden">
          <div className="flex items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3 lg:px-8">
            <div className="flex min-w-0 flex-1 items-center gap-2 lg:hidden">
              <button
                type="button"
                onClick={() => setMenuAbierto(true)}
                aria-label="Abrir menú"
                aria-expanded={menuAbierto}
                aria-controls="menu-admin"
                className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-marino/10 bg-white text-marino transition hover:bg-arena"
              >
                <Menu className="size-5" aria-hidden="true" />
              </button>
              <span className="min-w-0 text-[13px] leading-tight font-extrabold break-words sm:text-sm">
                {brandName}
              </span>
            </div>

            <div className="hidden min-w-0 flex-1 items-center gap-3 lg:flex">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={brandName}
                  className="max-h-9 w-auto max-w-24 shrink-0 object-contain"
                />
              ) : (
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-marino text-white">
                  <PawPrint className="size-4" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-sm leading-snug font-extrabold break-words text-marino">
                  {brandName}
                </p>
                <p className="text-[9px] font-bold tracking-[0.16em] text-marino/55 uppercase">
                  Panel interno
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <div className="hidden items-center gap-2 lg:flex">
                <span
                  title={`${user.nombre} · ${ROL_LABEL[user.rol]}`}
                  className="max-w-32 truncate text-xs font-extrabold text-marino/70"
                >
                  {user.nombre}
                </span>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    aria-label="Cerrar sesión"
                    title="Cerrar sesión"
                    className="inline-flex h-10 items-center gap-1.5 rounded-full border border-marino/10 px-3.5 text-xs font-extrabold text-marino/65 transition hover:border-rojo/20 hover:bg-rojo-50 hover:text-rojo-700"
                  >
                    <LogOut className="size-4" aria-hidden="true" />
                    <span className="hidden xl:inline">Cerrar sesión</span>
                  </button>
                </form>
              </div>
              <Link
                href="/admin/pedidos"
                aria-label="Pedidos con verificación pendiente"
                title="Pedidos y verificaciones por WhatsApp"
                className="relative flex size-10 items-center justify-center rounded-full border border-marino/10 text-marino/60 transition hover:bg-arena"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                {alertas.solicitudes + alertas.verificaciones > 0 && (
                  <span className="absolute -top-1 -right-1 flex min-w-5 items-center justify-center rounded-full bg-rojo px-1 text-[9px] leading-5 font-extrabold text-white">
                    {alertas.solicitudes + alertas.verificaciones}
                  </span>
                )}
              </Link>
              <Link
                href="/admin/pos"
                aria-label="Nuevo cobro"
                title="Nuevo cobro"
                className="flex size-10 items-center justify-center rounded-full bg-rojo text-white shadow-cta transition hover:bg-rojo-600 lg:hidden"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
              </Link>
              <Link
                href="/admin/pos"
                className="hidden items-center gap-1.5 rounded-full bg-rojo px-4 py-2.5 text-xs font-extrabold text-white shadow-cta transition hover:bg-rojo-600 lg:inline-flex"
              >
                <ShoppingCart className="size-4" aria-hidden="true" />
                Nuevo cobro
              </Link>
            </div>
          </div>
        </header>

        {pendientes.length > 0 && (
          <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 sm:px-6 lg:px-8 print:hidden">
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-amber-900 px-2.5 py-1 text-[9px] font-extrabold tracking-[0.08em] text-white uppercase">
                <BellRing className="size-3" aria-hidden="true" />
                Pendientes
              </span>
              {pendientes.map((pendiente) => {
                const Icono = pendiente.icono;
                const tono =
                  pendiente.tono === "rojo"
                    ? "border-rojo/20 bg-white text-rojo-700 hover:bg-rojo-50"
                    : pendiente.tono === "azul"
                      ? "border-cielo-300 bg-white text-marino hover:bg-cielo-100"
                      : "border-amber-300 bg-white text-amber-900 hover:bg-amber-100";

                return (
                  <Link
                    key={`${pendiente.href}-${pendiente.label}`}
                    href={pendiente.href}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-extrabold transition ${tono}`}
                  >
                    <Icono className="size-3" aria-hidden="true" />
                    {pendiente.label}
                  </Link>
                );
              })}
            </div>
          </div>
        )}

        <main className="flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-8 print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
