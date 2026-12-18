import "dotenv/config";

import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";

import { PrismaClient } from "../src/generated/prisma/client";
import type {
  CategoriaServicio,
  Especie,
  TamanoMascota,
} from "../src/generated/prisma/enums";
import {
  normalizarUsername,
  validarUsername,
} from "../src/lib/username";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL no está definida.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg(connectionString),
});

const SEED_DEMO_DATA = process.env.SEED_DEMO_DATA === "true";

const HORARIOS = [
  { diaSemana: 0, abre: "10:00", cierra: "16:00", cerrado: false },
  { diaSemana: 1, abre: "09:00", cierra: "19:00", cerrado: false },
  { diaSemana: 2, abre: "09:00", cierra: "19:00", cerrado: false },
  { diaSemana: 3, abre: "09:00", cierra: "19:00", cerrado: false },
  { diaSemana: 4, abre: "09:00", cierra: "19:00", cerrado: false },
  { diaSemana: 5, abre: "09:00", cierra: "19:00", cerrado: false },
  { diaSemana: 6, abre: "09:00", cierra: "19:00", cerrado: false },
];

type SeedServicio = {
  slug: string;
  nombre: string;
  descripcion: string;
  categoria: CategoriaServicio;
  especies?: Especie[];
  precioBase: number;
  duracionMinutos: number;
  precios: {
    tamano: TamanoMascota;
    precio: number;
    duracion: number;
  }[];
};

const SERVICIOS: SeedServicio[] = [
  {
    slug: "bano-corte-completo",
    nombre: "Baño y corte completo",
    descripcion:
      "Baño con shampoo hipoalergénico, secado, corte de raza o higiénico, uñas y limpieza de oídos.",
    categoria: "GROOMING",
    precioBase: 250,
    duracionMinutos: 60,
    precios: [
      { tamano: "CHICO", precio: 250, duracion: 60 },
      { tamano: "MEDIANO", precio: 350, duracion: 90 },
      { tamano: "GRANDE", precio: 450, duracion: 120 },
      { tamano: "GIGANTE", precio: 600, duracion: 150 },
    ],
  },
  {
    slug: "bano-secado",
    nombre: "Baño y secado",
    descripcion:
      "Baño relajante, secado profesional y cepillado para mantener el pelaje limpio y sano.",
    categoria: "GROOMING",
    precioBase: 180,
    duracionMinutos: 45,
    precios: [
      { tamano: "CHICO", precio: 180, duracion: 45 },
      { tamano: "MEDIANO", precio: 250, duracion: 60 },
      { tamano: "GRANDE", precio: 320, duracion: 75 },
      { tamano: "GIGANTE", precio: 420, duracion: 90 },
    ],
  },
  {
    slug: "spa-relajante",
    nombre: "Spa relajante",
    descripcion:
      "Baño de burbujas, masaje, hidratación de almohadillas y perfume suave.",
    categoria: "ESTETICA",
    precioBase: 400,
    duracionMinutos: 120,
    precios: [
      { tamano: "CHICO", precio: 400, duracion: 120 },
      { tamano: "MEDIANO", precio: 550, duracion: 120 },
      { tamano: "GRANDE", precio: 700, duracion: 150 },
      { tamano: "GIGANTE", precio: 900, duracion: 180 },
    ],
  },
  {
    slug: "deslanado",
    nombre: "Deslanado",
    descripcion:
      "Remoción de pelo muerto para reducir la caída y evitar nudos, con cepillado profundo.",
    categoria: "EXTRA",
    precioBase: 150,
    duracionMinutos: 30,
    precios: [
      { tamano: "CHICO", precio: 150, duracion: 30 },
      { tamano: "MEDIANO", precio: 200, duracion: 40 },
      { tamano: "GRANDE", precio: 250, duracion: 50 },
      { tamano: "GIGANTE", precio: 300, duracion: 60 },
    ],
  },
  {
    slug: "corte-unas",
    nombre: "Corte de uñas",
    descripcion:
      "Corte y limado de uñas con revisión visual de las almohadillas.",
    categoria: "EXTRA",
    precioBase: 80,
    duracionMinutos: 15,
    precios: [
      { tamano: "CHICO", precio: 80, duracion: 15 },
      { tamano: "MEDIANO", precio: 80, duracion: 15 },
      { tamano: "GRANDE", precio: 100, duracion: 15 },
      { tamano: "GIGANTE", precio: 120, duracion: 20 },
    ],
  },
  {
    slug: "limpieza-oidos",
    nombre: "Limpieza de oídos",
    descripcion:
      "Limpieza externa y secado del canal auditivo para prevenir infecciones.",
    categoria: "EXTRA",
    precioBase: 60,
    duracionMinutos: 15,
    precios: [
      { tamano: "CHICO", precio: 60, duracion: 15 },
      { tamano: "MEDIANO", precio: 60, duracion: 15 },
      { tamano: "GRANDE", precio: 80, duracion: 15 },
      { tamano: "GIGANTE", precio: 100, duracion: 20 },
    ],
  },
  {
    slug: "bano-gato",
    nombre: "Baño para gato",
    descripcion:
      "Baño con manejo felino de bajo estrés, secado y cepillado suave.",
    categoria: "GROOMING",
    especies: ["GATO"],
    precioBase: 300,
    duracionMinutos: 60,
    precios: [
      { tamano: "CHICO", precio: 300, duracion: 60 },
      { tamano: "MEDIANO", precio: 350, duracion: 75 },
      { tamano: "GRANDE", precio: 400, duracion: 90 },
      { tamano: "GIGANTE", precio: 450, duracion: 90 },
    ],
  },
  {
    slug: "bano-medicado",
    nombre: "Baño medicado",
    descripcion:
      "Baño con shampoo medicado para piel sensible, dermatitis o indicación veterinaria. Incluye secado.",
    categoria: "ESTETICA",
    precioBase: 350,
    duracionMinutos: 60,
    precios: [
      { tamano: "CHICO", precio: 350, duracion: 60 },
      { tamano: "MEDIANO", precio: 450, duracion: 75 },
      { tamano: "GRANDE", precio: 550, duracion: 90 },
      { tamano: "GIGANTE", precio: 650, duracion: 120 },
    ],
  },
  {
    slug: "bano-cachorro",
    nombre: "Baño de cachorro",
    descripcion:
      "Primer baño con productos suaves, secado a baja temperatura y refuerzo positivo.",
    categoria: "GROOMING",
    precioBase: 200,
    duracionMinutos: 30,
    precios: [
      { tamano: "CHICO", precio: 200, duracion: 30 },
      { tamano: "MEDIANO", precio: 250, duracion: 40 },
      { tamano: "GRANDE", precio: 300, duracion: 50 },
      { tamano: "GIGANTE", precio: 350, duracion: 60 },
    ],
  },
];

