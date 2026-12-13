import { cashService } from "@/features/cash/services/cash.service";
import { saleService } from "@/features/sales/services/sale.service";
import { salePaymentMethodLabel, saleStatusLabel } from "@/features/sales/utils/sale-labels";
import { reportDateMatches } from "@/features/reports/services/sales-excel-export.service";
import type { CashSession } from "@/features/cash/types/cash.types";

const limaDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Lima",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const timestamp = new Intl.DateTimeFormat("es-PE", {
  timeZone: "America/Lima",
  dateStyle: "short",
  timeStyle: "short",
});
const dateTime = (value?: string | null) => (value ? timestamp.format(new Date(value)) : "");
const number = (value?: number | string | null) => (value == null ? null : Number(value));

export async function downloadCashDayReport(closed: CashSession) {
  if (!closed.closedAt) throw new Error("El turno todavía no tiene una fecha de cierre.");
  const day = limaDay.format(new Date(closed.closedAt));
  const [sessions, allSales, { default: ExcelJS }] = await Promise.all([
    cashService.getHistory(day),
    saleService.getSales(),
    import("exceljs"),
  ]);
  const allSessions = sessions.some(({ id }) => id === closed.id)
    ? sessions
    : [...sessions, closed];
  const activities = await Promise.all(
    allSessions.map(({ id }) => cashService.getSessionActivity(id)),
  );
  const sales = allSales.filter(({ createdAt }) => reportDateMatches(createdAt, day, day));
  const issued = sales.filter(({ status }) => status !== "DRAFT" && status !== "CANCELLED");
  const movementEntries = activities.flatMap(({ session, movements }) =>
    movements
      .filter(({ createdAt }) => reportDateMatches(createdAt, day, day))
      .map((movement) => ({ ...movement, register: session.cashRegister.name })),
  );
  const movements = [
    ...new Map(movementEntries.map((movement) => [movement.id, movement])).values(),
  ];
  const workbook = new ExcelJS.Workbook();
  const addSheet = (title: string, headers: string[], rows: (string | number | null)[][]) => {
    const sheet = workbook.addWorksheet(title, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.addRow(headers);
    sheet.addRows(rows);
    headers.forEach((header, index) => {
      sheet.getColumn(index + 1).width = Math.max(20, header.length + 4);
    });
    sheet.getRow(1).eachCell((cell) => {
      cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF1E40AF" } };
    });
  };
  addSheet(
    "Resumen",
    ["Concepto", "Valor"],
    [
      ["Día (Lima)", day],
      ["Ventas visibles para el usuario", issued.length],
      ["Total de ventas vigentes (S/)", issued.reduce((sum, sale) => sum + sale.total, 0)],
      [
        "Ingresos registrados en caja (S/)",
        movements
          .filter(({ type }) => type === "INCOME")
          .reduce((sum, item) => sum + item.amount, 0),
      ],
      [
        "Egresos registrados en caja (S/)",
        movements
          .filter(({ type }) => type === "EXPENSE")
          .reduce((sum, item) => sum + item.amount, 0),
      ],
    ],
  );
  addSheet(
    "Turnos",
    [
      "Caja",
      "Apertura",
      "Cierre",
      "Fondo",
      "Esperado",
      "Contado",
      "Diferencia",
      "Operador",
      "Observación",
    ],
    allSessions.map((session) => [
      session.cashRegister.name,
      dateTime(session.openedAt),
      dateTime(session.closedAt),
      number(session.openingAmount),
      number(session.expectedAmount),
      number(session.countedAmount),
      number(session.difference),
      session.closedBy?.fullName ?? session.openedBy.fullName,
      session.closingNotes ?? "",
    ]),
  );
  addSheet(
    "Movimientos de caja",
    [
      "Fecha y hora",
      "Caja",
      "Tipo",
      "Descripción",
      "Forma de pago",
      "Importe (S/)",
      "Usuario",
      "Origen",
    ],
    movements.map((movement) => [
      dateTime(movement.createdAt),
      movement.register,
      movement.type === "INCOME" ? "Ingreso" : "Egreso",
      movement.description,
      movement.paymentMethod,
      movement.amount,
      movement.user,
      movement.source,
    ]),
  );
  addSheet(
    "Ventas",
    ["Comprobante", "Fecha y hora", "Cliente", "Vendedor", "Pago", "Estado", "Total (S/)"],
    sales.map((sale) => [
      sale.number,
      dateTime(sale.createdAt),
      sale.customerName,
      sale.createdBy,
      salePaymentMethodLabel(sale.paymentMethod),
      saleStatusLabel(sale.status),
      sale.total,
    ]),
  );
  addSheet(
    "Productos vendidos",
    ["Comprobante", "SKU", "Producto", "Cantidad", "Precio unitario", "Subtotal"],
    issued.flatMap((sale) =>
      sale.items.map((item) => [
        sale.number,
        item.sku,
        item.productName,
        item.quantity,
        item.unitPrice,
        item.subtotal,
      ]),
    ),
  );
  const data = await workbook.xlsx.writeBuffer();
  const url = URL.createObjectURL(
    new Blob([data as BlobPart], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `reporte-del-dia-${day}.xlsx`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1_000);
}
