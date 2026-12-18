import type { RolUsuario } from "@/generated/prisma/enums";

export type ManualRol = "cliente" | "cajero" | "groomer" | "admin";

export type ManualSeccion = {
  titulo: string;
  descripcion?: string;
  pasos: string[];
  nota?: string;
};

export type Manual = {
  id: ManualRol;
  titulo: string;
  resumen: string;
  intro: string;
  secciones: ManualSeccion[];
};

export const MANUAL_ROL_LABEL: Record<ManualRol, string> = {
  cliente: "Cliente",
  cajero: "Cajero",
  groomer: "Groomer",
  admin: "Administrador",
};

export const MANUAL_ROL_DESCRIPCION: Record<ManualRol, string> = {
  cliente: "Agendar, comprar y dar seguimiento a tus pedidos.",
  cajero: "Cobros, caja, pedidos web y devoluciones.",
  groomer: "Agenda del día, citas y horario de comida.",
  admin: "Catálogo, equipo, reportes, integraciones y respaldos.",
};

/**
 * Manuales disponibles según el rol de la sesión.
 *
 * - Un cliente público (sin sesión) ve el manual de cliente.
 * - El administrador ve todos.
 * - Cada rol interno ve únicamente su manual.
 */
export function manualesParaRol(rol: RolUsuario | null): ManualRol[] {
  if (!rol) return ["cliente"];

  if (rol === "ADMIN") {
    return ["admin", "cajero", "groomer", "cliente"];
  }

  if (rol === "CASHIER") return ["cajero"];
  if (rol === "GROOMER") return ["groomer"];

  return ["cliente"];
}

export function esManualRol(valor: string): valor is ManualRol {
  return valor in MANUALES;
}

