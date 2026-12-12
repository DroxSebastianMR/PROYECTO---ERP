import { Router } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { prisma } from "../../lib/prisma.js";
import { saleCreatedEvent } from "../sync/sale-created-event.js";
import { canFilterSalesByTeam, canSeeAllSales } from "./sales-history-access.js";
import { salesService } from "./sales.service.js";

export const salesRouter = Router();

salesRouter.use((req, res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return res.status(405).json({ message: "La venta se registra y gestiona desde Ventas Locales." });
  }
  next();
});

const scope = (req: AuthenticatedRequest) => {
  const { companyId, sub, role, permissions } = req.auth!;
  const onlyOwn = !canSeeAllSales(role, permissions);
  return { companyId, ...(onlyOwn ? { createdById: sub } : {}) };
};

salesRouter.get("/customers", async (req, res) => {
  res.json(await salesService.listCustomers(scope(req as AuthenticatedRequest).companyId));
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

salesRouter.get("/", async (req, res) => {
  const auth = (req as AuthenticatedRequest).auth!;
  const [native, synced] = await Promise.all([
    salesService.list(auth.companyId, auth.sub, auth.role, auth.permissions),
    prisma.cloudSale.findMany({ where: scope(req as AuthenticatedRequest), orderBy: { createdAt: "desc" } }),
  ]);
  const syncedIds = new Set(synced.map(({ saleId }) => saleId));
  const entries = [
    ...native.filter(({ id }) => !syncedIds.has(id)).map((sale) => ({ createdAt: sale.createdAt, sale })),
    ...synced.map(({ createdAt, createdById, snapshot }) => ({ createdAt, sale: { ...(snapshot as z.infer<typeof saleCreatedEvent>["payload"]["sale"]), createdById } })),
  ];
  entries.sort((left, right) => right.createdAt.getTime() - left.createdAt.getTime());
  res.json(entries.map(({ sale }) => sale));
});

salesRouter.get("/:id", async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) return res.status(400).json({ message: "Identificador de venta inválido." });
  const auth = (req as AuthenticatedRequest).auth!;
  const synced = await prisma.cloudSale.findFirst({ where: { saleId: id.data, ...scope(req as AuthenticatedRequest) } });
  const sale = synced
    ? { ...(synced.snapshot as z.infer<typeof saleCreatedEvent>["payload"]["sale"]), createdById: synced.createdById }
    : await salesService.get(auth.companyId, id.data, auth.sub, auth.role, auth.permissions);
  if (!sale) return res.status(404).json({ message: "Venta no encontrada." });
  res.json(sale);
});