const CATEGORIAS_PRODUCTO = [
  { slug: "alimentos", nombre: "Alimentos" },
  { slug: "juguetes", nombre: "Juguetes" },
  { slug: "accesorios", nombre: "Accesorios" },
  { slug: "higiene", nombre: "Higiene y cuidado" },
];

type SeedProducto = {
  sku: string;
  codigoBarras: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  precioVenta: number;
  costo: number;
  stock: number;
  stockMinimo: number;
  imagenUrl?: string;
};

const PRODUCTOS: SeedProducto[] = [
  {
    sku: "ALI-001",
    codigoBarras: "7501000000011",
    nombre: "Alimento premium adulto 10 kg",
    descripcion: "Croquetas balanceadas para perro adulto de raza mediana.",
    categoria: "alimentos",
    precioVenta: 890,
    costo: 620,
    stock: 12,
    stockMinimo: 3,
  },
  {
    sku: "ALI-002",
    codigoBarras: "7501000000028",
    nombre: "Alimento para cachorro 4 kg",
    descripcion: "Fórmula rica en proteína para cachorros en crecimiento.",
    categoria: "alimentos",
    precioVenta: 480,
    costo: 330,
    stock: 8,
    stockMinimo: 3,
  },
  {
    sku: "ALI-003",
    codigoBarras: "7501000000035",
    nombre: "Croquetas para gato 3 kg",
    descripcion: "Alimento completo con taurina para gatos adultos.",
    categoria: "alimentos",
    precioVenta: 360,
    costo: 240,
    stock: 10,
    stockMinimo: 3,
  },
  {
    sku: "JUG-001",
    codigoBarras: "7501000000042",
    nombre: "Juguete Kong clásico",
    descripcion: "Juguete resistente de caucho para perros mordedores.",
    categoria: "juguetes",
    precioVenta: 220,
    costo: 130,
    stock: 15,
    stockMinimo: 4,
  },
  {
    sku: "JUG-002",
    codigoBarras: "7501000000059",
    nombre: "Pelota interactiva",
    descripcion: "Pelota dispensadora de premios para juego mental.",
    categoria: "juguetes",
    precioVenta: 150,
    costo: 80,
    stock: 20,
    stockMinimo: 5,
  },
  {
    sku: "ACC-001",
    codigoBarras: "7501000000066",
    nombre: "Collar ajustable",
    descripcion: "Collar acolchado con hebilla metálica, talla M.",
    categoria: "accesorios",
    precioVenta: 180,
    costo: 95,
    stock: 6,
    stockMinimo: 4,
  },
  {
    sku: "HIG-001",
    codigoBarras: "7501000000073",
    nombre: "Shampoo hipoalergénico 500 ml",
    descripcion: "Fórmula suave sin fragancia para piel sensible.",
    categoria: "higiene",
    precioVenta: 190,
    costo: 110,
    stock: 9,
    stockMinimo: 4,
  },
  {
    sku: "HIG-002",
    codigoBarras: "7501000000080",
    nombre: "Cepillo deslanador",
    descripcion: "Cepillo de acero inoxidable para pelo largo y doble capa.",
    categoria: "higiene",
    precioVenta: 240,
    costo: 140,
    stock: 5,
    stockMinimo: 3,
  },
  {
    sku: "HIG-003",
    codigoBarras: "7501000000097",
    nombre: "Arena aglomerante 10 kg",
    descripcion: "Arena de rápida absorción y control de olores.",
    categoria: "higiene",
    precioVenta: 210,
    costo: 150,
    stock: 7,
    stockMinimo: 4,
  },
  {
    sku: "ALI-004",
    codigoBarras: "7501000000103",
    nombre: "Snacks dentales 200 g",
    descripcion: "Premios masticables para limpieza dental diaria.",
    categoria: "alimentos",
    precioVenta: 120,
    costo: 70,
    stock: 18,
    stockMinimo: 5,
  },
  {
    sku: "JUG-003",
    codigoBarras: "7501000000110",
    nombre: "Cuerda trenzada",
    descripcion: "Juguete de algodón resistente para jalar y morder.",
    categoria: "juguetes",
    precioVenta: 130,
    costo: 60,
    stock: 14,
    stockMinimo: 4,
  },
  {
    sku: "ACC-002",
    codigoBarras: "7501000000127",
    nombre: "Cama acolchada talla M",
    descripcion: "Cama suave y lavable con base antideslizante.",
    categoria: "accesorios",
    precioVenta: 550,
    costo: 360,
    stock: 4,
    stockMinimo: 2,
  },
  {
    sku: "HIG-004",
    codigoBarras: "7501000000134",
    nombre: "Toallitas húmedas 80 pzas",
    descripcion: "Toallitas suaves para limpieza diaria de patas y pelaje.",
    categoria: "higiene",
    precioVenta: 95,
    costo: 50,
    stock: 12,
    stockMinimo: 5,
  },
];

