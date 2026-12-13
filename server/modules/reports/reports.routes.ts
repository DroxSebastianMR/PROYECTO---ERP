import { z } from "zod";
import { Router } from "express";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { requirePermission } from "../auth/permissions.js";
import { inventoryExcelReportService } from "./services/inventory-excel-report.service.js";

export const reportsRouter = Router();

reportsRouter.get(
  "/inventory.xlsx",
  requirePermission("reports.export"),
  async (request, response, next) => {
    try {
      const asList = z
        .union([z.string(), z.array(z.string())])
        .optional()
        .transform((value) => (typeof value === "string" ? [value] : (value ?? [])));
      const filters = z
        .object({
          search: z.string().max(250).optional(),
          level: z.enum(["ALL", "LOW", "AVAILABLE", "OUT"]).optional(),
          warehouses: asList,
          units: asList,
        })
        .safeParse(request.query);
      if (!filters.success) {
        response.status(400).json({ message: "Filtros de inventario inválidos." });
        return;
      }
      const workbook = await inventoryExcelReportService.create(
        (request as AuthenticatedRequest).auth!.companyId,
        filters.data,
      );
      response
        .status(200)
        .set({
          "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          "Content-Disposition": 'attachment; filename="reporte-inventario.xlsx"',
          "Content-Length": String(workbook.length),
        })
        .send(workbook);
    } catch (error) {
      next(error);
    }
  },
);
