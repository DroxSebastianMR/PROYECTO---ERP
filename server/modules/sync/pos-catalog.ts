import { TaxTreatment } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { ApiErrorCode as Code } from "../../shared/errors/index.js";
import { customerCursor } from "./customer-creation.js";
import { SyncError } from "./sync.errors.js";

const catalog = z.strictObject({
  companyId: z.uuid(),
  changes: z.array(z.strictObject({
    sequence: customerCursor,
    payload: z.strictObject({
      id: z.uuid(),
      sku: z.string(), name: z.string(), barcode: z.string().nullable(),
      unit: z.string(), presentation: z.string().nullable(),
      salePrice: z.string().regex(/^\d+\.\d{2}$/), taxTreatment: z.enum(TaxTreatment),
      imageUrl: z.string().nullable(), description: z.string().nullable(),
      isActive: z.boolean(),
    }),
  })).max(100),
});

export async function applyCatalogChanges(source: string, cursor: bigint, raw: unknown) {
  const { companyId, changes } = catalog.parse(raw);
  if (!changes.length) return;
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${source}, 0))::text`;
    const feed = await tx.customerSyncCursor.upsert({
      where: { source }, create: { source }, update: {},
    });
    let next = cursor;
    for (const { sequence, payload } of changes) {
      const position = BigInt(sequence);
      if (position <= next) throw new SyncError(Code.SYNC_INVALID_ACKNOWLEDGEMENT);
      next = position;
      if (position <= feed.cursor) continue;
      const { id, ...product } = payload;
      const existing = await tx.product.findUnique({ where: { id }, select: { companyId: true } });
      if (existing && existing.companyId !== companyId)
        throw new SyncError(Code.SYNC_COMPANY_NOT_ALLOWED);
      if (existing) {
        await tx.product.update({ where: { id, companyId }, data: product });
      } else if (product.isActive) {
        await tx.product.create({ data: { id, companyId, ...product } });
      }
    }
    await tx.customerSyncCursor.updateMany({
      where: { source, cursor: { lt: next } }, data: { cursor: next },
    });
  });
}