async function seedConfiguracion() {
  const existente = await prisma.configuracionNegocio.findUnique({
    where: { id: 1 },
  });

  if (!existente) {
    await prisma.configuracionNegocio.create({
      data: {
        id: 1,
        nombreComercial: "VetSoft Grooming",
        eslogan: "Estética canina & Pet Shop",
        descripcion:
          "Estética canina, alimentos y todo lo que necesita tu mascota en un solo lugar. Agenda en línea y pago al recoger.",
        telefonoWhatsapp: "+5215512345678",
        telefono: "+525512345678",
        email: "hola@vetsoft.mx",
        direccion: "Av. Reforma 123",
        colonia: "Col. Centro",
        ciudad: "Ciudad de México",
        estado: "CDMX",
        codigoPostal: "06000",
        pais: "México",
        moneda: "MXN",
        zonaHoraria: "America/Mexico_City",
        leyendaTicket:
          "¡Gracias por consentir a tu mejor amigo! Los precios están expresados en MXN.",
        capacidadSimultanea: 2,
        duracionBloqueMinutos: 30,
        anticipacionMinimaMinutos: 60,
        diasMaximosReserva: 60,
        pushActivo: true,
        horasRecordatorioPush: [24, 2],
        whatsappRecordatorioActivo: true,
      },
    });
    console.log("✔ Configuración del negocio creada");
  } else {
    console.log("→ Configuración existente (no se sobrescribe)");
  }

  await prisma.horarioAtencion.createMany({
    data: HORARIOS.map((horario) => ({ ...horario, configuracionId: 1 })),
    skipDuplicates: true,
  });
}

