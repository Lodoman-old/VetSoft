# VetSoft

Sistema web autoadministrable para una estética canina y pet shop: agenda de
grooming, tienda en línea, POS, inventario, caja, reportes y notificaciones
Push (PWA / Android).

## Estado actual — Fase 2 + tienda + panel administrativo

- Next.js 16 (App Router) + TypeScript + Tailwind CSS 4.
- Identidad visual estilo Petco (marino `#001952`, rojo `#E31837`, cielo
  `#E6F0FA`, blanco).
- PostgreSQL 17 en Docker (puerto local **55433**) y Prisma 7.
- Semilla idempotente con configuración del negocio, usuarios, **9 servicios**
  y **13 productos**.
- Branding dinámico desde `ConfiguracionNegocio`: nombre, logo, contacto,
  dirección, horarios, ticket y manifiesto PWA.
- PWA base: manifiesto dinámico, iconos, service worker, offline y metadatos
  iOS.
- Tienda pública `/tienda` con filtros, búsqueda, stock y carrito persistente.
- Selector `/agendar` con especie, tamaño, baño, extras, fecha y horarios
  ocupados calculados desde las citas reales.
- Carrito `/carrito` con pedido prellenado por WhatsApp y pago al recoger.
- Checkout público `/checkout` con efectivo al recoger o transferencia SPEI,
  creación de cuenta por WhatsApp, comprobante y adaptador APICEP.
- Dos cuentas bancarias configurables; al cliente se le muestra una de banco
  distinto cuando es posible.
- Panel administrativo con login, dashboard, agenda por groomer, POS, pedidos,
  catálogos, inventario, reportes y configuración.
- Agenda pública con selección de groomer y disponibilidad separada por
  horario de cada groomer.
- Ficha de cita con estados, notas críticas, servicios y productos del ticket.
- Cobro de una cita desde el POS con los servicios precargados; los productos
  agregados aparecen en la ficha y en el ticket.
- POS con lector de códigos USB/Bluetooth, cobro en efectivo/tarjeta/
  transferencia, descuento y ticket imprimible de 80 mm.
- Inventario con entradas, salidas, ajustes, consumo interno y auditoría.
- Reportes de ingresos servicios vs productos, utilidad, stock bajo,
  productos más vendidos, productividad por groomer y retención a 45 días.
- Configuración de identidad con subida de logo normalizado a 512 px y
  cuentas de transferencia.
- APK Android con Capacitor; el APK de depuración carga la app desde
  `CAPACITOR_SERVER_URL`. Incluye impresión nativa y escaneo por cámara.
- Verificación manual de WhatsApp (OTP de 6 dígitos) para pedidos en efectivo:
  solicitud temporal, alerta en el panel, envío por `wa.me` y captura del código
  por el cliente.
- Las citas del checkout web se crean al validar el OTP, reservan el horario y
  el stock, y aparecen en dashboard y agenda (incluye columna de “sin groomer”).
- Corte de caja por turno: apertura, ventas ligadas al corte, arqueo de
  efectivo, diferencias e historial.
- Directorio de clientes y mascotas con notas, alergias, cumpleaños e historial
  de citas/compras.
- POS con búsqueda de cliente, venta ligada a su historial y aviso si no hay
  caja abierta.
- Creación y reagenda de citas desde el panel, con validación de horario y
  groomer.
- Recordatorios 24 h / 2 h antes: cola interna, aviso push al equipo, enlace de
  WhatsApp listo y endpoint `/api/cron/recordatorios` protegido con
  `CRON_SECRET`.
- Portal público `/mis-pedidos`: el cliente consulta por WhatsApp, por folio o
  por ambos; el WhatsApp muestra sus pedidos recientes y el folio abre el
  detalle.
- Reembolsos totales con nota de crédito, restauración de stock y cancelación de
  la cita.
- Reembolso parcial del servicio desde la ficha de la cita: cancela solo el
  servicio, conserva productos y registra nota de crédito parcial.
- Reportes con comisión por groomer y exportación CSV.
- Proveedores y órdenes de compra: al recibirlas se incrementa stock, se
  actualiza el costo y se registra movimiento de inventario.
- Auditoría de acciones sensibles, límite de intentos de login/OTP, endpoint de
  salud `/api/health` y script de respaldo `npm run db:backup`.
