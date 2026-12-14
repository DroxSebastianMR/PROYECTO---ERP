import { customerCreationPayload, customerCursor, importCustomer } from "./customer-creation.js";
import {
  ApiErrorCode as Code,
  HttpStatusCode as Status,
  createErrorResponse,
} from "../../shared/errors/index.js";
import { SyncAuthenticationError, SyncError } from "./sync.errors.js";
import type { ErrorRequestHandler } from "express";
import { createHash, timingSafeEqual } from "node:crypto";
import { Prisma } from "@prisma/client";
import { json, Router } from "express";
import { z } from "zod";
import { saleCreatedEvent } from "./sale-created-event.js";
import { deviceLogin } from "./user-directory.schema.js";
import { listDeviceUsers, verifyDeviceUser } from "./user-directory.js";
import { prisma } from "../../lib/prisma.js";

const credentials = z.object({
  key: z.string().min(32),
  companyId: z.uuid().transform((id) => id.toLowerCase()),
});
const rawKey = process.env.CLOUD_SYNC_API_KEY?.trim();
const rawCompany = process.env.CLOUD_SYNC_COMPANY_ID?.trim();
const parsedConfig =
  rawKey || rawCompany ? credentials.safeParse({ key: rawKey, companyId: rawCompany }) : undefined;
if (parsedConfig && !parsedConfig.success) throw new SyncError(Code.SYNC_CONFIGURATION_INVALID);
const config = parsedConfig?.data;
const hash = (value: string) => createHash("sha256").update(value).digest();
const keyHash = config && hash(config.key);

const uuid = z.uuid().transform((id) => id.toLowerCase());
const openingEvent = z.strictObject({
  id: uuid,
  type: z.literal("local_open_cash"),
  version: z.literal(1),
  payload: z.strictObject({
    cashSessionId: uuid,
    companyId: uuid,
    cashRegisterId: uuid,
    openedById: uuid,
    openedByName: z.string().trim().min(1).max(120).optional(),
    openedAt: z.iso.datetime(),
    openingAmount: z
      .string()
      .regex(/^\d{1,10}\.\d{2}$/)
      .refine((amount) => Number(amount) > 0),
    openingNotes: z.string().max(500).nullable(),
  }),
});

const closingEvent = z.strictObject({
  id: uuid,
  type: z.literal("local_close_cash"),
  version: z.literal(1),
  payload: z.strictObject({
    cashSessionId: uuid,
    companyId: uuid,
    closedAt: z.iso.datetime(),
  }),
});
const customerCreatedEvent = z.strictObject({
  id: uuid,
  type: z.literal("local_customer_created"),
  version: z.literal(1),
  payload: customerCreationPayload,
});
const cashMovementEvent = z.strictObject({
  id: uuid,
  type: z.literal("local_cash_movement"),
  version: z.literal(1),
  payload: z.strictObject({
    companyId: uuid,
    cashSessionId: uuid,
    movementId: uuid,
    type: z.enum(["INCOME", "EXPENSE"]),
    description: z.string().min(3).max(250),
    amount: z
      .string()
      .regex(/^\d{1,10}\.\d{2}$/)
      .refine((amount) => Number(amount) > 0),
    paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN"]),
    createdAt: z.iso.datetime(),
    user: z.string().min(1).max(120),
  }),
});
const syncEvent = z.discriminatedUnion("type", [
  openingEvent,
  closingEvent,
  saleCreatedEvent,
  customerCreatedEvent,
  cashMovementEvent,
]);

const syncBatch = z
  .strictObject({
    version: z.literal(1),
    events: z.array(z.unknown()).max(100),
    customerCursor: customerCursor.optional(),
    catalogCursor: customerCursor.optional(),
    inventoryCursor: customerCursor.optional(),
    includeUserDirectory: z.boolean().optional(),
  })
  .refine(({ events, customerCursor }) => events.length > 0 || customerCursor !== undefined);

