# Prueba local de venta — 11 de noviembre de 2026

Se realizaron dos ventas ficticias desde el navegador, iniciando sesión como
`anderson.mendoza@clienty.pe`, con rol Vendedor. Los registros se conservaron
para revisión; no se ejecutó limpieza.

## Datos de prueba

- Almacén: `PRUEBA - Almacen tienda` (principal).
- Cliente: `Cliente PRUEBA VENTA`, documento ficticio `TEST-VENTA-001`.
- Categoría: `PRUEBA - Catalogo`; marca: `PRUEBA`.
- Caja: fondo ficticio de S/ 100,00, abierta por Anderson.

| Producto | Precio | Stock inicial | Stock tras las dos ventas |
| --- | ---: | ---: | ---: |
| PRUEBA - Agua mineral 625 ml | S/ 2,50 | 50 | 46 |
| PRUEBA - Gaseosa 500 ml | S/ 3,50 | 40 | 38 |
| PRUEBA - Galletas paquete | S/ 1,50 | 60 | 58 |

Cada venta contiene dos aguas, una gaseosa y un paquete de galletas, por
S/ 10,00. Comprobantes: `V-000001` y `V-000002`, ambos pagados en efectivo.
Total ficticio vendido: S/ 20,00. Caja esperada: S/ 120,00.

## Hallazgos corregidos

1. El vendedor no podía consultar los productos del POS porque se utilizaba
   el endpoint de administración. Ahora usa `/api/sales/products`, sin
   habilitar administración del catálogo ni devolver precios de compra.
2. El ticket mostraba un monto recibido y un vuelto fijos. Se agregó la
   columna opcional `Sale.cashReceived` con una migración Prisma para
   conservar el dato al imprimir o consultar desde el historial. La segunda
   venta confirmó S/ 20,00 recibidos y S/ 10,00 de vuelto. La primera se
   registró antes de la corrección y no tiene monto recibido almacenado.
3. Las respuestas de ventas devolvían toda la entidad del usuario vendedor.
   Ahora solo incluyen su identificador y nombre, excluyendo el hash de contraseña.

## Verificación

- Flujo visual: escaneo de códigos, carrito, cliente, efectivo, confirmación,
  ticket e historial del vendedor.
- IGV incluido: S/ 1,53 y subtotal S/ 8,47 para la venta de S/ 10,00.
- Persistencia del recibido y vuelto al abrir el ticket desde el historial.
- Seis movimientos de salida entre ambas ventas y stocks finales correctos.
- Reenvío de una venta con la misma clave: conserva el mismo comprobante,
  sin descontar stock ni cobrar de nuevo.
- Venta de 99 aguas, superando stock: rechazada con 409, sin crear venta
  ni alterar stock.
- Anderson no puede administrar usuarios ni crear productos. Puede consultar
  el catálogo POS; el GET general de productos también devuelve ese catálogo
  limitado para admitir pestañas abiertas con versiones anteriores, sin
  precios de compra ni acceso a categorías administrativas.
- Las tres cuentas, sus roles y contraseñas permanecen intactos.
- TypeScript y compilaciones web/API correctas. ESLint del formulario POS
  conserva los tres errores y una advertencia que ya tenía antes del cambio;
  los otros archivos de código modificados pasan la revisión específica.

La impresión física, la gaveta y los datos comerciales definitivos del ticket
no se validaron. El ticket conserva el nombre y los datos de ejemplo de la tienda.

## Preparación para limpiar después

`.local/prueba-venta-manifest.json` registra los IDs de los datos de prueba,
las ventas, los stocks y los usuarios que se deben conservar. También incluye
los IDs que existían antes de preparar esta prueba. Está excluido de Git.

La futura limpieza debe respetar las relaciones entre ventas, pagos, documentos,
movimientos, caja, productos y clientes; no se deben eliminar los usuarios,
sus credenciales ni las definiciones de permisos. La caja de prueba permanece
abierta para que se puedan seguir probando ventas.

## Corrección de carga del catálogo

Se verificó búsqueda por nombre (`agua`) y selección en el carrito con la
cuenta de Anderson. La carga del POS se actualiza al abrir la pantalla,
volver a la ventana y cada 30 segundos. La pantalla distingue carga, fallo
de conexión y búsqueda sin resultados, y permite actualizar manualmente.
No se persisten consultas fallidas y el HTML local se sirve con `no-store`.
Las pestañas que aún tengan el código anterior deben recargarse con Ctrl+F5.
La comprobación de búsqueda y selección no confirma ventas ni modifica stocks
o credenciales. Los registros existentes se conservan para revisión.