- Cintilla de pendientes por rol: OTP, pedidos, recordatorios, citas sin
  groomer, stock bajo y caja sin abrir.
- El cliente puede cancelar su cita desde `/mis-pedidos` con confirmación. Puede
  elegir entre cancelar solo la cita y conservar los productos, o cancelar todo
  el pedido. El equipo recibe push y se libera stock según el alcance.
- Órdenes de compra con varios productos del mismo proveedor.
- Búsqueda de pedidos web por folio, WhatsApp o nombre en `/admin/pedidos`.
- Botones de eliminar en productos y servicios: desactivan el registro sin
  romper ventas, citas ni historial.
- Horario de comida por groomer: los slots que se cruzan con su comida no se
  ofrecen en el portal ni se permiten al reagendar/asignar.
- Web Push para el equipo con VAPID, suscripción desde el panel y aviso al
  recibir un pedido que requiere OTP.
- Credenciales de APICEP y Firebase configurables desde el panel, guardadas
  cifradas en la base de datos y con respaldo opcional en `.env`.
- Push nativo Android con FCM, registro de tokens del APK y envío desde el
  servidor.

Pendiente: activación de APICEP con API key real, push nativo probado en un
dispositivo, corte de caja y recordatorios automáticos.

## Requisitos

- Node.js 20.19 o superior.
- Docker Desktop (o un PostgreSQL 17 accesible).
- npm.

## Puesta en marcha

```bash
# 1. Dependencias
npm install

# 2. Variables de entorno
copy .env.example .env     # Windows
# cp .env.example .env     # macOS / Linux

# 3. Base de datos local
docker compose up -d

# 4. Migración y datos iniciales
npm run db:migrate
npm run db:seed

# 5. Desarrollo
npm run dev -- -p 3004
```

