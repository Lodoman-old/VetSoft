import { cache } from "react";
import { prisma } from "@/lib/prisma";

export type HorarioDia = {
  diaSemana: number;
  abre: string;
  cierra: string;
  cerrado: boolean;
};

export type BannerHome = {
  id: number;
  titulo: string;
  subtitulo: string | null;
  imagenUrl: string;
  enlace: string | null;
  textoBoton: string | null;
};

export type Branding = {
  nombreComercial: string;
  eslogan: string | null;
  descripcion: string | null;
  razonSocial: string | null;
  rfc: string | null;
  logoUrl: string | null;
  faviconUrl: string | null;
  telefono: string | null;
  telefonoWhatsapp: string;
  email: string | null;
  soporteNombre: string | null;
  soporteWhatsapp: string | null;
  soporteEmail: string | null;
  soporteHorario: string | null;
  sitioWeb: string | null;
  direccion: string | null;
  colonia: string | null;
  ciudad: string | null;
  estado: string | null;
  codigoPostal: string | null;
  zonaHoraria: string;
  moneda: string;
  leyendaTicket: string | null;
  horarios: HorarioDia[];
  banners: BannerHome[];
};

/**
 * Valores de respaldo si PostgreSQL no está disponible.
 * La fuente de verdad siempre es ConfiguracionNegocio (id = 1).
 */
export const FALLBACK_BRANDING: Branding = {
  nombreComercial: "VetSoft Grooming",
  eslogan: "Estética canina & Pet Shop",
  descripcion:
    "Estética canina, alimentos y todo lo que necesita tu mascota en un solo lugar.",
  razonSocial: null,
  rfc: null,
  logoUrl: null,
  faviconUrl: null,
  telefono: null,
  telefonoWhatsapp: "+5215512345678",
  email: null,
  soporteNombre: null,
  soporteWhatsapp: null,
  soporteEmail: null,
  soporteHorario: null,
  sitioWeb: null,
  direccion: null,
  colonia: null,
  ciudad: null,
  estado: null,
  codigoPostal: null,
  zonaHoraria: "America/Mexico_City",
  moneda: "MXN",
  leyendaTicket: null,
  horarios: [
    { diaSemana: 0, abre: "10:00", cierra: "16:00", cerrado: false },
    { diaSemana: 1, abre: "09:00", cierra: "19:00", cerrado: false },
    { diaSemana: 2, abre: "09:00", cierra: "19:00", cerrado: false },
    { diaSemana: 3, abre: "09:00", cierra: "19:00", cerrado: false },
    { diaSemana: 4, abre: "09:00", cierra: "19:00", cerrado: false },
    { diaSemana: 5, abre: "09:00", cierra: "19:00", cerrado: false },
    { diaSemana: 6, abre: "09:00", cierra: "19:00", cerrado: false },
  ],
  banners: [],
};

/**
 * Lee la identidad del negocio una sola vez por request.
 * `cache` de React deduplica la consulta entre layout, metadata y página.
 */
export const getBranding = cache(async (): Promise<Branding> => {
  try {
    const config = await prisma.configuracionNegocio.findUnique({
      where: { id: 1 },
      include: {
        horarios: { orderBy: { diaSemana: "asc" } },
        banners: {
          where: { activo: true },
          orderBy: { orden: "asc" },
        },
      },
    });

    if (!config) {
      return FALLBACK_BRANDING;
    }

    return {
      nombreComercial: config.nombreComercial,
      eslogan: config.eslogan,
      descripcion: config.descripcion,
      razonSocial: config.razonSocial,
      rfc: config.rfc,
      logoUrl: config.logoUrl,
      faviconUrl: config.faviconUrl,
      telefono: config.telefono,
      telefonoWhatsapp: config.telefonoWhatsapp,
      email: config.email,
      soporteNombre: config.soporteNombre,
      soporteWhatsapp: config.soporteWhatsapp,
      soporteEmail: config.soporteEmail,
      soporteHorario: config.soporteHorario,
      sitioWeb: config.sitioWeb,
      direccion: config.direccion,
      colonia: config.colonia,
      ciudad: config.ciudad,
      estado: config.estado,
      codigoPostal: config.codigoPostal,
      zonaHoraria: config.zonaHoraria,
      moneda: config.moneda,
      leyendaTicket: config.leyendaTicket,
      horarios: config.horarios.map((horario) => ({
        diaSemana: horario.diaSemana,
        abre: horario.abre,
        cierra: horario.cierra,
        cerrado: horario.cerrado,
      })),
      banners: config.banners.map((banner) => ({
        id: banner.id,
        titulo: banner.titulo,
        subtitulo: banner.subtitulo,
        imagenUrl: banner.imagenUrl,
        enlace: banner.enlace,
        textoBoton: banner.textoBoton,
      })),
    };
  } catch (error) {
    console.error(
      "[branding] No se pudo leer ConfiguracionNegocio; se usan valores de respaldo.",
      error,
    );
    return FALLBACK_BRANDING;
  }
});
