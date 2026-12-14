import { MovementType, Prisma, WarehouseType } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { ApiErrorCode as Code } from "../../shared/errors/index.js";
import { customerCursor } from "./customer-creation.js";
import { SyncError } from "./sync.errors.js";

const quantity = z.string().regex(/^\d{1,11}(\.\d{1,3})?$/);
const inventoryFeed = z.strictObject({
  companyId: z.uuid(),
  changes: z.array(z.strictObject({
    sequence: customerCursor,
    payload: z.strictObject({
      id: z.uuid(), productId: z.uuid(), type: z.enum(MovementType),
      quantity, quantityIn: quantity, quantityOut: quantity,
      createdAt: z.iso.datetime(),
      documentRef: z.string().nullable(), reason: z.string().nullable(),
      reference: z.string().nullable(), createdById: z.uuid().nullable(),
      warehouse: z.strictObject({
        id: z.uuid(), name: z.string().min(1), code: z.string().nullable(), type: z.enum(WarehouseType),
      }),
    }),
  })).max(100),
});

async function resolveWarehouse(
  tx: Prisma.TransactionClient,
  companyId: string,
  { id, ...warehouse }: z.infer<typeof inventoryFeed>["changes"][number]["payload"]["warehouse"],
) {
  const byId = await tx.warehouse.findUnique({ where: { id } });
  if (byId) {
    if (byId.companyId !== companyId) throw new SyncError(Code.SYNC_COMPANY_NOT_ALLOWED);
    return byId.id;
  }
  const matches = await tx.warehouse.findMany({
    where: {
      companyId,
      OR: [{ name: warehouse.name }, ...(warehouse.code ? [{ code: warehouse.code }] : [])],
    },
    select: { id: true },
  });
  if (matches.length > 1) throw new SyncError(Code.SYNC_EVENT_CONFLICT);
  if (matches.length === 1) return matches[0].id;
  return (await tx.warehouse.create({ data: { id, companyId, ...warehouse }, select: { id: true } })).id;
}

export async function applyInventoryChanges(source: string, cursor: bigint, raw: unknown) {
  const { companyId, changes } = inventoryFeed.parse(raw);
  if (changes.length === 0) return;

  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${source}, 0))::text`;
    const feed = await tx.customerSyncCursor.upsert({ where: { source }, create: { source }, update: {} });

    let next = cursor;
    for (const { sequence, payload } of changes) {
      const position = BigInt(sequence);
      if (position <= next) throw new SyncError(Code.SYNC_INVALID_ACKNOWLEDGEMENT);
      next = position;
      if (position <= feed.cursor) continue;

      const { warehouse, createdById, createdAt, ...movement } = payload;
      const product = await tx.product.findFirst({
        where: { id: movement.productId, companyId }, select: { id: true },
      });
      if (!product) throw new SyncError(Code.SYNC_REFERENCE_NOT_FOUND);

      const warehouseId = await resolveWarehouse(tx, companyId, warehouse);
      const actor = createdById && await tx.user.findFirst({
        where: { id: createdById, companyId }, select: { id: true },
      });
      const inserted = await tx.inventoryMovement.createMany({
        data: { ...movement, warehouseId, createdAt: new Date(createdAt), createdById: actor ? actor.id : null },
        skipDuplicates: true,
      });
      if (!inserted.count) continue;

      const delta = new Prisma.Decimal(movement.quantityIn).minus(movement.quantityOut);
      const stock = await tx.inventoryStock.upsert({
        where: { productId_warehouseId: { productId: product.id, warehouseId } },
        create: { productId: product.id, warehouseId, quantity: delta },
        update: { quantity: { increment: delta } },
        select: { quantity: true },
      });
      await tx.inventoryMovement.update({
        where: { id: movement.id },
        data: { previousStock: stock.quantity.minus(delta), resultingStock: stock.quantity },
      });
    }

    await tx.customerSyncCursor.updateMany({ where: { source, cursor: { lt: next } }, data: { cursor: next } });
  }, { timeout: 30_000 });
}
