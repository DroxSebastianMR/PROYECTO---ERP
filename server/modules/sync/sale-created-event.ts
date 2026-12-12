import { SaleDocumentType, SalePaymentMethod, SaleStatus } from "@prisma/client";
import { z } from "zod";

const uuid = z.uuid().transform((id) => id.toLowerCase());
const decimal = z.string().max(32).regex(/^-?\d+(?:\.\d+)?$/);
const text = z.string().max(256);
const payment = z.enum(SalePaymentMethod);

export const saleCreatedEvent = z.strictObject({
  id: uuid,
  type: z.literal("local_sale_created"),
  version: z.literal(1),
  payload: z.strictObject({
    companyId: uuid,
    createdById: uuid,
    sale: z.strictObject({
      id: uuid,
      number: text,
      status: z.enum(SaleStatus),
      paymentMethod: payment,
      documentType: z.enum(SaleDocumentType),
      warehouseId: uuid.nullable(),
      warehouse: z.strictObject({ name: text }).optional(),
      createdAt: z.iso.datetime(),
      total: decimal,
      subtotal: decimal,
      taxAmount: decimal,
      customer: z.strictObject({ name: text, document: text.nullable() }).nullable(),
      createdBy: z.strictObject({ fullName: text }),
      payments: z.array(z.strictObject({ method: payment, amount: decimal })),
      items: z.array(z.strictObject({
        id: uuid,
        productId: uuid,
        quantity: decimal,
        unitPrice: decimal,
        unitCost: decimal,
        discount: decimal,
        subtotal: decimal,
        product: z.strictObject({ sku: text, name: text, unit: text }),
      })).min(1),
    }),
  }),
});
