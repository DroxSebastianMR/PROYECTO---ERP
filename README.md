# Clienty ERP Cloud

ERP web para productos, inventario, compras, ventas, caja, clientes,
proveedores, usuarios, permisos, reportes, códigos de barras e impresión desde el navegador.

Esta guía permite preparar otra computadora sin copiar secretos ni datos de producción.

## Instalar Codex en otra PC

1. Instala la aplicación de escritorio de ChatGPT/Codex para Windows desde la descarga oficial de OpenAI.
2. Inicia sesión con la cuenta autorizada.
3. Clona este repositorio y en Codex selecciona **Open folder**.
4. Elige la carpeta raíz `Clienty - ERP (cloud)`.
5. Pide a Codex que lea este archivo antes de modificar código.

Prompt recomendado para iniciar una sesión:

```text
Lee README.md, docs/AI-HANDOFF.md, .env.example y package.json.
Este es Clienty ERP Cloud. Conserva la arquitectura modular existente,
no expongas secretos ni modifiques la base de datos sin migración Prisma.
Antes de editar, revisa el flujo afectado y valida con lint o build.
```

## Requisitos de desarrollo

- Windows 10/11, Git y Node.js 22 LTS.
- pnpm mediante Corepack.
- Acceso autorizado a Supabase y Render si se modificará infraestructura.

Comprueba las herramientas:

```powershell
git --version
node --version
corepack --version
```

## Preparar el repositorio

```powershell
git clone https://github.com/DroxSebastianMR/PROYECTO---ERP.git "Clienty - ERP (cloud)"
Set-Location "Clienty - ERP (cloud)"
corepack enable
pnpm install --frozen-lockfile
Copy-Item .env.example .env
```

No compartas `.env` por Git, chat o correo. Configura en el nuevo `.env` tus propios valores para `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `SMTP_*`, `VITE_API_URL` y las variables `VITE_SUPABASE_*`.

Las contraseñas, JWT, SMTP y service keys nunca se exponen como `VITE_*`.

## Base de datos

Con `.env` configurado:

```powershell
pnpm db:generate
pnpm db:deploy
pnpm db:seed
```

Seeds opcionales de desarrollo:

```powershell
pnpm db:seed:catalog
pnpm db:seed:suppliers
```

No ejecutes scripts de limpieza contra producción sin respaldo y autorización.

## Ejecución local

```powershell
pnpm dev
```

Inicia el frontend y la API. En el entorno CLOUD de desarrollo, la web usa `http://localhost:5174` y la API usa `http://localhost:3002/api`. Los detalles de venta se imprimen desde el diálogo del navegador.

Antes de publicar cambios:

```powershell
pnpm lint
pnpm build
```

## Recibir aperturas de caja

Configura `CLOUD_SYNC_API_KEY` y `CLOUD_SYNC_COMPANY_ID` en el backend. La clave corresponde al UUID de una empresa. La empresa, el usuario y la caja deben existir con los mismos UUID que en LOCAL.

LOCAL envía un evento `local_open_cash` de versión 1 a `POST /api/sync_event` con la clave en el encabezado Authorization. CLOUD conserva el UUID del turno en `CloudCashOpening`. El reenvío idéntico confirma el mismo evento, y los datos distintos con el mismo identificador devuelven un conflicto.

En la interfaz, abre **Caja → Aperturas recibidas**. La tabla muestra la hora de apertura registrada en LOCAL y el último estado sincronizado. Cuando llega `local_close_cash`, el turno pasa a **Cerrada**.

## Despliegue y ramas

- Las ramas de trabajo nacen desde `develop`: `feature/`, `fix/`, `refactor/`, `hotfix/`, `chore/` o `release/`, en minúsculas y `kebab-case`.
- `develop` integra los cambios revisados.
- Solo `main` se publica en Render.
- Render despliega automáticamente los commits recibidos en `main`.

Las variables privadas de backend en Render son `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, `SMTP_*` y `CLIENT_URL`. Las variables `VITE_*` se incorporan durante el build web; tras cambiarlas, vuelve a desplegar.

## Arquitectura

```text
src/                         React + Vite + React Query
server/modules/              API Express por módulos
server/modules/<modulo>/     routes, controllers, services, repositories,
                             schemas, errors y types
prisma/                      Schema, migraciones y seeds
```

Reglas: reutilizar componentes y servicios, mantener permisos desde BD, crear migración Prisma para cambios de modelo y revisar el flujo completo antes de tocar ventas, compras, stock o kardex.

## Diagnóstico rápido

| Síntoma | Revisión |
| --- | --- |
| Web no conecta API | `VITE_API_URL`, API, CORS y `CLIENT_URL` |
| No carga imagen | Variables Supabase, bucket y políticas Storage |
| No llega recuperación | Variables `SMTP_*` en backend/Render |
