import type { Prisma } from "@prisma/client";
import { z } from "zod";
import { customerInput } from "../customers/customer-input.schema.js";
import { ApiErrorCode as Code } from "../../shared/errors/index.js";
import { SyncError } from "./sync.errors.js";

export const customerCursor = z
  .string()
  .regex(/^(0|[1-9]\d{0,18})$/)
  .pipe(z.string().refine((value) => BigInt(value) <= 9_223_372_036_854_775_807n));

export const customerCreationPayload = z.strictObject({
  customerId: z.uuid(),
  companyId: z.uuid(),
  code: z.string().min(1).max(64),
  createdAt: z.iso.datetime(),
  input: customerInput.strict(),
});

export const customerName = (input: z.infer<typeof customerInput>) =>
  input.customerType === "EMPRESA"
    ? (input.companyName?.trim() ?? "")
    : [input.firstName, input.lastName].filter(Boolean).join(" ").trim();

export const customerData = ({ documentNumber, ...input }: z.infer<typeof customerInput>) => ({
  ...input,
  document: documentNumber.trim(),
  name: customerName({ ...input, documentNumber }),
});

export async function importCustomer(
  tx: Prisma.TransactionClient,
  payload: z.infer<typeof customerCreationPayload>,
) {
  const { customerId, companyId, code, createdAt, input } = payload;
  const data = customerData(input);
  if (!data.name) throw new SyncError(Code.SYNC_INVALID_EVENT);
  const { count } = await tx.customer.createMany({
    data: { id: customerId, companyId, code, createdAt: new Date(createdAt), ...data },
    skipDuplicates: true,
  });
  if (count) return true;
  const existing = await tx.customer.findFirst({
    where: { companyId, OR: [{ id: customerId }, { document: data.document }] },
    select: { id: true },
  });
  if (existing) return false;
  throw new SyncError(Code.SYNC_EVENT_CONFLICT);
}
