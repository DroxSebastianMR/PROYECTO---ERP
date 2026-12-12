import type { SaleReceipt } from "@/features/sales/types/sale.types";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";
import { calculateSaleItemProfit } from "@/features/sales/utils/sale-profit";

const peruDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const peruTimestamp = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  dateStyle: "short",
  timeStyle: "short",
});
const soles = '"S/ " #,##0.00';

export const reportDateMatches = (value: string, from: string, to: string) => {
  if (!from && !to) return true;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return false;
  const day = peruDate.format(date);
  return (!from || day >= from) && (!to || day <= to);
};

export async function exportSalesWorkbook(sales: SaleReceipt[], from: string, to: string) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  const summary = workbook.addWorksheet("Resumen");
  const detail = workbook.addWorksheet("Detalle", { views: [{ state: "frozen", ySplit: 1 }] });
  const valid = sales.filter(({ status }) => status !== "CANCELLED");
  summary.addRow(["Período", from || "Inicio", to || "Fin"]);
  summary.addRow(["Ventas vigentes", valid.length]);
  summary.addRow(["Total vendido", valid.reduce((sum, sale) => sum + sale.total, 0)]);
  summary.addRow([
    "Unidades",
    valid.reduce(
      (sum, sale) => sum + sale.items.reduce((quantity, item) => quantity + item.quantity, 0),
      0,
    ),
  ]);
  summary.addRow(["IGV", valid.reduce((sum, sale) => sum + sale.igvAmount, 0)]);
  summary.getColumn(1).width = 24;
  summary.getColumn(2).width = 18;
  summary.getColumn(3).width = 18;
  summary.getCell("B3").numFmt = soles;
  summary.getCell("B5").numFmt = soles;

  detail.addRow([
    "Venta",
    "Fecha y hora (Lima)",
    "Cliente",
    "Vendedor",
    "Producto",
    "SKU",
    "Cantidad",
    "Costo unitario",
    "Precio unitario",
    "Subtotal",
    "Rentabilidad",
    "Método de pago",
    "Estado",
  ]);
  for (const sale of sales) {
    for (const item of sale.items) {
      const date = new Date(sale.createdAt);
      detail.addRow([
        sale.number,
        Number.isFinite(date.getTime()) ? peruTimestamp.format(date) : "",
        sale.customerName,
        sale.createdBy,
        item.productName,
        item.sku,
        item.quantity,
        item.unitCost,
        item.unitPrice,
        item.subtotal,
        calculateSaleItemProfit(item),
        salePaymentMethodLabel(sale.paymentMethod),
        saleStatusLabel(sale.status),
      ]);
    }
  }
  const widths = [15, 23, 26, 26, 34, 16, 12, 16, 16, 16, 16, 21, 18];
  widths.forEach((width, index) => {
    detail.getColumn(index + 1).width = width;
  });
  for (const column of [8, 9, 10, 11]) detail.getColumn(column).numFmt = soles;
  detail.autoFilter = "A1:M1";
  for (const sheet of [summary, detail]) {
    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
    });
  }

  const data = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([data as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `reporte-ventas-${[from, to].filter(Boolean).join("-") || peruDate.format(new Date())}.xlsx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
