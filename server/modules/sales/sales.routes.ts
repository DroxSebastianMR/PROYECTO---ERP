import { Router } from "express";
import type { NextFunction, Response } from "express";
import { z } from "zod";
import { UserRole } from "@prisma/client";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { InventoryError } from "../inventory/inventory.service.js";
import { prisma } from "../../lib/prisma.js";
import { canFilterSalesByTeam } from "./sales-history-access.js";
import { requirePermission } from "../auth/permissions.js";
import { SaleError, salesService } from "./sales.service.js";

const uuid = z.string().uuid();
const companyId = (request: AuthenticatedRequest) => request.auth!.companyId;
const userId = (request: AuthenticatedRequest) => request.auth!.sub;
const role = (request: AuthenticatedRequest) => request.auth!.role as UserRole;
const fail = (cause: unknown, response: Response, next: NextFunction) => {
  if (cause instanceof z.ZodError)
    return response
      .status(400)
      .json({ message: "Datos de venta inválidos.", details: cause.flatten() });
  if (cause instanceof SaleError || cause instanceof InventoryError)
    return response.status(cause.status).json({ message: cause.message });
  next(cause);
};
const saleSchema = z.object({
  customerId: uuid.optional(),
  warehouseId: uuid,
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN", "CREDIT"]),
  cashReceived: z.number().nonnegative().max(9999999999.99).optional(),
  payments: z
    .array(
      z.object({
        method: z.enum(["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN"]),
        amount: z.coerce.number().positive(),
      }),
    )
    .min(1)
    .optional(),
  documentType: z.literal("RECEIPT"),
  idempotencyKey: z.string().uuid(),
  dueAt: z.coerce.date().optional(),
  items: z
    .array(
      z.object({
        productId: uuid,
        quantity: z.coerce.number().positive(),
        unitPrice: z.coerce.number().nonnegative(),
        discount: z.coerce.number().nonnegative().optional(),
      }),
    )
    .min(1),
});

export const salesRouter = Router();
salesRouter.get("/warehouse", requirePermission("sales.new_sale.create"), async (req, res, next) => {
  try {
    const warehouse = await prisma.warehouse.findFirst({
      where: { companyId: companyId(req as AuthenticatedRequest), isActive: true },
      orderBy: [{ isPrimary: "desc" }, { name: "asc" }, { id: "asc" }],
      select: { id: true, name: true, isPrimary: true },
    });
    res.json(warehouse);
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.get("/products", requirePermission("sales.new_sale.create"), async (req, res, next) => {
  try {
    res.json(await salesService.listProducts(companyId(req as AuthenticatedRequest)));
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.get("/customers", async (req, res, next) => {
  try {
    res.json(await salesService.listCustomers(companyId(req as AuthenticatedRequest)));
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/customers", async (req, res, next) => {
  try {
    const body = z
      .object({
        name: z.string().trim().min(2),
        document: z.string().trim().max(20).optional(),
        email: z.string().email().optional(),
        phone: z.string().max(50).optional(),
        creditLimit: z.coerce.number().nonnegative().optional(),
        creditDays: z.coerce.number().int().min(0).max(365).optional(),
      })
      .parse(req.body);
    res
      .status(201)
      .json(await salesService.createCustomer(companyId(req as AuthenticatedRequest), body));
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.get("/filter-options", async (req, res) => {
  const { companyId, role, permissions } = (req as AuthenticatedRequest).auth!;
  if (!canFilterSalesByTeam(role, permissions)) return res.sendStatus(403);

  const [sellers, warehouses] = await Promise.all([
    prisma.user.findMany({
      where: { companyId, isActive: true, role: "SALES_PURCHASING" },
      select: { id: true, fullName: true },
    }),
    prisma.warehouse.findMany({
      where: { companyId, isActive: true },
      select: { id: true, name: true },
    }),
  ]);

  res.json({ sellers: sellers.map(({ id, fullName }) => ({ id, name: fullName })), warehouses });
});

salesRouter.get("/", async (req, res, next) => {
  try {
    const auth = req as AuthenticatedRequest;
    res.json(
      await salesService.list(companyId(auth), userId(auth), role(auth), auth.auth!.permissions),
    );
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/", async (req, res, next) => {
  try {
    const auth = req as AuthenticatedRequest;
    const sale = await salesService.create(
      companyId(auth),
      userId(auth),
      saleSchema.parse(req.body),
      role(auth),
    );
    res.status(201).json(sale);
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.get("/:id", async (req, res, next) => {
  try {
    const sale = await salesService.get(
      companyId(req as AuthenticatedRequest),
      uuid.parse(req.params.id),
      userId(req as AuthenticatedRequest),
      role(req as AuthenticatedRequest),
      (req as AuthenticatedRequest).auth!.permissions,
    );
    if (!sale) return res.status(404).json({ message: "Venta no encontrada." });
    res.json(sale);
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/:id/confirm", async (req, res, next) => {
  try {
    res.json(
      await salesService.confirm(
        companyId(req as AuthenticatedRequest),
        userId(req as AuthenticatedRequest),
        uuid.parse(req.params.id),
        role(req as AuthenticatedRequest),
      ),
    );
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/:id/payments", async (req, res, next) => {
  try {
    const body = z
      .object({
        amount: z.coerce.number().positive(),
        method: z.enum(["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN", "CREDIT"]),
        reference: z.string().max(100).optional(),
      })
      .parse(req.body);
    res
      .status(201)
      .json(
        await salesService.addPayment(
          companyId(req as AuthenticatedRequest),
          uuid.parse(req.params.id),
          body,
          userId(req as AuthenticatedRequest),
          role(req as AuthenticatedRequest),
        ),
      );
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/:id/dispatch", async (req, res, next) => {
  try {
    const body = z.object({ notes: z.string().max(500).optional() }).parse(req.body);
    res.json(
      await salesService.dispatch(
        companyId(req as AuthenticatedRequest),
        userId(req as AuthenticatedRequest),
        uuid.parse(req.params.id),
        body.notes,
        role(req as AuthenticatedRequest),
      ),
    );
  } catch (error) {
    fail(error, res, next);
  }
});
salesRouter.post("/:id/returns", async (req, res, next) => {
  try {
    const body = z
      .object({
        warehouseId: uuid,
        reason: z.string().trim().min(3).max(500),
        lines: z
          .array(z.object({ saleItemId: uuid, quantity: z.coerce.number().positive() }))
          .min(1),
      })
      .parse(req.body);
    res
      .status(201)
      .json(
        await salesService.registerReturn(
          companyId(req as AuthenticatedRequest),
          userId(req as AuthenticatedRequest),
          uuid.parse(req.params.id),
          body,
          role(req as AuthenticatedRequest),
        ),
      );
  } catch (error) {
    fail(error, res, next);
  }
});