async function processEvent(
  event: z.infer<typeof syncEvent>,
  allowedCompanyId: string,
): Promise<{ status: Status }> {
  const { id, payload } = event;
  if (payload.companyId !== allowedCompanyId) throw new SyncError(Code.SYNC_COMPANY_NOT_ALLOWED);

  if (event.type === "local_customer_created") {
    const created = await importCustomer(prisma, event.payload);
    return { status: created ? Status.CREATED : Status.OK };
  }

  if (event.type === "local_sale_created") {
    const { sale, companyId, createdById } = event.payload;
    const payloadHash = hash(JSON.stringify(event.payload)).toString("hex");
    const inserted = await prisma.cloudSale.createMany({
      data: {
        eventId: id,
        saleId: sale.id,
        companyId,
        createdById,
        createdAt: new Date(sale.createdAt),
        payloadHash,
        snapshot: sale,
      },
      skipDuplicates: true,
    });
    if (inserted.count) return { status: Status.CREATED };
    const known = await prisma.cloudSale.findUnique({
      where: { eventId: id },
      select: { payloadHash: true },
    });
    if (known?.payloadHash !== payloadHash) throw new SyncError(Code.SYNC_EVENT_CONFLICT);
    return { status: Status.OK };
  }

  if (event.type === "local_close_cash") {
    const { cashSessionId, companyId, closedAt: closedAtIso } = event.payload;
    const closedAt = new Date(closedAtIso);
    const opening = await prisma.cloudCashOpening.findFirst({
      where: { cashSessionId, companyId },
      select: { openedAt: true },
    });
    if (!opening) throw new SyncError(Code.SYNC_OPENING_PENDING);
    if (closedAt < opening.openedAt) throw new SyncError(Code.SYNC_INVALID_CLOSURE);

    try {
      const updated = await prisma.cloudCashOpening.updateMany({
        where: { cashSessionId, companyId, closedAt: null },
        data: { closedAt, closeEventId: id },
      });
      if (updated.count) return { status: Status.OK };
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new SyncError(Code.SYNC_EVENT_CONFLICT);
      }
      throw error;
    }

    const known = await prisma.cloudCashOpening.findFirst({
      where: { cashSessionId, companyId, closeEventId: id, closedAt },
      select: { closeEventId: true },
    });
    if (!known) throw new SyncError(Code.SYNC_EVENT_CONFLICT);
    return { status: Status.OK };
  }

  if (event.type === "local_cash_movement") {
    const { companyId, cashSessionId, movementId, createdAt } = event.payload;
    const opening = await prisma.cloudCashOpening.findFirst({
      where: { companyId, cashSessionId },
      select: { openedAt: true, closedAt: true },
    });
    if (!opening) throw new SyncError(Code.SYNC_OPENING_PENDING);
    const occurredAt = new Date(createdAt);
    if (occurredAt < opening.openedAt || (opening.closedAt && occurredAt > opening.closedAt))
      throw new SyncError(Code.SYNC_INVALID_EVENT);
    const snapshot = JSON.stringify(event.payload);
    const inserted = await prisma.$executeRaw`
      INSERT INTO "CloudCashMovement" ("id", "companyId", "cashSessionId", "createdAt", "snapshot")
      VALUES (${movementId}::uuid, ${companyId}::uuid, ${cashSessionId}::uuid, ${occurredAt}, ${snapshot}::jsonb)
      ON CONFLICT ("id") DO NOTHING
    `;
    if (inserted) return { status: Status.CREATED };
    const [known] = await prisma.$queryRaw<{ matches: boolean }[]>`
      SELECT "snapshot" = ${snapshot}::jsonb AS "matches"
      FROM "CloudCashMovement" WHERE "id" = ${movementId}::uuid AND "companyId" = ${companyId}::uuid
    `;
    if (!known?.matches) throw new SyncError(Code.SYNC_EVENT_CONFLICT);
    return { status: Status.OK };
  }

  const openingPayload = event.payload;
  const openedAt = new Date(openingPayload.openedAt);
  const openingAmount = new Prisma.Decimal(openingPayload.openingAmount);
  const { cashSessionId, companyId, cashRegisterId, openedById, openingNotes } = openingPayload;
  const [register, operator] = await Promise.all([
    prisma.cashRegister.findFirst({
      where: { id: cashRegisterId, companyId },
      select: { name: true },
    }),
    prisma.user.findFirst({ where: { id: openedById, companyId }, select: { fullName: true } }),
  ]);
  const openedByName = operator?.fullName ?? openingPayload.openedByName;
  if (!register || !openedByName) {
    throw new SyncError(Code.SYNC_REFERENCE_NOT_FOUND);
  }

  const inserted = await prisma.cloudCashOpening.createMany({
    data: {
      eventId: id,
      cashSessionId,
      companyId,
      cashRegisterId,
      openedById,
      openedAt,
      openingAmount,
      openingNotes,
      cashRegisterName: register.name,
      openedByName,
    },
    skipDuplicates: true,
  });
  if (inserted.count) return { status: Status.CREATED };

  const known = await prisma.cloudCashOpening.findUnique({ where: { eventId: id } });
  if (
    !known ||
    known.cashSessionId !== cashSessionId ||
    known.companyId !== companyId ||
    known.cashRegisterId !== cashRegisterId ||
    known.openedById !== openedById ||
    known.openedAt.getTime() !== openedAt.getTime() ||
    !known.openingAmount.equals(openingAmount) ||
    known.openingNotes !== openingNotes
  ) {
    throw new SyncError(Code.SYNC_EVENT_CONFLICT);
  }
  return { status: Status.OK };
}

export const syncEventRouter = Router();

