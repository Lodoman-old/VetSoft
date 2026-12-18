import type { Metadata } from "next";
import Link from "next/link";
import {
  KeyRound,
  ShieldCheck,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { requireRole } from "@/lib/auth";
import { getBranding } from "@/lib/branding";
import { prisma } from "@/lib/prisma";
import { EditAccessForm } from "./edit-access-form";
import { ResetPasswordForm } from "./reset-password-form";

export const metadata: Metadata = { title: "Usuarios y contraseñas" };

const ROL_LABEL: Record<string, string> = {
  ADMIN: "Administrador",
  GROOMER: "Groomer",
  CASHIER: "Cajero",
};

const ROL_CLASE: Record<string, string> = {
  ADMIN: "bg-marino text-white",
  GROOMER: "bg-cielo text-marino",
  CASHIER: "bg-crema text-rojo-700",
};

export default async function UsuariosPage() {
  const admin = await requireRole(["ADMIN"]);
  const branding = await getBranding();

  const usuarios = await prisma.usuario.findMany({
    orderBy: [{ activo: "desc" }, { rol: "asc" }, { nombre: "asc" }],
    select: {
      id: true,
      nombre: true,
      username: true,
      email: true,
      telefono: true,
      rol: true,
      activo: true,
      ultimoAcceso: true,
    },
  });

  const formatoAcceso = new Intl.DateTimeFormat("es-MX", {
    timeZone: branding.zonaHoraria,
    dateStyle: "medium",
    timeStyle: "short",
  });

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-[0.18em] text-rojo-600 uppercase">
            Configuración
          </p>
          <h1 className="mt-1 flex items-center gap-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <KeyRound className="size-6 text-rojo-600" aria-hidden="true" />
            Usuarios y contraseñas
          </h1>
          <p className="mt-1 max-w-2xl text-sm font-semibold text-marino/65">
            Restablece la contraseña de cualquier cuenta interna. Cada usuario
            también puede cambiar la suya desde “Cambiar mi contraseña”.
          </p>
        </div>

        <Link
          href="/admin/cuenta"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-marino/10 bg-white px-4 py-2.5 text-xs font-extrabold text-marino transition hover:bg-arena"
        >
          <ShieldCheck className="size-4" aria-hidden="true" />
          Cambiar mi contraseña
        </Link>
      </div>

      <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-[11px] font-semibold text-amber-900">
        Cada usuario puede entrar con su nombre de usuario o con su correo, si
        tiene. La contraseña se guarda cifrada y no se puede consultar. La nueva
        contraseña debe tener al menos 8 caracteres e incluir una letra y un
        número.
      </p>

      <div className="space-y-3">
        {usuarios.map((usuario) => {
          const esPropio = usuario.id === admin.id;

          return (
            <article
              key={usuario.id}
              className="rounded-2xl border border-marino/8 bg-white p-4 shadow-sm sm:p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marino text-[11px] font-extrabold text-white">
                    {usuario.nombre
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((parte) => parte[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold">
                      {usuario.nombre}
                      {esPropio && (
                        <span className="ml-2 rounded-full bg-arena px-2 py-0.5 text-[9px] font-extrabold text-marino/60">
                          Tu cuenta
                        </span>
                      )}
                    </p>
                    <p className="truncate text-xs font-semibold text-marino/60">
                      @{usuario.username}
                      {usuario.email ? ` · ${usuario.email}` : " · Sin correo"}
                    </p>
                    <p className="text-[10px] font-semibold text-marino/50">
                      {usuario.telefono ?? "Sin teléfono"} ·{" "}
                      {usuario.ultimoAcceso
                        ? `Último acceso: ${formatoAcceso.format(
                            usuario.ultimoAcceso,
                          )}`
                        : "Sin accesos registrados"}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
                      ROL_CLASE[usuario.rol] ?? "bg-arena text-marino/60"
                    }`}
                  >
                    {ROL_LABEL[usuario.rol] ?? usuario.rol}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[9px] font-extrabold ${
                      usuario.activo
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-gray-100 text-gray-500"
                    }`}
                  >
                    {usuario.activo ? (
                      <UserCheck className="size-3" aria-hidden="true" />
                    ) : (
                      <UserX className="size-3" aria-hidden="true" />
                    )}
                    {usuario.activo ? "Activo" : "Inactivo"}
                  </span>
                </div>
              </div>

              <div className="mt-4 border-t border-marino/5 pt-3">
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
                  Datos de acceso
                </p>
                <EditAccessForm
                  usuarioId={usuario.id}
                  username={usuario.username}
                  email={usuario.email}
                />
              </div>

              <div className="mt-4 border-t border-marino/5 pt-3">
                <p className="text-[10px] font-extrabold tracking-[0.1em] text-marino/55 uppercase">
                  Restablecer contraseña
                </p>
                <ResetPasswordForm
                  usuarioId={usuario.id}
                  nombre={usuario.nombre}
                />
              </div>
            </article>
          );
        })}

        {usuarios.length === 0 && (
          <div className="rounded-2xl border border-dashed border-marino/15 bg-white px-5 py-12 text-center">
            <Users className="mx-auto size-8 text-marino/25" aria-hidden="true" />
            <p className="mt-3 text-sm font-extrabold">No hay usuarios</p>
          </div>
        )}
      </div>
    </div>
  );
}