async function seedUsuarios() {
  const adminUsername = normalizarUsername(
    process.env.ADMIN_USERNAME?.trim() || "admin",
  );
  const adminEmailRaw = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const adminEmail =
    adminEmailRaw ||
    (process.env.NODE_ENV === "production" ? null : "admin@vetsoft.mx");
  const adminPassword = process.env.ADMIN_PASSWORD || "Admin123!";
  const adminNombre = process.env.ADMIN_NOMBRE?.trim() || "Administrador";

  const errorUsername = validarUsername(adminUsername);
  if (errorUsername) {
    throw new Error(`ADMIN_USERNAME inválido: ${errorUsername}`);
  }

  if (adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    throw new Error("ADMIN_EMAIL no es un correo válido.");
  }

  if (
    process.env.NODE_ENV === "production" &&
    (!process.env.ADMIN_USERNAME ||
      !process.env.ADMIN_PASSWORD ||
      adminPassword === "Admin123!")
  ) {
    throw new Error(
      "Define ADMIN_USERNAME y ADMIN_PASSWORD (distinta de Admin123!) en .env.production antes de ejecutar el seed. ADMIN_EMAIL es opcional.",
    );
  }

  const usuarios = [
    {
      nombre: adminNombre,
      username: adminUsername,
      email: adminEmail,
      rol: "ADMIN" as const,
      password: adminPassword,
    },
    ...(SEED_DEMO_DATA
      ? [
          {
            nombre: "Groomer Demo",
            username: "groomer",
            email: "groomer@vetsoft.mx",
            rol: "GROOMER" as const,
            password: "Groomer123!",
          },
          {
            nombre: "Ana Groomer",
            username: "ana",
            email: "ana@vetsoft.mx",
            rol: "GROOMER" as const,
            password: "Groomer123!",
          },
          {
            nombre: "Cajero Demo",
            username: "caja",
            email: "caja@vetsoft.mx",
            rol: "CASHIER" as const,
            password: "Caja123!",
          },
        ]
      : []),
  ];

  for (const usuario of usuarios) {
    const passwordHash = await hash(usuario.password, 10);

    await prisma.usuario.upsert({
      where: { username: usuario.username },
      update: {
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
        activo: true,
      },
      create: {
        nombre: usuario.nombre,
        username: usuario.username,
        email: usuario.email,
        rol: usuario.rol,
        passwordHash,
        activo: true,
      },
    });
  }

  console.log(
    `✔ Usuario administrador: @${adminUsername}${
      adminEmail ? ` / ${adminEmail}` : " (sin correo)"
    }`,
  );
  if (SEED_DEMO_DATA) {
    console.log("✔ Usuarios demo creados: @groomer, @ana, @caja");
  }
}

async function seedHorariosGroomers() {
  const groomers = await prisma.usuario.findMany({
    where: { rol: "GROOMER" },
    select: { id: true, email: true },
  });

  for (const groomer of groomers) {
    const esAna = groomer.email === "ana@vetsoft.mx";
    const horarios = Array.from({ length: 7 }, (_, diaSemana) => ({
      groomerId: groomer.id,
      diaSemana,
      abre: esAna ? "10:00" : diaSemana === 0 ? "10:00" : "09:00",
      cierra: esAna ? "18:00" : diaSemana === 0 ? "16:00" : "19:00",
      cerrado: esAna
        ? diaSemana === 0 || diaSemana === 1
        : false,
    }));

    await prisma.horarioGroomer.createMany({
      data: horarios,
      skipDuplicates: true,
    });
  }

  console.log("✔ Horarios de groomers listos");
}

async function seedServicios() {
  for (const servicio of SERVICIOS) {
    const guardado = await prisma.servicio.upsert({
      where: { slug: servicio.slug },
      update: {},
      create: {
        nombre: servicio.nombre,
        slug: servicio.slug,
        descripcion: servicio.descripcion,
        categoria: servicio.categoria,
        precioBase: servicio.precioBase,
        duracionMinutos: servicio.duracionMinutos,
        especies: servicio.especies ?? ["PERRO"],
        activo: true,
      },
    });

    await prisma.servicioPrecioTamano.createMany({
      data: servicio.precios.map((precio) => ({
        servicioId: guardado.id,
        tamano: precio.tamano,
        precio: precio.precio,
        duracionMinutos: precio.duracion,
      })),
      skipDuplicates: true,
    });
  }

  console.log("✔ Catálogo de servicios listo");
}