export const MANUALES: Record<ManualRol, Manual> = {
  cliente: {
    id: "cliente",
    titulo: "Manual del cliente",
    resumen: "Todo lo que necesitas para agendar, comprar y revisar tus pedidos.",
    intro:
      "Esta guía te acompaña desde que eliges un servicio hasta que recoges tu pedido. Si algo no coincide con lo que ves en pantalla, pide apoyo al equipo del salón.",
    secciones: [
      {
        titulo: "Agendar una cita",
        descripcion:
          "Puedes reservar en línea sin crear cuenta. Solo necesitas tus datos de contacto y los de tu mascota.",
        pasos: [
          "Entra a la sección Agendar cita desde el menú o el botón principal.",
          "Elige el servicio de estética que necesitas.",
          "Indica el tamaño y la especie de tu mascota para ver el precio correcto.",
          "Selecciona la fecha y uno de los horarios disponibles.",
          "Captura tu nombre, WhatsApp y los datos de tu mascota.",
          "Confirma la cita y guarda el folio que aparece en pantalla.",
        ],
        nota:
          "Solo se muestran horarios realmente libres. Si no ves un horario, significa que ya está ocupado o que el groomer está en su horario de comida.",
      },
      {
        titulo: "Comprar en la tienda",
        descripcion:
          "La tienda en línea muestra alimentos, juguetes y accesorios disponibles.",
        pasos: [
          "Entra a Tienda y agrega los productos al carrito.",
          "Abre el carrito y revisa cantidades y precios.",
          "Elige si recoges en sucursal o si coordinas la entrega con el equipo.",
          "Completa tus datos de contacto y confirma el pedido.",
        ],
        nota:
          "Los precios se muestran en pesos mexicanos. Si un producto aparece agotado, no se puede agregar al carrito.",
      },
      {
        titulo: "Pagar tu pedido",
        descripcion:
          "Puedes pagar en efectivo, por transferencia o directamente en el mostrador.",
        pasos: [
          "Si pagas por transferencia, usa la cuenta que aparece en el checkout.",
          "Sube una foto o captura de tu comprobante cuando la aplicación te lo pida.",
          "Espera a que el equipo valide el pago.",
          "Si el equipo te contacta por WhatsApp, comparte el código de verificación que te indiquen.",
        ],
        nota:
          "No compartas códigos de verificación con nadie más. El equipo solo los usa para confirmar tu pedido.",
      },
      {
        titulo: "Consultar el estado de tu pedido o cita",
        pasos: [
          "Entra a Mi pedido desde el menú.",
          "Busca por folio, por tu número de WhatsApp o por ambos.",
          "Revisa el estado: pendiente de pago, verificado, listo, entregado o cancelado.",
          "Si tu pedido incluye una cita, también verás la fecha, la hora y el groomer asignado.",
        ],
      },
      {
        titulo: "Cancelar o modificar",
        pasos: [
          "Entra a Mi pedido y localiza tu compra o cita.",
          "Usa la opción de cancelar que corresponda.",
          "Confirma con el mismo número de WhatsApp con el que hiciste el pedido.",
          "Si ya pagaste y necesitas un reembolso, contacta al equipo para coordinarlo.",
        ],
        nota:
          "Por seguridad, la cancelación solo se permite desde el WhatsApp registrado en el pedido.",
      },
      {
        titulo: "Recordatorios y avisos",
        pasos: [
          "Activa los avisos del navegador o de la aplicación si quieres recibir recordatorios.",
          "Recibirás un recordatorio aproximadamente 24 horas antes y otro 2 horas antes de tu cita.",
          "Si cambias de teléfono o navegador, vuelve a activar los avisos.",
        ],
      },
      {
        titulo: "Antes de tu cita",
        pasos: [
          "Llega 10 minutos antes de tu horario.",
          "Avisa si tu mascota tiene alergias, lesiones o alguna condición especial.",
          "Si tu mascota es agresiva o se estresa con facilidad, coméntalo al recibirla.",
          "Lleva su correa o transportadora.",
        ],
      },
    ],
  },

  cajero: {
    id: "cajero",
    titulo: "Manual del cajero",
    resumen: "Cobros, caja, pedidos web, verificación y devoluciones.",
    intro:
      "Tu manual cubre el flujo diario de mostrador: abrir caja, cobrar, atender pedidos web, registrar devoluciones y cerrar el turno.",
    secciones: [
      {
        titulo: "Abrir caja",
        descripcion:
          "Abre la caja al inicio de tu turno para que las ventas queden ligadas a tu corte.",
        pasos: [
          "Entra a Caja desde el menú.",
          "Captura el fondo inicial con el que empiezas el turno.",
          "Agrega una nota de apertura si lo necesitas.",
          "Confirma la apertura.",
        ],
        nota:
          "Si no abres caja, el sistema te mostrará el aviso Caja sin abrir en la barra de pendientes.",
      },
      {
        titulo: "Cobrar en el POS",
        pasos: [
          "Entra a POS.",
          "Busca el producto por nombre o SKU, o escanea el código de barras.",
          "Agrega servicios o productos al ticket.",
          "Selecciona al cliente si quieres ligar la venta a su historial.",
          "Elige el método de pago: efectivo, tarjeta o transferencia.",
          "Si el cliente paga con dos métodos, usa el pago dividido.",
          "Presiona Cobrar e imprimir ticket.",
        ],
        nota:
          "El stock se descuenta automáticamente al cobrar. Si un producto no tiene stock, no permite agregarlo.",
      },
      {
        titulo: "Cobrar una cita",
        pasos: [
          "Entra a Agenda y abre la cita del día.",
          "Revisa servicios, productos y notas de la mascota.",
          "Usa la opción de cobrar desde la ficha de la cita.",
          "Confirma el método de pago y termina el cobro.",
          "La cita cambia a cobrada y el ticket queda disponible.",
        ],
      },
      {
        titulo: "Pedidos web y verificación por WhatsApp",
        pasos: [
          "Entra a Pedidos y revisa la sección de solicitudes pendientes.",
          "Abre la solicitud y usa el enlace de WhatsApp para pedir el código al cliente.",
          "Captura el código que el cliente te comparte.",
          "Valida la verificación.",
          "Si el pedido fue por transferencia, revisa el comprobante antes de confirmar.",
          "Confirma el pago y prepara el pedido.",
        ],
        nota:
          "Nunca marques un pedido como pagado sin comprobar el ingreso. Los códigos de verificación son personales del cliente.",
      },
      {
        titulo: "Devoluciones y reembolsos",
        descripcion:
          "Puedes devolver una parte del ticket o el ticket completo.",
        pasos: [
          "Abre el ticket pagado desde el POS.",
          "Para una devolución parcial, selecciona las líneas que se devuelven.",
          "Captura el motivo y el método del reembolso.",
          "Confirma que ya entregaste el dinero al cliente.",
          "Para devolver todo el ticket, usa la sección de reembolso total.",
        ],
        nota:
          "La devolución parcial restaura el stock de los productos devueltos y genera una nota de crédito. Si ya no queda ningún servicio, la cita se cancela.",
      },
      {
        titulo: "Cerrar caja",
        pasos: [
          "Entra a Caja al terminar el turno.",
          "Revisa los totales por método de pago.",
          "Captura el efectivo contado.",
          "Agrega notas de cierre si hay diferencias.",
          "Confirma el cierre.",
        ],
        nota:
          "El sistema compara el efectivo esperado contra el contado y guarda la diferencia en el historial del corte.",
      },
      {
        titulo: "Buenas prácticas",
        pasos: [
          "No compartas tu usuario ni tu contraseña.",
          "Si necesitas cambiarla, entra a Cambiar mi contraseña en el menú.",
          "Verifica el nombre del cliente antes de ligar una venta.",
          "Revisa la barra de pendientes al iniciar y al terminar el turno.",
          "Reporta cualquier diferencia de caja de inmediato.",
        ],
      },
    ],
  },

  groomer: {
    id: "groomer",
    titulo: "Manual del groomer",
    resumen: "Tu agenda, tus citas, estados y horario de comida.",
    intro:
      "Esta guía explica cómo consultar tu agenda, abrir tus citas, actualizar el estado del servicio y respetar tu horario de comida.",
    secciones: [
      {
        titulo: "Consultar tu agenda",
        pasos: [
          "Entra a Agenda desde el menú.",
          "Filtra por día o por groomer.",
          "Revisa tus citas ordenadas por hora.",
          "Cada cita muestra el cliente, la mascota y el servicio.",
        ],
        nota:
          "Si tu día aparece como Día libre, no tienes horario de atención configurado para esa fecha.",
      },
      {
        titulo: "Abrir una cita",
        pasos: [
          "Selecciona la cita en la agenda.",
          "Revisa los datos del cliente y de la mascota.",
          "Lee las notas y alergias antes de comenzar.",
          "Confirma los servicios incluidos y los productos del ticket.",
        ],
        nota:
          "Si detectas una alergia o condición especial, avisa al equipo antes de aplicar cualquier producto.",
      },
      {
        titulo: "Actualizar el estado de la cita",
        pasos: [
          "Abre la cita que estás atendiendo.",
          "Cambia el estado a En proceso al comenzar.",
          "Al terminar, marca la cita como Completada.",
          "Si el cliente no llega, marca No asistió.",
        ],
      },
      {
        titulo: "Check-in y check-out",
        pasos: [
          "Al recibir la mascota, usa Check-in para capturar la firma o una foto.",
          "Escribe el nombre de quien entrega.",
          "Al entregar, usa Check-out con la firma o foto de quien recibe.",
          "La fecha y las evidencias quedan guardadas en la cita.",
        ],
        nota:
          "Puedes firmar con el dedo o el mouse. Si no hay firma, toma una foto de la mascota.",
      },
      {
        titulo: "Reagendar una cita",
        pasos: [
          "Abre la cita y usa la opción de reagendar.",
          "Elige una nueva fecha y un horario disponible.",
          "Confirma el cambio.",
          "El cliente verá la nueva fecha en Mi pedido.",
        ],
        nota:
          "No se permiten horarios que se crucen con tu comida ni con otra cita tuya.",
      },
      {
        titulo: "Tu horario y tu comida",
        pasos: [
          "Tu horario semanal lo configura el administrador.",
          "Si necesitas cambiar tu horario o tu hora de comida, pídelo al administrador.",
          "Durante tu horario de comida no se agendan citas nuevas.",
        ],
        nota:
          "La agenda pública y la creación manual respetan tu bloqueo de comida. Las citas que ya existían no se mueven solas.",
      },
      {
        titulo: "Recordatorios",
        pasos: [
          "Entra a Recordatorios para ver los avisos pendientes.",
          "Revisa las citas próximas de 24 horas y 2 horas.",
          "Si el equipo usa enlaces de WhatsApp, apóyalo con el seguimiento.",
        ],
      },
      {
        titulo: "Buenas prácticas",
        pasos: [
          "Registra en la cita cualquier detalle relevante del servicio.",
          "Mantén actualizado el estado para que mostrador y clientes vean la información correcta.",
          "No compartas tu usuario ni tu contraseña.",
          "Si necesitas cambiarla, entra a Cambiar mi contraseña en el menú.",
        ],
      },
    ],
  },

  admin: {
    id: "admin",
    titulo: "Manual del administrador",
    resumen: "Configuración, catálogo, equipo, reportes y operación completa.",
    intro:
      "Como administrador puedes ver todos los manuales y controlar la operación completa: identidad del negocio, catálogo, equipo, agenda, caja, reportes, integraciones y respaldos.",
    secciones: [
      {
        titulo: "Configurar el negocio",
        pasos: [
          "Entra a Configuración.",
          "Captura nombre comercial, razón social, RFC, dirección, teléfono y correo.",
          "Sube el logo y define el eslogan.",
          "Configura horarios de atención, zona horaria, moneda y leyenda del ticket.",
          "Guarda los cambios.",
        ],
        nota:
          "La identidad se usa en el sitio público, los tickets y los correos o avisos del sistema.",
      },
      {
        titulo: "Administrar el catálogo",
        pasos: [
          "En Productos puedes crear, editar, activar o eliminar productos.",
          "Captura SKU, código de barras, precio, costo, stock mínimo y categoría.",
          "En Categorías (desde el menú lateral o el botón Categorías en Productos) puedes agregar, renombrar, ordenar o desactivar categorías de productos.",
          "En Servicios define precio base, duración, especies y precios por tamaño.",
          "Usa Eliminar para desactivar un registro sin borrar su historial.",
          "Reactiva un registro desde Editar marcando la casilla Activo.",
        ],
        nota:
          "Eliminar es una desactivación lógica: las ventas, citas y movimientos anteriores se conservan.",
      },
      {
        titulo: "Administrar el equipo",
        pasos: [
          "Entra a Groomers.",
          "Crea el usuario con nombre, usuario del sistema, correo opcional, teléfono, contraseña y comisión.",
          "Define su horario semanal día por día.",
          "Captura el horario de comida si corresponde.",
          "Guarda y comparte el acceso: podrá entrar con su usuario o con su correo.",
        ],
        nota:
          "Los roles disponibles son Administrador, Cajero y Groomer. Cada rol ve solo las secciones de su manual. El usuario del sistema puede tener letras minúsculas, números, punto, guion y guion bajo.",
      },
      {
        titulo: "Usuarios y contraseñas",
        pasos: [
          "Entra a Usuarios para ver todas las cuentas internas.",
          "Edita el usuario del sistema y el correo opcional de cada cuenta.",
          "Restablece la contraseña de cualquier usuario con una nueva de al menos 8 caracteres.",
          "Cada usuario puede cambiar su propia contraseña desde Cambiar mi contraseña.",
          "Las cuentas pueden entrar con su usuario o con su correo.",
        ],
        nota:
          "Al restablecer una contraseña, la nueva aplica en el siguiente inicio de sesión.",
      },
      {
        titulo: "Agenda y citas",
        pasos: [
          "En Agenda puedes ver el día por groomer.",
          "Crea una cita manual desde Nueva cita.",
          "Selecciona cliente, mascota, servicio, fecha, hora y groomer.",
          "Reagenda o cancela desde la ficha de la cita.",
          "Asigna un groomer a las citas web que llegan sin asignar.",
        ],
      },
      {
        titulo: "Bloqueos y capacidad",
        pasos: [
          "Entra a Bloqueos para vacaciones, incapacidades, días festivos o ratos específicos.",
          "Elige si aplica a todo el negocio o a un groomer.",
          "Define el rango de fechas y, si aplica, las horas.",
          "La agenda pública y la creación de citas respetan el bloqueo.",
          "En la ficha de cada groomer configura el máximo de citas por día (0 = sin límite).",
        ],
        nota:
          "El límite diario se valida al agendar, reagendar y asignar citas. Si un groomer está bloqueado, su columna de agenda lo muestra.",
      },
      {
        titulo: "Check-in y check-out",
        pasos: [
          "Abre la cita del día.",
          "En Check-in captura la firma o una foto al recibir la mascota.",
          "Escribe el nombre de quien entrega.",
          "Al terminar, en Check-out captura la firma o foto de quien recibe.",
          "La fecha, el nombre y las evidencias quedan guardadas en la cita.",
        ],
        nota:
          "La recepción cambia la cita a En recepción. La entrega se registra aunque la cita ya esté cobrada.",
      },
      {
        titulo: "POS, caja y devoluciones",
        pasos: [
          "El POS permite cobrar productos y servicios con pago mixto.",
          "Abre y cierra caja desde Caja.",
          "Consulta los totales por efectivo, tarjeta y transferencia.",
          "Haz devoluciones parciales o totales desde el ticket pagado.",
          "Revisa el historial de cortes y las diferencias.",
        ],
        nota:
          "Las notas de crédito se restan del método correspondiente para que el corte coincida con el total real.",
      },
      {
        titulo: "Pedidos web y verificación",
        pasos: [
          "Revisa Pedidos para ver solicitudes, comprobantes y verificaciones.",
          "Da seguimiento a los códigos OTP por WhatsApp.",
          "Confirma pagos y prepara pedidos.",
          "El cliente puede consultar el estado en Mi pedido con folio o WhatsApp.",
        ],
      },
      {
        titulo: "Inventario y compras",
        pasos: [
          "En Inventario revisa existencias y movimientos.",
          "Registra entradas, salidas, ajustes y consumo interno.",
          "En Compras crea órdenes a proveedores con uno o varios productos.",
          "Al recibir una orden, el stock y el costo se actualizan automáticamente.",
        ],
        nota:
          "No se permite dejar stock negativo. Revisa la alerta de stock bajo en la barra de pendientes.",
      },
      {
        titulo: "Reportes",
        pasos: [
          "Entra a Reportes y elige el rango de fechas.",
          "Revisa ingresos de servicios y productos, costo, utilidad y ticket promedio.",
          "Consulta comisiones y productividad por groomer.",
          "Descarga el CSV de ventas si necesitas analizarlo fuera del sistema.",
        ],
      },
      {
        titulo: "Recordatorios y notificaciones",
        pasos: [
          "Revisa Recordatorios para los avisos de 24 horas y 2 horas.",
          "El cron del servidor genera la cola automáticamente.",
          "Activa los avisos push desde el panel si quieres recibirlos en el navegador.",
          "Para Android nativo, configura Firebase y instala la APK actualizada.",
        ],
      },
      {
        titulo: "Integraciones",
        pasos: [
          "En Configuración revisa la sección de integraciones.",
          "Captura la API key de APICEP para validar comprobantes.",
          "Genera o pega las claves VAPID para Web Push.",
          "Configura Firebase para notificaciones nativas.",
          "Configura Cloudflare R2 para guardar logos, comprobantes, firmas y fotos.",
          "Guarda y prueba cada integración.",
        ],
        nota:
          "Las credenciales se guardan cifradas. Para R2 usa un bucket por proyecto y un token limitado a ese bucket. Si cambias las claves VAPID, los suscriptores anteriores deben reactivar sus avisos.",
      },
      {
        titulo: "Soporte",
        pasos: [
          "En Configuración → Soporte captura el nombre o área de apoyo.",
          "Agrega el WhatsApp y el correo de soporte.",
          "Opcionalmente indica el horario de atención.",
          "Si dejas algún dato vacío, se usan los contactos del negocio.",
          "El contacto aparece en el panel, en los manuales y en la página de ayuda.",
        ],
      },
      {
        titulo: "Auditoría y seguridad",
        pasos: [
          "En Auditoría consulta las acciones sensibles del sistema.",
          "Revisa accesos, cobros, devoluciones, cambios de catálogo y cierres de caja.",
          "Cambia contraseñas temporales después de entregar un acceso.",
          "Cierra sesión en equipos compartidos.",
        ],
      },
    ],
  },
};
