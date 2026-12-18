# Despliegue de VetSoft en VPS con Docker

Esta guía asume que el VPS ya tiene Docker, Docker Compose y un proxy inverso
propio (Coolify, CloudPanel, Nginx o Caddy).

VetSoft se levanta en:

```text
127.0.0.1:3004
```

El proxy inverso debe apuntar el dominio público a ese puerto. **No expongas el
3004 directamente a Internet** si ya tienes un proxy manejando HTTPS.

---

## Archivos incluidos

```text
Dockerfile
docker-entrypoint.sh
docker-compose.prod.yml
.env.production.example
.dockerignore
scripts/backup-prod.sh
```

---

## 1. Preparar el repositorio

En tu máquina local:

```bash
git add .
git commit -m "Deploy Docker VetSoft"
git push origin main
```

En el VPS:

```bash
cd /ruta/de/tus/proyectos
git clone https://github.com/tu-usuario/vetsoft.git
cd vetsoft
```

Si ya existe:

```bash
cd /ruta/de/tus/proyectos/vetsoft
git pull origin main
```

---

## 2. Variables de producción

```bash
cp .env.production.example .env.production
```

Edita `.env.production`:

```env
POSTGRES_DB="vetsoft"
POSTGRES_USER="vetsoft"
POSTGRES_PASSWORD="una-password-larga-y-unica"

NEXT_PUBLIC_APP_URL="https://sistema.tudominio.com"
AUTH_SECRET="secreto-de-64-caracteres"
CRON_SECRET="otro-secreto-de-64-caracteres"

SEED_DEMO_DATA="false"
ADMIN_NOMBRE="Administrador"
ADMIN_USERNAME="admin"
ADMIN_EMAIL="" # opcional
ADMIN_PASSWORD="una-password-larga-y-unica"

CAPACITOR_SERVER_URL="https://sistema.tudominio.com"
```

- `POSTGRES_PASSWORD` no debe llevar caracteres que rompan una URL. Usa letras y
  números, o URL-encode.
- `AUTH_SECRET` debe tener al menos 32 caracteres. Si lo cambias, las
  credenciales cifradas del panel dejan de descifrarse.
- `.env.production` no se sube a Git.

Las llaves de APICEP, VAPID y Firebase se configuran desde el panel.

---

## 3. Levantar el sistema

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

Esto:

- construye la imagen de VetSoft
- levanta PostgreSQL 17 en un volumen privado
- espera a que la base esté sana
- ejecuta `prisma migrate deploy`
- arranca Next.js en el puerto 3004

Verifica:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml ps
curl http://127.0.0.1:3004/api/health
```

La respuesta debe incluir:

```json
{ "ok": true, "database": "ok" }
```

---

## 4. Proxy inverso y HTTPS

### Si usas Coolify

Recomendado: una **Application con Dockerfile** y un recurso **PostgreSQL** de Coolify en el mismo proyecto. No uses `docker-compose.prod.yml` para Coolify.

1. Crea un proyecto y un recurso **PostgreSQL**. Copia la URL interna de conexión.
2. Crea una **Application** desde el repositorio de Git:
   - Build Pack: `Dockerfile`
   - Base Directory: `/`
   - Dockerfile Location: `/Dockerfile`
   - Ports Exposes: `3004`
   - Dominio: `https://sistema.tudominio.com`
3. Configura las variables:

   ```env
   DATABASE_URL=postgresql://usuario:password@host-interno:5432/vetsoft?schema=public
   AUTH_SECRET=...
   CRON_SECRET=...
   NEXT_PUBLIC_APP_URL=https://sistema.tudominio.com   # build + runtime
   SEED_DEMO_DATA=false
   ADMIN_NOMBRE=Administrador
   ADMIN_USERNAME=admin
   ADMIN_EMAIL=                                  # opcional
   ADMIN_PASSWORD=...
   ```

   - `NEXT_PUBLIC_APP_URL` debe estar disponible **durante el build** y en runtime.
   - Los secretos pueden ser solo runtime.
   - `ADMIN_PASSWORD` se necesita para el primer seed; puedes eliminarla después.
