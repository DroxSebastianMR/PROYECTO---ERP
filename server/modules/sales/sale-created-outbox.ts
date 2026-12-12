import type { Prisma } from "@prisma/client";
export const saleEventSelection = {
  id: true,
  number: true,
  status: true,
  paymentMethod: true,
  documentType: true,
  warehouseId: true,
  total: true,
  subtotal: true,
  taxAmount: true,
  createdAt: true,
  customer: { select: { name: true, document: true } },
  createdBy: { select: { fullName: true } },
  payments: { select: { method: true, amount: true } },
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      unitPrice: true,
      unitCost: true,
      discount: true,
      subtotal: true,
      product: { select: { sku: true, name: true, unit: true } },
    },
  },
} satisfies Prisma.SaleSelect;

type SaleEventSnapshot = Prisma.SaleGetPayload<{ select: typeof saleEventSelection }>;

export async function enqueueSaleCreated(
  tx: Prisma.TransactionClient,
  sale: SaleEventSnapshot,
  companyId: string,
  userId: string,
  warehouseName: string,
) {
  await tx.syncOutboxEvent.create({
    data: {
      type: "local_sale_created",
      aggregateId: sale.id,
      payload: {
        companyId,
        createdById: userId,
        sale: {
          ...sale,
          warehouse: { name: warehouseName },
          createdAt: sale.createdAt.toISOString(),
          total: sale.total.toString(),
          subtotal: sale.subtotal.toString(),
          taxAmount: sale.taxAmount.toString(),
          payments: sale.payments.map(({ method, amount }) => ({
            method,
            amount: amount.toString(),
          })),
          items: sale.items.map((item) => ({
            ...item,
            quantity: item.quantity.toString(),
            unitPrice: item.unitPrice.toString(),
            unitCost: item.unitCost.toString(),
            discount: item.discount.toString(),
            subtotal: item.subtotal.toString(),
          })),
        },
      },
    },
  });
}