Abre [http://localhost:3004](http://localhost:3004).

Para levantar la versión compilada sin usar la terminal cada vez, ejecuta:

```text
iniciar-vetsoft.cmd
```

Ese archivo inicia PostgreSQL, arranca Next.js en el puerto **3004** y abre el
navegador. Deja abierta la ventana negra “VetSoft - NO CERRAR”: si la cierras,
el sistema deja de responder.

Si el puerto 3004 está ocupado, revisa:

```powershell
Get-NetTCPConnection -LocalPort 3004 -State Listen
```

El `DATABASE_URL` de `.env` usa el puerto **55433**; si lo cambias en
`docker-compose.yml`, actualízalo también en `.env`.

## Credenciales de desarrollo

| Rol      | Usuario     | Correo               | Contraseña    |
| -------- | ----------- | -------------------- | ------------- |
| ADMIN    | `admin`     | admin@vetsoft.mx     | Admin123!     |
| GROOMER  | `groomer`   | groomer@vetsoft.mx   | Groomer123!   |
| GROOMER  | `ana`       | ana@vetsoft.mx       | Groomer123!   |
| CASHIER  | `caja`      | caja@vetsoft.mx      | Caja123!      |

> Puedes entrar con el **usuario** o con el **correo**, junto con tu contraseña.
> Cambia estas contraseñas antes de producción. El seed no sobrescribe
> contraseñas existentes.

El seed crea datos demo (3 clientes, 3 mascotas y 3 citas) solo si
`SEED_DEMO_DATA="true"` y la tabla de citas está vacía.

## Scripts

| Script                  | Descripción                                      |
| ----------------------- | ------------------------------------------------ |
| `npm run dev`           | Servidor de desarrollo                           |
| `npm run build`         | Build de producción                              |
| `npm run start`         | Servidor de producción                           |
| `npm run lint`          | ESLint                                           |
| `npm run typecheck`     | Verificación de TypeScript                       |
| `npm run db:generate`   | Genera el cliente Prisma                         |
| `npm run db:validate`   | Valida el esquema                                |
| `npm run db:migrate`    | Crea y aplica una migración de desarrollo        |
| `npm run db:deploy`     | Aplica migraciones en producción                 |
| `npm run db:seed`       | Carga configuración y catálogos iniciales        |
| `npm run db:check`      | Diagnóstico rápido de datos                      |
| `npm run db:backup`     | Respaldo de PostgreSQL y uploads en `backups/`   |
| `npm run icons:generate`| Regenera iconos PWA desde `logo-mark.svg`        |
| `npm run android:assets` | Genera iconos y splash de Android                |
| `npm run cap:sync`       | Copia la configuración y sincroniza Android      |
| `npm run cap:open`       | Abre el proyecto en Android Studio               |
| `npm run android:apk`    | Compila el APK de depuración                     |
| `npm run android:release`| Compila el APK de release (requiere firma)       |
| `npm run db:studio`      | Abre Prisma Studio                               |

## Panel administrativo

Entra en `/login`.

| Módulo | Ruta | Acceso |
| --- | --- | --- |
| Dashboard | `/admin` | ADMIN, GROOMER, CASHIER |
| Agenda por groomer | `/admin/agenda` | ADMIN, GROOMER, CASHIER |
| Nueva cita manual | `/admin/citas/nueva` | ADMIN, CASHIER |
| Clientes y mascotas | `/admin/clientes` | ADMIN, GROOMER, CASHIER |
| Caja / corte | `/admin/caja` | ADMIN, CASHIER |
| Recordatorios | `/admin/recordatorios` | ADMIN, GROOMER, CASHIER |
| Compras y proveedores | `/admin/inventario/compras` | ADMIN, CASHIER |
| Auditoría | `/admin/auditoria` | ADMIN |
| Detalle de cita | `/admin/citas/[id]` | ADMIN, GROOMER, CASHIER |
| POS | `/admin/pos` | ADMIN, GROOMER, CASHIER |
| Pedidos web | `/admin/pedidos` | ADMIN, CASHIER |
| Productos y precios | `/admin/productos` | ADMIN |
| Servicios y precios por tamaño | `/admin/servicios` | ADMIN |
| Groomers y horarios | `/admin/groomers` | ADMIN |
| Inventario y ajustes | `/admin/inventario` | ADMIN, CASHIER |
| Reportes | `/admin/reportes` | ADMIN |
| Configuración, logo y cuentas | `/admin/configuracion` | ADMIN |

### Checkout público y transferencias

- `/checkout` pide nombre y WhatsApp. Al confirmar, **no se crea todavía** la
  cita ni la venta: se crea una `SolicitudCheckout` con un apartado temporal de
  30 minutos para el horario y el stock.
- El dashboard avisa al equipo que hay un código OTP pendiente de enviar.
- El cliente ve un modal **“Confirma tu WhatsApp”** y espera el código.
- El equipo entra a `/admin/pedidos`, pulsa **Enviar código por WhatsApp** y se
  abre `wa.me` con el mensaje listo.
- El cliente escribe el código en su modal. Solo al validarlo se crean:
  - cliente y mascota
  - cita(s) en la agenda
  - venta definitiva
  - movimiento de inventario y descuento de stock
- **Efectivo al recoger**: la venta queda pendiente de pago; el equipo la marca
  pagada al entregar.
- **Transferencia SPEI**:
  - El cliente elige su banco de origen.
  - Se muestra una cuenta destino de un banco distinto cuando existe.
  - Puede subir comprobante (JPG/PNG/WebP/GIF/PDF, máximo 1 MB) y/o capturar la
    clave de rastreo.
  - APICEP se valida al crear la solicitud; si confirma el pago, la venta se
    crea como pagada al validar el OTP.
- Si la solicitud expira o el cliente la cancela, se liberan el horario y el
  stock apartados.
- Los pedidos aparecen en `/admin/pedidos`; ahí se revisa el comprobante, se
  abre el ticket o se marca pagado.

### Verificación manual de WhatsApp (OTP)

No requiere proveedor externo ni costo por mensaje:

1. El checkout crea una solicitud temporal y un código de 6 dígitos válido 30
   minutos.
2. El dashboard y el encabezado muestran cuántos clientes esperan su código.
3. En `/admin/pedidos`, la sección **Solicitudes esperando código OTP** tiene el
   botón **Enviar código por WhatsApp** con el mensaje y código listos.
4. El cliente escribe el código en el modal de su checkout.
5. Al validarlo se agenda la cita, se reserva el stock y se crea el pedido.
6. El equipo puede validar manualmente desde el panel si el cliente no puede
   escribir el código.
7. Solo después de la verificación se puede marcar pagado un pedido en efectivo.

La lógica está en `src/app/checkout/actions.ts`,
`src/app/admin/pedidos/actions.ts` y `src/lib/solicitudes.ts`. Los modelos
`SolicitudCheckout`, `ReservaTemporal` y `ReservaStock` guardan el OTP, el
apartado del horario y el apartado de productos. `VerificacionTelefono` sigue
existiendo para pedidos anteriores y para la validación manual del equipo.

### Reservas web en dashboard y agenda

- El dashboard muestra las próximas reservas con origen `PORTAL`, las
  solicitudes esperando OTP y las verificaciones pendientes.
- La agenda incluye una sección **Reservas web sin groomer asignado** cuando el
  cliente eligió “Cualquiera disponible”.
- En el detalle de la cita se puede asignar un groomer; el sistema evita
  traslapes con otras citas del mismo groomer.

### APICEP

Se configura desde el panel:

```text
/admin/configuracion → Integraciones → APICEP
```

- **API key**: se guarda cifrada en `ConfiguracionIntegraciones`.
- **URL base**: por defecto `https://api.apicep.cloud`.
- También se puede usar `.env` como respaldo:

```env
APICEP_API_KEY=""
APICEP_BASE_URL="https://api.apicep.cloud"
```

- La configuración del panel tiene prioridad sobre `.env`.
- Si se captura la clave de rastreo, valida en modo directo contra Banxico.
- Si solo se sube comprobante, usa OCR y requiere que la app tenga una URL
  pública HTTPS (`NEXT_PUBLIC_APP_URL`).
- Sin API key, el pedido queda “pendiente” para revisión manual.
- Se verifican monto, CLABE/banco destino y confirmación de Banxico antes de
  marcar la venta como pagada.

### Firebase / FCM

También se configura desde:

```text
/admin/configuracion → Integraciones → Firebase / FCM
```

- **Project ID**, **API key** y **Sender ID** se guardan para la app Android.
- **Cuenta de servicio JSON**: se guarda cifrada y sirve para que el servidor
  envíe notificaciones por FCM.
- **google-services.json**: se valida que sea del paquete `mx.vetsoft.app` y se
  escribe en `android/app/google-services.json` para la próxima compilación.
- Después de cargar o cambiar `google-services.json`, hay que volver a compilar
  el APK:

```bash
npm run android:release
```

- Los secretos se cifran con AES-256-GCM usando `AUTH_SECRET`. Si cambias
  `AUTH_SECRET`, las credenciales guardadas dejan de poder descifrarse.

### Cloudflare R2 (imágenes y archivos)

Se configura desde:

```text
/admin/configuracion → Integraciones → Cloudflare R2
```

- Guarda **Account ID**, **Access Key ID**, **Secret Access Key**, **Bucket**,
  **URL pública** y, opcionalmente, un **endpoint** personalizado.
- Los secretos se cifran con AES-256-GCM.
- Se usa para archivos nuevos: logo, comprobantes de transferencia, firmas y
  fotos de check-in/check-out.
- Recomendado: **un bucket por proyecto** y un token de R2 limitado a ese bucket.
- El bucket necesita una URL pública (`r2.dev` o dominio propio) para que las
  imágenes se muestren en la app.
- Si R2 está desactivado, los archivos se guardan en `public/uploads` y se sirven
  por `/media/...`. Los archivos locales existentes siguen funcionando.
- Para mover archivos locales existentes a R2:

```bash
npm run storage:migrate-r2
```

- Respaldo por variables de entorno:

```env
R2_ACCOUNT_ID=""
R2_ACCESS_KEY_ID=""
R2_SECRET_ACCESS_KEY=""
R2_BUCKET=""
R2_PUBLIC_BASE_URL=""
R2_ENDPOINT=""
```

### Groomers y agendas separadas

- `/admin/groomers` permite crear/editar groomers, su acceso, comisión y horario
  semanal independiente.
- Cada día puede tener un horario de comida. Los espacios que se cruzan con ese
  bloqueo no aparecen en el portal y no se permiten al reagendar o asignar.
- `/admin/agenda` muestra una columna por groomer para el día seleccionado.
- En `/agendar`, el cliente puede elegir “Cualquiera disponible” o un groomer
  específico. La disponibilidad se calcula con el horario y las citas de ese
  groomer; si está cerrado, no ofrece horarios.
- Los groomers demo son `groomer@vetsoft.mx` (Lun–Sáb 09:00–19:00, Dom
  10:00–16:00) y `ana@vetsoft.mx` (Mar–Sáb 10:00–18:00).
- `/admin/bloqueos` permite bloquear vacaciones, incapacidades, días festivos o
  ratos específicos, para todo el negocio o para un groomer. La agenda pública,
  la creación manual, el reagendado y la asignación respetan los bloqueos.
- Cada groomer puede tener un máximo de citas por día (0 = sin límite). Se
  valida al agendar, reagendar y asignar, y reduce la capacidad de “Cualquiera
  disponible” cuando aplica.
- La ficha de la cita incluye check-in y check-out con firma en canvas o foto
  desde la cámara. Guarda fecha, nombre de quien entrega/recibe y las evidencias
  en `public/uploads`.

### Cobro de una cita

El flujo para una cita que se paga en efectivo al llegar es:

1. Dashboard → flecha de la cita (abre `/admin/citas/[id]`, no el POS).
2. **Marcar llegada** (`AGENDADA → EN_RECEPCION`).
3. **Iniciar servicio** (`EN_RECEPCION → EN_PROCESO`).
4. **Marcar lista para entrega** (`EN_PROCESO → LISTA_ENTREGA`).
5. **Cobrar en POS**: abre el POS con los servicios de la cita precargados.
6. Agregar shampoo, alimento, collar u otros productos.
7. Elegir efectivo/tarjeta/transferencia y **Cobrar e imprimir ticket**.
8. La cita pasa a `COBRADA`; la ficha muestra el ticket, los productos incluidos
   y el método de pago.

La agenda (`/admin/agenda`) y el POS son pantallas distintas: la agenda muestra
las citas por groomer y el POS se usa para cobrar.

### POS, lector y tickets

- El campo de código de barras funciona con lectores USB/Bluetooth que emulan
  teclado: el lector escribe el código y envía Enter.
- El POS permite seleccionar cliente, cobrar con un método o dividir el pago en
  dos métodos (ej. efectivo + tarjeta) y liga la venta al corte de caja abierto.
- También se puede buscar por SKU o nombre y agregar con clic.
- Al cobrar se crea una `Venta`, se descuenta el inventario, se registra un
  `MovimientoInventario` y se abre un ticket imprimible de 80 mm.
- Métodos de pago disponibles: efectivo, tarjeta y transferencia.
- El ticket incluye logo, datos fiscales, folio, cajero, artículos, total y
  leyenda configurable.
- Desde el ticket pagado se puede hacer una **devolución parcial**: elegir una o
  varias líneas (producto y/o servicio), capturar motivo y método. Se descuentan
  las líneas, se restaura el stock de productos, se genera una nota de crédito y
  se recalcula el total. La devolución total sigue disponible para el resto.
- La caja resta las notas de crédito del método correspondiente, para que el
  desglose de efectivo/tarjeta/transferencia coincida con el total real.

> La validación automática de CEP con APICEP todavía no está integrada. Se
> necesita cuenta/API key y definir el flujo de confirmación.

### Inventario y reportes

- Los ajustes aceptan entrada, salida, ajuste absoluto y consumo interno; no se
  permite dejar stock negativo.
- Los reportes se filtran por rango de fechas y separan ingresos de servicios y
  productos, costo, utilidad, ticket promedio, stock bajo, top productos,
  productividad por groomer, comisión y mascotas sin volver en 45 días.
- El botón **Descargar CSV** exporta las ventas del rango seleccionado.
- Compras y proveedores: una orden recibida incrementa stock, actualiza el costo
  del producto y deja movimiento de inventario.
- Recordatorios: la cola se llena con citas de las próximas 25 horas y el cron
  `/api/cron/recordatorios` avisa al equipo. El mensaje de WhatsApp se envía
  manualmente desde `/admin/recordatorios`.
- Seguridad: límite de intentos en login y OTP, bitácora en `/admin/auditoria`,
  `/api/health` para monitoreo y `npm run db:backup` para respaldos.

### Manuales de uso

- `/manual` es el manual público para clientes: agendar, comprar, pagar,
  consultar pedidos, cancelar y recomendaciones antes de la cita. Se enlaza
  desde el footer y el menú principal del sitio público.
- `/admin/manuales` es el menú **Manuales** del panel. Cada rol ve únicamente su
  manual: cajero, groomer o administrador. El administrador ve los cuatro,
  incluido el de cliente.
- El contenido vive en `src/lib/manuales.ts` y se renderiza con
  `src/components/manuales/manual-view.tsx`.

### Usuarios, contraseñas y soporte

- `/admin/usuarios` (solo administrador) lista las cuentas internas, permite
  editar el usuario/correo y restablecer la contraseña de cualquier usuario.
- `/admin/cuenta` permite a cada usuario cambiar su propia contraseña
  verificando la actual. Se enlaza desde el menú lateral y el acceso móvil.
- Los usuarios internos pueden entrar con su **usuario** o con su **correo**
  (el correo es opcional). El usuario se captura en Groomers o en Usuarios y
  el administrador inicial usa `ADMIN_USERNAME`.
- Las contraseñas nuevas requieren mínimo 8 caracteres, una letra y un número.
- `Configuración → Soporte` guarda nombre/área, WhatsApp, correo y horario de
  soporte. Se muestra en el panel, en `/admin/manuales` y en `/manual`.
- Si el WhatsApp o el correo de soporte se dejan vacíos, se usan los contactos
  del negocio.

## Estructura

```text
prisma/
  schema.prisma           Modelo de datos completo
  migrations/             Migración inicial aplicada
  seed.ts                 Configuración, catálogos y demo
public/
  brand/                  Iconos PWA
  offline.html            Fallback sin conexión
  sw.js                   Service worker (offline + push)
scripts/
  generate-icons.mjs      Generación de iconos con Sharp
  check-db.ts             Diagnóstico de datos
src/
  app/
    layout.tsx            Metadatos, carrito global y PWA
    page.tsx              Home con identidad desde PostgreSQL
    tienda/               Catálogo de productos y filtros
    agendar/              Selector de baños, extras y horarios
    carrito/              Revisión del pedido y WhatsApp
    checkout/             Efectivo/transferencia y APICEP
    login/                Acceso del personal
    admin/                Dashboard, agenda, POS, pedidos, catálogos, groomers
    manifest.ts           Manifest PWA dinámico
  components/
    pwa-register.tsx      Registro del service worker
  lib/
    branding.ts           Lectura cacheada de ConfiguracionNegocio
    prisma.ts             Cliente Prisma + adapter PostgreSQL
docker-compose.yml        PostgreSQL 17 local
prisma7.config.ts         Configuración del CLI de Prisma 7
```

## APK Android (Capacitor)

La app Android es un contenedor Capacitor que carga la aplicación Next.js desde
una URL. No es un export estático, porque el sistema usa servidor, base de datos,
sesiones y Server Actions.

### Requisitos

- JDK 21.
- Android SDK 36.
- `JAVA_HOME` y `ANDROID_HOME` configurados.
- Un servidor Next.js accesible desde el dispositivo.

### URL de la app

Configura `CAPACITOR_SERVER_URL` en `.env`:

```env
# Emulador Android (la app corre en el host)
CAPACITOR_SERVER_URL="http://10.0.2.2:3004"

# Producción o teléfono físico
CAPACITOR_SERVER_URL="https://tudominio.com"
```

Después de cambiarla:

```bash
npm run cap:sync
npm run android:apk
```

### Compilar

```bash
npm run android:assets   # iconos y splash
npm run cap:sync
npm run android:apk
```

APK de depuración:

```text
android/app/build/outputs/apk/debug/app-debug.apk
dist/VetSoft-debug.apk
```

APK de release firmado:

```text
android/app/build/outputs/apk/release/app-release.apk
dist/VetSoft-release.apk
```

Descarga desde el servidor local:

```text
http://localhost:3004/api/apk
http://localhost:3004/api/apk?variant=release
```

Instalación por ADB:

```bash
adb install -r dist/VetSoft-debug.apk
```

Para abrir el proyecto nativo:

```bash
npm run cap:open
```

### Notas

- El APK de depuración apunta por defecto al emulador (`10.0.2.2`). Para un
  teléfono real usa una URL HTTPS pública o la IP LAN de tu servidor.
- El APK de release está firmado con `android/keystore/vetsoft-release.jks`.
  Guarda ese keystore y `android/keystore.properties`; sin ellos no podrás
  publicar actualizaciones compatibles.
- **Impresión nativa:** integrada con `@capgo/capacitor-printer`; usa el diálogo
  nativo de impresión de Android y conserva el CSS de ticket de 80 mm.
- **Cámara:** integrada con `@capacitor-mlkit/barcode-scanning`. El primer uso
  puede instalar el módulo de escaneo de Google; si no está disponible, se
  muestra un aviso.
- **Push web:** activo con VAPID. El equipo puede pulsar **Activar avisos push**
  en el panel (Chrome/Edge en HTTPS o `localhost`) y recibir el aviso de OTP
  pendiente. El service worker ya existente muestra la notificación.
- **Push nativo Android:** integrado con `@capacitor/push-notifications` y FCM.
  La cuenta de servicio y `google-services.json` se cargan desde
  Configuración → Integraciones. Después de cargarlos hay que recompilar el APK
  para que el teléfono obtenga su token.
- La impresión de tickets desde WebView ya no depende de `window.print()` en
  Android; usa `PrintManager` mediante el plugin.

## PWA y Push

- El manifiesto se genera en `/manifest.webmanifest` con datos del negocio.
- El service worker se registra **solo en producción** para no interferir con
  el HMR de desarrollo.
- Para probar la instalación PWA:

```bash
npm run build
npm run start
```

- Las claves VAPID se configuran desde:

```text
/admin/configuracion → Integraciones → Web Push (VAPID)
```

- Puedes pegar un par existente o pulsar **Generar claves nuevas**.
- Al generar claves nuevas se borran las suscripciones actuales; cada integrante
  del equipo debe volver a pulsar **Activar avisos push**.
- `VAPID_SUBJECT` debe ser un correo o URL de contacto.
- También se puede usar `.env` como respaldo:

```env
NEXT_PUBLIC_VAPID_PUBLIC_KEY=""
VAPID_PRIVATE_KEY=""
VAPID_SUBJECT="mailto:contacto@tudominio.mx"
```

- El equipo activa los avisos desde el botón **Activar avisos push** del panel;
  se guarda una suscripción por usuario y dispositivo en `PushSubscription`.
- Al crear un pedido en efectivo, el servidor envía un Web Push al equipo con el
  folio y el enlace a `/admin/pedidos`.
- `CRON_SECRET` protegerá los endpoints de recordatorios programados.

## Docker y VPS

El proyecto incluye:

```text
Dockerfile
docker-entrypoint.sh
docker-compose.prod.yml
.env.production.example
.dockerignore
scripts/backup-prod.sh
```

Para desplegar desde Git en un VPS:

```bash
cp .env.production.example .env.production
# edita POSTGRES_PASSWORD, NEXT_PUBLIC_APP_URL, AUTH_SECRET y CRON_SECRET
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

La guía completa está en:

```text
DEPLOY.md
```

Incluye proxy inverso, HTTPS, cron, respaldos, actualización y reconstrucción del
APK.

## Variables de entorno

- `DATABASE_URL`: conexión PostgreSQL (puerto local 55433).
- `NEXT_PUBLIC_APP_URL`: URL pública de la aplicación.
- `AUTH_SECRET`: secreto para sesiones (se definirá el mecanismo en la
  siguiente fase).
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`:
  respaldo de Web Push si no se configuran en el panel.
- `CRON_SECRET`: protege los endpoints de recordatorios programados.
- `SEED_DEMO_DATA`: activa clientes/mascotas/citas de ejemplo.
- `CAPACITOR_SERVER_URL`: URL que carga el APK Android.
- `APICEP_API_KEY`, `APICEP_BASE_URL`: respaldo de APICEP.
- `FIREBASE_PROJECT_ID`, `FIREBASE_API_KEY`, `FIREBASE_SENDER_ID`: respaldo de
  Firebase. La cuenta de servicio y `google-services.json` se cargan en el panel.
- `UPLOAD_DIR`, `MAX_UPLOAD_SIZE_MB`: almacenamiento local de archivos.
