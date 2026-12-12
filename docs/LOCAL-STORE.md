# Tienda local Clienty

## Acceso diario

Abrir el acceso directo **Clienty - Tienda** del escritorio o visitar
`http://localhost:3001` en el navegador de esta PC.

Usuarios de la tienda: `anderson.mendoza@clienty.pe` (vendedor),
`kelim.tumbajulca@clienty.pe` y `sheilla.ruiz@clienty.pe` (administradores).
La cuenta inicial `admin@clienty.local` fue reemplazada por la de Kelim.
Las credenciales entregadas están en `.local/credenciales-tienda.json`,
excluido de Git. La contraseña de Kelim también está en `.env`, variable
`SEED_ADMIN_PASSWORD`. No se guardan contraseñas en este documento.

## Inicio automático

- PostgreSQL: servicio `postgresql-x64-17`, inicio automático.
- Aplicación: tarea de Windows `Clienty Local Store`, disparador al encender
  Windows, cuenta `usuario`, inicio S4U y privilegios limitados.
- Funciona en segundo plano y no necesita Codex ni una terminal abierta.
- La tarea no tiene límite de duración y puede funcionar con batería.
- El lanzador espera PostgreSQL y vuelve a lanzar la aplicación si termina.
- La web y la API escuchan únicamente en `127.0.0.1:3001`.
- No se abre acceso desde otras computadoras de la red.

La tarea ejecuta `tools/local-store/run.ps1`, que usa la copia de Node en
`.local/runtime/node.exe` y el servidor compilado `.local/server.mjs`.
La web compilada se encuentra en `dist/`.

## Datos y archivos

- Base de datos: `clienty_erp`, usuario `clienty_app`.
- Fotografías nuevas de productos: `.local/uploads/products/`.
- Logs: `.local/logs/`, un archivo por día.
- Configuración y credenciales: `.env` y `.local/postgres-credentials.json`.

No mover la carpeta del proyecto: la tarea apunta a esta ubicación.
Para respaldar la tienda se necesitan tanto un respaldo de PostgreSQL como
las fotografías de `.local/uploads/`; las fotos no están dentro de la base.

El funcionamiento principal usa PostgreSQL y almacenamiento de imágenes
locales. Enlaces de imágenes externas ingresados manualmente siguen
dependiendo de su servidor. El envío de correos requiere configurar SMTP.
La impresora `POS-80-Series` y el puente POS están instalados y activos.
La tarea **Clienty POS Bridge** inicia al entrar a Windows. La gaveta usa
**pin 2**: se confirmó físicamente su apertura desde Caja. Los pagos con
efectivo envían el pulso de apertura; Yape/Plin sin efectivo imprime sin abrir
la gaveta, comportamiento también confirmado físicamente por el usuario.
Los datos comerciales del ticket conservan los valores existentes del proyecto.

## Actualizar el programa

Desde la raíz del proyecto, con Node y las dependencias disponibles:

```powershell
node node_modules/typescript/bin/tsc -b
node node_modules/vite/bin/vite.js build
node tools/local-store/build.mjs
```

Después, ejecutar como administrador:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/local-store/restart.ps1
```

Este reinicio cierra los procesos de la copia local de Node antes de iniciar
la tarea, para que se cargue la versión nueva.
Las actualizaciones del esquema se aplican aparte con Prisma;
el inicio diario no ejecuta seeds ni migraciones.

## Validación realizada

Compilación de TypeScript, web y API correctas. Probados: salud de la API con
consulta a PostgreSQL, acceso a la web y rutas internas, inicio y cierre de
sesión, rechazo de consultas sin autenticación, lectura de dashboard,
productos, clientes, usuarios y almacenes, y carga/lectura/borrado de una
imagen local y rechazo de imágenes mayores de 5 MB. También se reinició
la instalación y se repitieron las pruebas. Se cerró intencionalmente el
proceso del servidor y se comprobó su recuperación automática, con un nuevo
proceso y respuesta correcta de la API y PostgreSQL.
El disparador de arranque se verificó en la configuración; no se reinició
la PC durante esta preparación.

ESLint pasa en los archivos modificados. La revisión global encuentra
33 errores y 6 advertencias preexistentes en otros módulos.
