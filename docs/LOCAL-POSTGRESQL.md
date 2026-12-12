# PostgreSQL local

Configurado el 11 de noviembre de 2026 para este equipo.

## Conexión del proyecto

- PostgreSQL 17.11 y pgAdmin 4 instalados en `C:\Program Files\PostgreSQL\17`.
- Servicio de Windows: `postgresql-x64-17`, con inicio automático.
- Servidor: `127.0.0.1`, puerto `5432`; escucha únicamente en localhost.
- Base: `clienty_erp`.
- Usuario del proyecto: `clienty_app`, propietario de la base, sin privilegios de superusuario.
- Zona horaria del servidor: `America/Lima`.
- `DATABASE_URL` y `DIRECT_URL` están configuradas en `.env` para la misma base local.

Las contraseñas son aleatorias. La contraseña de conexión está en `.env`.
Las credenciales locales también están en `.local/postgres-credentials.json`:
`postgresPassword` corresponde al superusuario `postgres`, `appPassword` a
`clienty_app` y `adminPassword` al administrador de la aplicación.
Ambas ubicaciones están excluidas de Git.

## Estado inicial

Cliente Prisma generado y las 31 migraciones del repositorio aplicadas,
incluyendo el efectivo recibido en tickets de venta.
El seed original creó una empresa, una cuenta de administración y cuatro
clientes de ejemplo. La cuenta inicial se reemplazó por `kelim.tumbajulca@clienty.pe`
y se crearon las cuentas de Anderson y Sheilla. Se verificaron 48 tablas y 41 definiciones de permisos.
La contraseña del administrador fue comprobada contra su hash guardado.

Para consultar la base desde pgAdmin, registrar un servidor con host
`127.0.0.1`, puerto `5432`, base de mantenimiento `clienty_erp`, usuario
`clienty_app` y la contraseña local correspondiente.

## Comprobaciones

Desde la raíz del proyecto:

```powershell
Get-Service postgresql-x64-17
node node_modules/prisma/build/index.js migrate status
node node_modules/prisma/build/index.js validate
```

La web y la API se ejecutan ahora juntas en `http://localhost:3001`.
Consultar [el funcionamiento local de la tienda](LOCAL-STORE.md).