async function seedProductos() {
  const categorias = new Map<string, number>();

  for (const categoria of CATEGORIAS_PRODUCTO) {
    const guardada = await prisma.categoriaProducto.upsert({
      where: { slug: categoria.slug },
      update: {},
      create: { nombre: categoria.nombre, slug: categoria.slug },
    });
    categorias.set(categoria.slug, guardada.id);
  }

  for (const producto of PRODUCTOS) {
    await prisma.producto.upsert({
      where: { sku: producto.sku },
      update: {},
      create: {
        sku: producto.sku,
        codigoBarras: producto.codigoBarras,
        nombre: producto.nombre,
        descripcion: producto.descripcion,
        categoriaId: categorias.get(producto.categoria),
        precioVenta: producto.precioVenta,
        costo: producto.costo,
        stock: producto.stock,
        stockMinimo: producto.stockMinimo,
        unidad: "pieza",
        activo: true,
      },
    });
  }

  console.log("✔ Catálogo de productos listo");
}

/**
 * Devuelve un instante UTC para una hora local de CDMX.
 * México eliminó el horario de verano en 2022: UTC-6 todo el año.
 */
function fechaMexico(
  dayOffset: number,
  hour: number,
  minute: number = 0,
): Date {
  const hoy = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Mexico_City",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [year, month, day] = hoy.split("-").map(Number);
  return new Date(
    Date.UTC(year, month - 1, day + dayOffset, hour + 6, minute),
  );
}

function sumarMinutos(fecha: Date, minutos: number): Date {
  return new Date(fecha.getTime() + minutos * 60_000);
}

