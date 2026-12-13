import { Router } from "express";
import type { NextFunction, Response } from "express";
import { z } from "zod";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { cashService, CashError } from "./cash.service.js";
import { prisma } from "../../lib/prisma.js";

const uuid = z.string().uuid();
const companyId = (request: AuthenticatedRequest) => request.auth!.companyId;
const fail = (error: unknown, response: Response, next: NextFunction) => {
  if (error instanceof z.ZodError)
    return response
      .status(400)
      .json({ message: "Datos de caja invÃ¡lidos.", details: error.flatten() });
  if (error instanceof CashError)
    return response.status(error.status).json({ message: error.message });
  next(error);
};

export const cashRouter = Router();
cashRouter.get("/registers", async (req, res, next) => {
  try {
    res.json(await cashService.listRegisters(companyId(req as AuthenticatedRequest)));
  } catch (e) {
    fail(e, res, next);
  }
});
cashRouter.get("/current", async (req, res, next) => {
  try {
    const session = await cashService.current(companyId(req as AuthenticatedRequest));
    res.json(session ? { session, summary: await cashService.summary(session) } : null);
  } catch (e) {
    fail(e, res, next);
  }
});
cashRouter.get("/history", async (req, res, next) => {
  try {
    res.json(await cashService.history(companyId(req as AuthenticatedRequest)));
  } catch (e) {
    fail(e, res, next);
  }
});
cashRouter.get("/history/:id", async (req, res, next) => {
  try {
    res.json(
      await cashService.sessionActivity(
        companyId(req as AuthenticatedRequest),
        uuid.parse(req.params.id),
      ),
    );
  } catch (e) {
    fail(e, res, next);
  }
});
cashRouter.get("/movements", async (req, res, next) => {
  try {
    const company = companyId(req as AuthenticatedRequest);
    const rows = await prisma.$queryRaw<{ snapshot: { movementId: string; amount: string } }[]>`
      SELECT "snapshot" FROM "CloudCashMovement" WHERE "companyId" = ${company}::uuid
      ORDER BY "createdAt" DESC, "id" DESC LIMIT 200
    `;
    const movements = rows.map(({ snapshot: { movementId, amount, ...movement } }) => ({
      ...movement, id: movementId, amount: Number(amount), source: "MANUAL",
    }));
    res.json({ session: null, movements });
  } catch (e) {
    fail(e, res, next);
  }
});
cashRouter.get("/openings", async (req, res, next) => {
  try {
    const cashRegisterId = uuid.optional().parse(req.query.cashRegisterId);
    const openings = await prisma.cloudCashOpening.findMany({
      where: { companyId: companyId(req as AuthenticatedRequest), cashRegisterId },
      orderBy: [{ openedAt: "desc" }, { eventId: "desc" }],
      take: 50,
      select: {
        cashSessionId: true,
        cashRegisterId: true,
        cashRegisterName: true,
        openedByName: true,
        openedAt: true,
        openingAmount: true,
        openingNotes: true,
        receivedAt: true,
        closedAt: true,
      },
    });
    res.json(openings);
  } catch (error) {
    fail(error, res, next);
  }
});
cashRouter.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  res.status(405).json({ message: "Las operaciones de caja se registran desde Ventas Locales." });
});