syncEventRouter.post(
  "/",
  (request, response, next) => {
    if (!config || !keyHash) throw new SyncError(Code.SYNC_DISABLED);
    const authorization = request.get("authorization");
    if (
      !authorization?.startsWith("Bearer ") ||
      !timingSafeEqual(hash(authorization.slice(7)), keyHash)
    ) {
      throw new SyncAuthenticationError();
    }

    next();
  },
  json({ limit: "1mb" }),
  async (request, response) => {
    if (!config) throw new SyncError(Code.SYNC_DISABLED);
    const login = deviceLogin.safeParse(request.body);
    if (login.success) {
      const proof = await verifyDeviceUser(config.companyId, login.data);
      return proof
        ? response.json(proof)
        : response.status(401).json({ message: "Acceso inválido." });
    }
    const batch = syncBatch.safeParse(request.body);
    if (batch.success) {
      const events = batch.data.events.map((entry) => {
        const id = z.object({ id: uuid }).safeParse(entry);
        return { id: id.success ? id.data.id : null, parsed: syncEvent.safeParse(entry) };
      });
      const ids = events.map(({ id }) => id);
      if (ids.includes(null) || new Set(ids).size !== ids.length) {
        throw new SyncError(Code.SYNC_INVALID_PACKET);
      }

      // Keep package order so a cash closure can follow its opening in this request.
      const results = [];
      for (const { id, parsed } of events) {
        if (!parsed.success) {
          results.push({ id, ...eventFailure(new SyncError(Code.SYNC_INVALID_EVENT)) });
          continue;
        }
        try {
          const result = await processEvent(parsed.data, config.companyId);
          results.push({ id, ...result });
        } catch (error) {
          results.push({ id, ...eventFailure(error) });
        }
      }
      const { customerCursor, catalogCursor: catalogCursorValue, inventoryCursor } = batch.data;
      if (customerCursor === undefined) return response.json({ results });
      const [changes, directory, catalogChanges, inventoryChanges] = await Promise.all([
        readSyncFeed("customers", () =>
          prisma.customerSyncChange.findMany({
            where: { companyId: config.companyId, sequence: { gt: BigInt(customerCursor) } },
            orderBy: { sequence: "asc" },
            take: 100,
          }),
        ),
        batch.data.includeUserDirectory
          ? readSyncFeed("users", () =>
              listDeviceUsers(config.companyId, request.get("X-Clienty-User-Directory") === "2"),
            )
          : undefined,
        catalogCursorValue === undefined
          ? undefined
          : readSyncFeed(
              "catalog",
              () => prisma.$queryRaw<{ sequence: string; payload: unknown }[]>`
              SELECT "sequence"::text, "payload" FROM "PosCatalogChange"
              WHERE "companyId" = ${config.companyId}::uuid AND "sequence" > ${BigInt(catalogCursorValue)}
              ORDER BY "sequence" LIMIT 100`,
            ),
        inventoryCursor === undefined
          ? undefined
          : readSyncFeed(
              "inventory",
              () => prisma.$queryRaw<{ sequence: string; payload: unknown }[]>`
              SELECT "sequence"::text, "payload" FROM "PosInventoryChange"
              WHERE "companyId" = ${config.companyId}::uuid AND "sequence" > ${BigInt(inventoryCursor)}
              ORDER BY "sequence" LIMIT 100`,
            ),
      ]);
      if (directory) response.set("Cache-Control", "no-store");
      return response.json({
        results,
        ...(directory ? { userDirectory: directory } : {}),
        ...(catalogChanges
          ? { catalog: { companyId: config.companyId, changes: catalogChanges } }
          : {}),
        ...(inventoryChanges
          ? { inventory: { companyId: config.companyId, changes: inventoryChanges } }
          : {}),
        ...(changes
          ? {
              customerChanges: changes.map(({ sequence, payload }) => ({
                sequence: sequence.toString(),
                payload,
              })),
            }
          : {}),
      });
    }

    // Continue receiving existing single-event senders during deployment.
    const event = syncEvent.safeParse(request.body);
    if (!event.success) throw new SyncError(Code.SYNC_INVALID_PACKET);
    const result = await processEvent(event.data, config.companyId);
    return response.status(result.status).json({ id: event.data.id });
  },
);

async function readSyncFeed<T>(feed: string, read: () => PromiseLike<T>) {
  try {
    return await read();
  } catch (error) {
    console.error({ feed, code: normalizeSyncError(error).code });
    return undefined;
  }
}

const eventFailure = (error: unknown) => {
  const failure = normalizeSyncError(error);
  return { status: failure.status, code: failure.code, message: failure.message };
};

function normalizeSyncError(error: unknown): SyncError {
  if (error instanceof SyncError) return error;
  if (error && typeof error === "object" && "type" in error) {
    if (error.type === "entity.too.large") return new SyncError(Code.SYNC_PAYLOAD_TOO_LARGE);
    if (error.type === "entity.parse.failed") return new SyncError(Code.SYNC_INVALID_PACKET);
  }
  console.error({
    code: Code.SYNC_PROCESSING_FAILED,
    name: error instanceof Error ? error.name : "Error",
  });
  return new SyncError(Code.SYNC_PROCESSING_FAILED);
}

const syncErrorHandler: ErrorRequestHandler = (error, request, response, next) => {
  if (response.headersSent) return next(error);
  const failure = normalizeSyncError(error);
  response.status(failure.status).json(createErrorResponse(failure, { path: request.path }));
};
syncEventRouter.use(syncErrorHandler);