async function seedDemo() {
  const citasExistentes = await prisma.cita.count();

  if (citasExistentes > 0) {
    console.log("→ Ya existen citas; no se genera demo adicional");
    return;
  }

  const groomer = await prisma.usuario.findUnique({
    where: { email: "groomer@vetsoft.mx" },
  });

  if (!groomer) {
    console.warn("No se encontró el groomer demo; se omite la agenda demo");
    return;
  }

  const clienteMaria = await prisma.cliente.upsert({
    where: { telefonoWhatsapp: "+5215511111111" },
    update: {},
    create: {
      nombre: "María",
      apellidos: "López",
      telefonoWhatsapp: "+5215511111111",
      email: "maria@example.com",
      aceptaPromociones: true,
    },
  });

  const clienteCarlos = await prisma.cliente.upsert({
    where: { telefonoWhatsapp: "+5215522222222" },
    update: {},
    create: {
      nombre: "Carlos",
      apellidos: "Ramírez",
      telefonoWhatsapp: "+5215522222222",
    },
  });

  const clienteAna = await prisma.cliente.upsert({
    where: { telefonoWhatsapp: "+5215533333333" },
    update: {},
    create: {
      nombre: "Ana",
      apellidos: "Torres",
      telefonoWhatsapp: "+5215533333333",
    },
  });

  async function obtenerMascota(
    clienteId: string,
    nombre: string,
    data: {
      especie: Especie;
      raza: string;
      tamano: TamanoMascota;
      sexo: "MACHO" | "HEMBRA";
      alergias?: string;
      agresivo?: boolean;
      notasGrooming?: string;
    },
  ) {
    const existente = await prisma.mascota.findFirst({
      where: { clienteId, nombre },
    });

    if (existente) return existente;

    return prisma.mascota.create({
      data: {
        clienteId,
        nombre,
        especie: data.especie,
        raza: data.raza,
        tamano: data.tamano,
        sexo: data.sexo,
        alergias: data.alergias,
        agresivo: data.agresivo ?? false,
        notasGrooming: data.notasGrooming,
      },
    });
  }

  const luna = await obtenerMascota(clienteMaria.id, "Luna", {
    especie: "PERRO",
    raza: "Golden Retriever",
    tamano: "MEDIANO",
    sexo: "HEMBRA",
    alergias: "Shampoo con fragancia",
    notasGrooming: "Se pone nerviosa con la secadora.",
  });

  const max = await obtenerMascota(clienteCarlos.id, "Max", {
    especie: "PERRO",
    raza: "Pastor Alemán",
    tamano: "GRANDE",
    sexo: "MACHO",
    agresivo: true,
    notasGrooming: "Usar bozal durante el secado. Requiere manejo tranquilo.",
  });

  const kira = await obtenerMascota(clienteAna.id, "Kira", {
    especie: "GATO",
    raza: "Doméstico de pelo corto",
    tamano: "CHICO",
    sexo: "HEMBRA",
  });

  const [corteCompleto, banoSecado, banoGato] = await Promise.all([
    prisma.servicio.findUnique({
      where: { slug: "bano-corte-completo" },
      include: { precios: true },
    }),
    prisma.servicio.findUnique({
      where: { slug: "bano-secado" },
      include: { precios: true },
    }),
    prisma.servicio.findUnique({
      where: { slug: "bano-gato" },
      include: { precios: true },
    }),
  ]);

  if (!corteCompleto || !banoSecado || !banoGato) {
    console.warn("Faltan servicios para la agenda demo");
    return;
  }

  const citas = [
    {
      folio: "DEMO-0001",
      clienteId: clienteMaria.id,
      mascotaId: luna.id,
      servicio: corteCompleto,
      tamano: "MEDIANO" as const,
      fecha: fechaMexico(1, 10, 0),
      notas:
        "Alergia a shampoo con fragancia. Usar producto hipoalergénico.",
    },
    {
      folio: "DEMO-0002",
      clienteId: clienteCarlos.id,
      mascotaId: max.id,
      servicio: banoSecado,
      tamano: "GRANDE" as const,
      fecha: fechaMexico(1, 12, 30),
      notas: "Mascota reactiva: manejo con bozal y pausas.",
    },
    {
      folio: "DEMO-0003",
      clienteId: clienteAna.id,
      mascotaId: kira.id,
      servicio: banoGato,
      tamano: "CHICO" as const,
      fecha: fechaMexico(1, 16, 0),
      notas: "Manejo felino de bajo estrés.",
    },
  ];

  for (const cita of citas) {
    const precio =
      cita.servicio.precios.find((p) => p.tamano === cita.tamano)?.precio ??
      cita.servicio.precioBase;
    const duracion =
      cita.servicio.precios.find((p) => p.tamano === cita.tamano)
        ?.duracionMinutos ?? cita.servicio.duracionMinutos;

    await prisma.cita.create({
      data: {
        folio: cita.folio,
        clienteId: cita.clienteId,
        mascotaId: cita.mascotaId,
        groomerId: groomer.id,
        fechaHoraInicio: cita.fecha,
        fechaHoraFin: sumarMinutos(cita.fecha, duracion),
        estado: "AGENDADA",
        origen: "ADMIN",
        notasCliente: cita.notas,
        notasInternas: cita.notas,
        totalEstimado: precio,
        servicios: {
          create: [
            {
              servicioId: cita.servicio.id,
              precio,
              duracionMinutos: duracion,
            },
          ],
        },
      },
    });
  }

  console.log("✔ Clientes, mascotas y citas demo listos");
}

async function main() {
  console.log("🌱 Iniciando seed de VetSoft...");

  await seedConfiguracion();
  await seedUsuarios();
  await seedHorariosGroomers();
  await seedServicios();
  await seedProductos();

  if (SEED_DEMO_DATA) {
    await seedDemo();
  } else {
    console.log("→ SEED_DEMO_DATA=false: sin clientes ni citas de ejemplo");
  }

  const [servicios, productos, usuarios] = await Promise.all([
    prisma.servicio.count(),
    prisma.producto.count(),
    prisma.usuario.count(),
  ]);

  console.log("");
  console.log("✅ Seed completado");
  console.log(`   Servicios: ${servicios}`);
  console.log(`   Productos: ${productos}`);
  console.log(`   Usuarios: ${usuarios}`);
  console.log("");
  console.log(
    `Administrador: @${normalizarUsername(
      process.env.ADMIN_USERNAME?.trim() || "admin",
    )}${
      process.env.ADMIN_EMAIL?.trim()
        ? ` / ${process.env.ADMIN_EMAIL.trim().toLowerCase()}`
        : " (sin correo)"
    }`,
  );
  if (SEED_DEMO_DATA) {
    console.log("Credenciales demo:");
    console.log("   @groomer / groomer@vetsoft.mx / Groomer123!");
    console.log("   @ana / ana@vetsoft.mx / Groomer123!");
    console.log("   @caja / caja@vetsoft.mx / Caja123!");
  }
  console.log("   ⚠️ Cambia la contraseña del administrador antes de producción.");
}

main()
  .catch((error) => {
    console.error("❌ Error en el seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