4. Persistent Storage: crea un volumen y móntalo en `/app/public/uploads` (si usas R2 puedes omitirlo, pero es recomendable como respaldo).
5. Healthcheck: `GET http://localhost:3004/api/health` en el puerto `3004`. La imagen ya incluye `curl`.
6. Despliega y confirma que el contenedor quede `healthy`.
7. En la Terminal del contenedor ejecuta una sola vez:

   ```bash
   npm run db:seed
   ```

8. Configura las tareas programadas en Coolify:
   - Recordatorios: `*/15 * * * *` con:

     ```bash
     node -e "fetch('http://127.0.0.1:3004/api/cron/recordatorios',{headers:{Authorization:'Bearer '+process.env.CRON_SECRET}}).then(async r=>{console.log(r.status,await r.text());process.exit(r.ok?0:1)}).catch(e=>{console.error(e);process.exit(1)})"
     ```

   - Respaldo de PostgreSQL: activa **Scheduled Backups** del recurso de base de datos.
   - Respalda también el volumen de uploads si no usas R2.

Coolify maneja Traefik y el certificado SSL. No instales Caddy sobre 80/443.

### Si usas CloudPanel

- Crea un sitio o reverse proxy.
- Destino:

```text
http://127.0.0.1:3004
```

- Activa Let's Encrypt desde CloudPanel.
- No instales otro proxy sobre 80/443.

### Si usas Nginx del sistema

```nginx
server {
    listen 80;
    server_name sistema.tudominio.com;

    location / {
        proxy_pass http://127.0.0.1:3004;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Después configura Certbot o el SSL de tu panel.

---

## 5. Primer seed

Solo la primera vez, si la base está vacía:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec app npm run db:seed
```

Antes del seed, define en `.env.production`:

```env
SEED_DEMO_DATA="false"
ADMIN_NOMBRE="Administrador"
ADMIN_USERNAME="admin"
ADMIN_EMAIL=""   # opcional: el administrador puede entrar solo con usuario
ADMIN_PASSWORD="una-password-larga-y-unica"
```

Con `SEED_DEMO_DATA=false`:

- Se crea únicamente el administrador indicado.
- No se crean groomers, cajero, clientes ni citas de ejemplo.
- Sí se cargan la configuración base, servicios y productos iniciales.
- El administrador puede iniciar sesión con `ADMIN_USERNAME` o con
  `ADMIN_EMAIL` (si lo definiste).

No ejecutes el seed en cada despliegue. Después del primer acceso, cambia la
contraseña desde **Mi cuenta** (`/admin/cuenta`). Como administrador también
puedes restablecer contraseñas en **Usuarios** (`/admin/usuarios`).

---

## 5.1 Almacenamiento de imágenes (Cloudflare R2)

Si vas a usar R2:

1. Crea **un bucket por proyecto** en Cloudflare R2.
2. Activa el acceso público del bucket o conecta un dominio propio.
3. Crea un **API token** de R2 con permiso de lectura/escritura, limitado a ese
   bucket.
4. En la app entra a:

```text
/admin/configuracion → Integraciones → Cloudflare R2
```

5. Captura:

- Account ID
- Access Key ID
- Secret Access Key
- Bucket
- URL pública (`https://pub-xxxx.r2.dev` o tu dominio)
- Endpoint solo si usas uno distinto al de Cloudflare

6. Activa **Usar Cloudflare R2 para archivos nuevos** y guarda.
7. Prueba subiendo el logo o haciendo un check-in con foto.

Si ya tienes archivos en `public/uploads` y quieres moverlos a R2:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec app npm run storage:migrate-r2
```

El script solo procesa URLs `/media/...`, sube cada archivo y actualiza la base
de datos. Es seguro ejecutarlo más de una vez.

Si R2 está desactivado, los archivos se guardan en el volumen
`vetsoft_uploads` y se sirven por `/media/...`. En ese caso, mantén el respaldo
de uploads del paso 7.

---

## 6. Cron de recordatorios

Agrega una tarea cada 15 minutos:

```cron
*/15 * * * * curl -fsS -H "Authorization: Bearer TU_CRON_SECRET" https://sistema.tudominio.com/api/cron/recordatorios >/dev/null 2>&1
```

También puedes usar el programador de tareas de Coolify o CloudPanel.

---

## 7. Respaldos

### Respaldo del VPS

Los respaldos semanales del proveedor son un buen respaldo general, pero para
pedidos y citas conviene un respaldo diario de la base.

Desde el VPS:

```bash
bash scripts/backup-prod.sh
```

Genera:

```text
backups/YYYY-MM-DD_HH-MM-SS/vetsoft.sql
backups/YYYY-MM-DD_HH-MM-SS/uploads/
```

Programa un cron diario:

```cron
15 3 * * * cd /ruta/de/tus/proyectos/vetsoft && bash scripts/backup-prod.sh >> /var/log/vetsoft-backup.log 2>&1
```

Copia esos respaldos fuera del VPS.

### Restaurar base

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml exec -T db \
  psql -U vetsoft -d vetsoft < backups/AAAA-MM-DD_HH-MM-SS/vetsoft.sql
```

