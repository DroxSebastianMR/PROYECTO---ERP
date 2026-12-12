# Impresora y gaveta de la tienda

Verificación física completada el 11 de noviembre de 2026.

## Configuración activa

- Impresora Windows: `POS-80-Series`, driver `POS-80-Series Driver`.
- Puerto del driver: `POS-80 PORT:`.
- Puente: `http://127.0.0.1:9415`, protocolo 2, solo escucha en esta PC.
- Gaveta: pin 2, pulso ESC/POS.
- Ejecutable instalado: `%LOCALAPPDATA%\Clienty\PosBridge\Clienty.PosBridge.exe`.
- Tarea Windows: **Clienty POS Bridge**, activa, inicio al entrar a Windows,
  sin consola y con reinicio si el ejecutable termina con error.
- El frontend tiene `VITE_POS_DRAWER_ENABLED=true` y apunta al puente local.
- Orígenes admitidos incluyen `http://localhost:3001` y `http://127.0.0.1:3001`.

## Comportamiento

| Acción | Ticket | Gaveta |
| --- | --- | --- |
| Caja → Abrir gaveta | No imprime | Envía pulso |
| Venta con efectivo | Disponible al confirmar | Envía pulso automáticamente |
| Venta solo Yape/Plin | Identifica Yape/Plin | No envía pulso |
| Pago combinado con efectivo | Separa los importes por método | Envía pulso |
| Reimpresión de ticket | Reimprime | No envía pulso |

El ticket conserva el efectivo recibido y el cambio cuando se ingresaron.
El puente soporta tickets en imagen y un formato de texto como alternativa,
incluyendo pagos combinados y efectivo recibido. El parser HTTP lee bytes
UTF-8 para evitar bloqueos por tildes o ñ.

## Pruebas realizadas

- Compilación del ejecutable autocontenido con .NET 8 correcta.
- Compilación web/TypeScript y lint específico correctos.
- Prueba aislada de la política: efectivo abre, Yape no abre, pago combinado
  con efectivo abre, apertura manual y error de comunicación.
- CORS/preflight permitidos desde el sistema local y rechazo de origen ajeno.
- Ticket inválido con tildes: rechazo 400 sin bloqueo del puente.
- Dos tickets técnicos aceptados por Windows e impresión física confirmada.
- Se probaron los pines 2 y 5; tras corregir el puerto del cable, se confirmó
  físicamente la apertura desde el botón de Caja con pin 2.
- Se cerró la gaveta y se imprimió otro ticket técnico solo de Yape: el
  usuario confirmó que imprimió y la gaveta permaneció cerrada.

Los tickets técnicos se identificaron como prueba; no crearon ventas ni
pagos nuevos en PostgreSQL y no modificaron credenciales.

## Reinstalar la configuración comprobada

```powershell
.\tools\clienty-pos-bridge\install.ps1 -PrinterName "POS-80-Series"
```

No usar `-DrawerPin5` en esta instalación, porque el pin confirmado fue el 2.
Tras recompilar o cambiar configuración web, recargar las pestañas con Ctrl+F5.
Las respuestas `opened` y `printed` del puente son confirmaciones de envío
a Windows; el dispositivo no proporciona una confirmación de apertura física.

La captura de resultados técnicos está en `.local/pos-hardware-verification.json`,
excluida de Git. La copia previa del ejecutable está en
`.local/Clienty.PosBridge.previous.exe`.
