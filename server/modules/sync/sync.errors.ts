import { ApiErrorCode, AppError, HttpStatusCode } from "../../shared/errors/index.js";

const syncErrors = {
  [ApiErrorCode.SYNC_CONFIGURATION_INVALID]: {
    status: HttpStatusCode.SERVICE_UNAVAILABLE,
    message:
      "La configuración de sincronización es inválida. Revisa la URL, la clave y el intervalo.",
  },
  [ApiErrorCode.SYNC_DISABLED]: {
    status: HttpStatusCode.SERVICE_UNAVAILABLE,
    message: "El receptor de sincronización no está configurado.",
  },
  [ApiErrorCode.SYNC_INVALID_CREDENTIALS]: {
    status: HttpStatusCode.UNAUTHORIZED,
    message: "La credencial del dispositivo de sincronización no es válida.",
  },
  [ApiErrorCode.SYNC_COMPANY_NOT_ALLOWED]: {
    status: HttpStatusCode.FORBIDDEN,
    message: "El dispositivo no tiene permiso para sincronizar esta empresa.",
  },
  [ApiErrorCode.SYNC_INVALID_PACKET]: {
    status: HttpStatusCode.BAD_REQUEST,
    message: "El paquete de sincronización no tiene un formato válido.",
  },
  [ApiErrorCode.SYNC_INVALID_EVENT]: {
    status: HttpStatusCode.BAD_REQUEST,
    message: "El evento de sincronización no tiene un formato válido.",
  },
  [ApiErrorCode.SYNC_PAYLOAD_TOO_LARGE]: {
    status: HttpStatusCode.PAYLOAD_TOO_LARGE,
    message: "El evento o paquete supera el tamaño máximo permitido.",
  },
  [ApiErrorCode.SYNC_EVENT_CONFLICT]: {
    status: HttpStatusCode.CONFLICT,
    message: "El evento ya está asociado a otro registro.",
  },
  [ApiErrorCode.SYNC_OPENING_PENDING]: {
    status: HttpStatusCode.CONFLICT,
    message: "Cloud aún no ha recibido la apertura de este turno.",
  },
  [ApiErrorCode.SYNC_INVALID_CLOSURE]: {
    status: HttpStatusCode.BAD_REQUEST,
    message: "La fecha de cierre es anterior a la apertura.",
  },
  [ApiErrorCode.SYNC_REFERENCE_NOT_FOUND]: {
    status: HttpStatusCode.CONFLICT,
    message: "La caja o el operador aún no están registrados en Cloud.",
  },
  [ApiErrorCode.SYNC_INVALID_ACKNOWLEDGEMENT]: {
    status: HttpStatusCode.BAD_GATEWAY,
    message: "La confirmación de Cloud es inválida o está incompleta.",
  },
  [ApiErrorCode.SYNC_CLOUD_UNAVAILABLE]: {
    status: HttpStatusCode.SERVICE_UNAVAILABLE,
    message: "Cloud no está disponible para sincronizar.",
  },
  [ApiErrorCode.SYNC_REQUEST_TIMEOUT]: {
    status: HttpStatusCode.GATEWAY_TIMEOUT,
    message: "Cloud no respondió dentro del tiempo de espera.",
  },
  [ApiErrorCode.SYNC_REMOTE_REJECTED]: {
    status: HttpStatusCode.BAD_GATEWAY,
    message: "Cloud rechazó el envío de sincronización.",
  },
  [ApiErrorCode.SYNC_PROCESSING_FAILED]: {
    status: HttpStatusCode.INTERNAL_SERVER_ERROR,
    message: "No se pudo procesar la sincronización.",
  },
} as const;

export type SyncErrorCode = keyof typeof syncErrors;

export class SyncError extends AppError {
  constructor(code: SyncErrorCode) {
    const { status, message } = syncErrors[code];
    super(message, status, code);
    this.name = "SyncError";
  }
}

export const isSyncErrorCode = (code: unknown): code is SyncErrorCode =>
  typeof code === "string" && Object.hasOwn(syncErrors, code);

export class SyncAuthenticationError extends SyncError {
  constructor() {
    super(ApiErrorCode.SYNC_INVALID_CREDENTIALS);
    this.name = "SyncAuthenticationError";
  }
}