Prueba una restauración antes de abrir al público.

---

## 8. Actualizar el sistema

```bash
cd /ruta/de/tus/proyectos/vetsoft
git pull origin main
docker compose --env-file .env.production -f docker-compose.prod.yml up -d --build
```

La migración se aplica sola al arrancar el contenedor.

Si cambias el dominio, debes reconstruir porque
`NEXT_PUBLIC_APP_URL` se inyecta en build:

```bash
docker compose --env-file .env.production -f docker-compose.prod.yml build --no-cache app
docker compose --env-file .env.production -f docker-compose.prod.yml up -d
```

---

## 9. APK Android

Cuando el dominio ya esté en HTTPS:

```env
CAPACITOR_SERVER_URL="https://sistema.tudominio.com"
```

En local:

```bash
npm run cap:sync
npm run android:release
```

Instala el nuevo APK. El anterior apuntaba a `10.0.2.2:3004` y solo funciona en
el emulador.

---

## 10. Seguridad recomendada

- Firewall: solo 22, 80 y 443.
- PostgreSQL **sin puerto público**.
- SSH con llave, no contraseña.
- `AUTH_SECRET` y `CRON_SECRET` únicos.
- HTTPS obligatorio.
- Respaldo diario de base y uploads.
- Monitoreo de `/api/health` con UptimeRobot o similar.
- No subir `.env.production` a Git.
- Mantener el VPS actualizado.

---

## Comandos útiles

```bash
# Ver logs
docker compose --env-file .env.production -f docker-compose.prod.yml logs -f app

# Reiniciar app
docker compose --env-file .env.production -f docker-compose.prod.yml restart app

# Bajar todo
docker compose --env-file .env.production -f docker-compose.prod.yml down

# Estado
docker compose --env-file .env.production -f docker-compose.prod.yml ps

# Salud
curl -fsS https://sistema.tudominio.com/api/health
```

---

## Checklist antes de abrir al público

- [ ] Dominio configurado en DNS y apuntando al VPS.
- [ ] Proxy inverso con HTTPS hacia `127.0.0.1:3004`.
- [ ] `.env.production` creado desde el ejemplo, con contraseñas únicas.
- [ ] `NEXT_PUBLIC_APP_URL` y `CAPACITOR_SERVER_URL` con el dominio real.
- [ ] `AUTH_SECRET` y `CRON_SECRET` de al menos 64 caracteres.
- [ ] `SEED_DEMO_DATA="false"`, `ADMIN_USERNAME` y `ADMIN_PASSWORD` definidos (`ADMIN_EMAIL` es opcional).
- [ ] Imagen construida y contenedores arriba.
- [ ] `/api/health` responde `ok`.
- [ ] Seed ejecutado una sola vez.
- [ ] Contraseña del administrador cambiada después del primer acceso.
- [ ] Datos del negocio, logo, horarios, servicios y productos revisados.
- [ ] Contacto de soporte configurado (WhatsApp y/o correo).
- [ ] APICEP, VAPID y Firebase configurados desde Configuración (si se usan).
- [ ] Cloudflare R2 configurado y probado, o respaldo de `public/uploads` activo.
- [ ] Cita de prueba: agendar, cobrar, ticket, check-in y check-out.
- [ ] Pedido web de prueba: OTP, comprobante y consulta en Mi pedido.
- [ ] Cron de recordatorios instalado.
- [ ] Cron de respaldo instalado y una restauración probada.
- [ ] Firewall: solo 22, 80 y 443; PostgreSQL sin puerto público.
- [ ] Monitoreo de `/api/health` activo.
- [ ] Respaldos copiados fuera del VPS.
