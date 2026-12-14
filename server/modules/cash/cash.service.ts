import { CashSessionStatus, Prisma, SalePaymentMethod } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";

export class CashError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

const sessionInclude = {
  cashRegister: true,
  openedBy: { select: { id: true, fullName: true } },
  closedBy: { select: { id: true, fullName: true } },
} satisfies Prisma.CashSessionInclude;

const money = (value: number) => Math.round(value * 100) / 100;
export const cashService = {
  async listRegisters(companyId: string) {
    const registers = await prisma.cashRegister.findMany({
      where: { companyId, isActive: true },
      orderBy: { name: "asc" },
    });
    if (registers.length) return registers;
    return [
      await prisma.cashRegister.create({
        data: { companyId, name: "Caja principal", code: "PRINCIPAL" },
      }),
    ];
  },
  async current(companyId: string) {
    return prisma.cashSession.findFirst({
      where: { companyId, status: CashSessionStatus.OPEN },
      include: sessionInclude,
      orderBy: { openedAt: "desc" },
    });
  },
  async get(companyId: string, id: string) {
    return prisma.cashSession.findFirst({ where: { id, companyId }, include: sessionInclude });
  },
  async summary(session: {
    companyId: string;
    openedAt: Date;
    openingAmount: Prisma.Decimal | number;
  }) {
    const [cashPayments, digitalPayments, cashExpenses, manualIncome, manualExpenses] =
      await Promise.all([
        prisma.salePayment.aggregate({
          where: {
            paidAt: { gte: session.openedAt },
            method: SalePaymentMethod.CASH,
            sale: { companyId: session.companyId },
          },
          _sum: { amount: true },
        }),
        prisma.salePayment.aggregate({
          where: {
            paidAt: { gte: session.openedAt },
            method: {
              in: [
                SalePaymentMethod.BANK_TRANSFER,
                SalePaymentMethod.CARD,
                SalePaymentMethod.YAPE_PLIN,
              ],
            },
            sale: { companyId: session.companyId },
          },
          _sum: { amount: true },
        }),
        prisma.supplierPayment.aggregate({
          where: {
            paidAt: { gte: session.openedAt },
            method: "CASH",
            payable: { purchase: { companyId: session.companyId } },
          },
          _sum: { amount: true },
        }),
        prisma.cashMovement.aggregate({
          where: { cashSessionId: (session as { id?: string }).id, type: "INCOME" },
          _sum: { amount: true },
        }),
        prisma.cashMovement.aggregate({
          where: { cashSessionId: (session as { id?: string }).id, type: "EXPENSE" },
          _sum: { amount: true },
        }),
      ]);
    const openingAmount = Number(session.openingAmount);
    const cashIncome =
      Number(cashPayments._sum.amount ?? 0) + Number(manualIncome._sum.amount ?? 0);
    const digitalIncome = Number(digitalPayments._sum.amount ?? 0);
    const expenses =
      Number(cashExpenses._sum.amount ?? 0) + Number(manualExpenses._sum.amount ?? 0);
    return {
      openingAmount,
      cashIncome,
      digitalIncome,
      expenses,
      expectedAmount: money(openingAmount + cashIncome - expenses),
      totalOperational: money(openingAmount + cashIncome + digitalIncome - expenses),
    };
  },
  async listMovements(companyId: string) {
    const session = await this.current(companyId);
    if (!session) return { session: null, movements: [] };
    const [manual, salePayments, supplierPayments] = await Promise.all([
      prisma.cashMovement.findMany({
        where: { cashSessionId: session.id },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.salePayment.findMany({
        where: {
          paidAt: { gte: session.openedAt },
          method: { in: ["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN"] },
          sale: { companyId },
        },
        include: { sale: { include: { createdBy: { select: { fullName: true } } } } },
        orderBy: { paidAt: "desc" },
      }),
      prisma.supplierPayment.findMany({
        where: {
          paidAt: { gte: session.openedAt },
          method: "CASH",
          payable: { purchase: { companyId } },
        },
        include: { payable: { include: { purchase: true } } },
        orderBy: { paidAt: "desc" },
      }),
    ]);
    const movements = [
      ...manual.map((item) => ({
        id: item.id,
        type: item.type,
        description: item.description,
        amount: Number(item.amount),
        paymentMethod: item.paymentMethod,
        createdAt: item.createdAt,
        user: item.user.fullName,
        source: "MANUAL",
      })),
      ...salePayments.map((item) => ({
        id: `sale-${item.id}`,
        type: "INCOME",
        description: `Venta ${item.sale.number} · ${item.method === "CASH" ? "Movimiento físico" : "Movimiento digital"}`,
        amount: Number(item.amount),
        paymentMethod: item.method,
        createdAt: item.paidAt,
        user: item.sale.createdBy.fullName,
        source: "SALE",
      })),
      ...supplierPayments.map((item) => ({
        id: `purchase-${item.id}`,
        type: "EXPENSE",
        description: `Pago a proveedor · ${item.payable.purchase.number}`,
        amount: Number(item.amount),
        paymentMethod: item.method,
        createdAt: item.paidAt,
        user: "Sistema",
        source: "PURCHASE",
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { session, movements };
  },
  async sessionActivity(companyId: string, id: string) {
    const session = await this.get(companyId, id);
    if (!session) throw new CashError("Turno de caja no encontrado.", 404);
    const until = session.closedAt ?? new Date();
    const [manual, salePayments, supplierPayments] = await Promise.all([
      prisma.cashMovement.findMany({
        where: { cashSessionId: session.id },
        include: { user: { select: { fullName: true } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.salePayment.findMany({
        where: {
          paidAt: { gte: session.openedAt, lte: until },
          method: { in: ["CASH", "BANK_TRANSFER", "CARD", "YAPE_PLIN"] },
          sale: { companyId },
        },
        include: { sale: { include: { createdBy: { select: { fullName: true } } } } },
        orderBy: { paidAt: "desc" },
      }),
      prisma.supplierPayment.findMany({
        where: {
          paidAt: { gte: session.openedAt, lte: until },
          method: "CASH",
          payable: { purchase: { companyId } },
        },
        include: { payable: { include: { purchase: true } } },
        orderBy: { paidAt: "desc" },
      }),
    ]);
    const movements = [
      ...manual.map((item) => ({
        id: item.id,
        type: item.type,
        description: item.description,
        amount: Number(item.amount),
        paymentMethod: item.paymentMethod,
        createdAt: item.createdAt,
        user: item.user.fullName,
        source: "MANUAL",
      })),
      ...salePayments.map((item) => ({
        id: `sale-${item.id}`,
        type: "INCOME",
        description: `Venta ${item.sale.number} · ${item.method === "CASH" ? "Movimiento físico" : "Movimiento digital"}`,
        amount: Number(item.amount),
        paymentMethod: item.method,
        createdAt: item.paidAt,
        user: item.sale.createdBy.fullName,
        source: "SALE",
      })),
      ...supplierPayments.map((item) => ({
        id: `purchase-${item.id}`,
        type: "EXPENSE",
        description: `Pago a proveedor · ${item.payable.purchase.number}`,
        amount: Number(item.amount),
        paymentMethod: item.method,
        createdAt: item.paidAt,
        user: "Sistema",
        source: "PURCHASE",
      })),
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    return { session, movements };
  },
  async createMovement(
    companyId: string,
    userId: string,
    input: {
      type: "INCOME" | "EXPENSE";
      description: string;
      amount: number;
      paymentMethod: "CASH" | "BANK_TRANSFER" | "CARD" | "YAPE_PLIN";
    },
  ) {
    const session = await this.current(companyId);
    if (!session) throw new CashError("Debe abrir una caja antes de registrar movimientos.", 409);
    return prisma.$transaction(async (tx) => {
      const movement = await tx.cashMovement.create({
        data: { companyId, cashSessionId: session.id, userId, ...input },
        include: { user: { select: { fullName: true } } },
      });
      await tx.syncOutboxEvent.create({
        data: {
          type: "local_cash_movement",
          aggregateId: movement.id,
          payload: {
            companyId, cashSessionId: session.id, movementId: movement.id,
            type: input.type, description: movement.description, amount: movement.amount.toFixed(2),
            paymentMethod: movement.paymentMethod, createdAt: movement.createdAt.toISOString(),
            user: movement.user.fullName,
          },
        },
      });
      return movement;
    });
  },
  async open(
    companyId: string,
    userId: string,
    input: { cashRegisterId: string; openingAmount: number; notes?: string },
  ) {
    const [register, userOpen, registerOpen] = await Promise.all([
      prisma.cashRegister.findFirst({
        where: { id: input.cashRegisterId, companyId, isActive: true },
      }),
      prisma.cashSession.findFirst({
        where: { companyId, openedById: userId, status: CashSessionStatus.OPEN },
      }),
      prisma.cashSession.findFirst({
        where: { companyId, cashRegisterId: input.cashRegisterId, status: CashSessionStatus.OPEN },
      }),
    ]);
    if (!register) throw new CashError("Caja no vÃ¡lida.", 404);
    if (userOpen) throw new CashError("El usuario ya tiene una caja abierta.", 409);
    if (registerOpen) throw new CashError("Esta caja ya tiene una apertura activa.", 409);
    try {
      return await prisma.$transaction(async (tx) => {
        const session = await tx.cashSession.create({
          data: {
            companyId,
            cashRegisterId: register.id,
            openedById: userId,
            openingAmount: input.openingAmount,
            openingNotes: input.notes,
          },
          include: sessionInclude,
        });
        await tx.syncOutboxEvent.create({
          data: {
            type: "local_open_cash",
            aggregateId: session.id,
            payload: {
              cashSessionId: session.id,
              companyId: session.companyId,
              cashRegisterId: session.cashRegisterId,
              openedById: session.openedById,
              openedByName: session.openedBy.fullName,
              openedAt: session.openedAt.toISOString(),
              openingAmount: session.openingAmount.toFixed(2),
              openingNotes: session.openingNotes,
            },
          },
        });
        return session;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        throw new CashError("Ya existe una apertura activa para la caja o el usuario.", 409);
      }
      throw error;
    }
  },
  async close(
    companyId: string,
    userId: string,
    input: { countedAmount: number; notes?: string; ip?: string },
  ) {
    const session = await this.current(companyId);
    if (!session) throw new CashError("No existe una caja abierta para cerrar.", 409);
    const summary = await this.summary(session);
    const difference = money(input.countedAmount - summary.expectedAmount);
    if (difference !== 0 && !input.notes?.trim())
      throw new CashError("La explicaciÃ³n es obligatoria cuando existe una diferencia.");
    const closedAt = new Date();
    try {
      return await prisma.$transaction(async (tx) => {
        const closed = await tx.cashSession.update({
          where: { id: session.id, status: CashSessionStatus.OPEN },
          data: {
            status: CashSessionStatus.CLOSED,
            closedById: userId,
            closedAt,
            closingAmount: input.countedAmount,
            countedAmount: input.countedAmount,
            expectedAmount: summary.expectedAmount,
            difference,
            closingNotes: input.notes?.trim(),
            closingIp: input.ip,
          },
          include: sessionInclude,
        });
        const opening = await tx.syncOutboxEvent.findUnique({
          where: { type_aggregateId: { type: "local_open_cash", aggregateId: closed.id } },
          select: { id: true },
        });
        if (opening) {
          await tx.syncOutboxEvent.create({
            data: {
              type: "local_close_cash",
              aggregateId: closed.id,
              payload: { cashSessionId: closed.id, companyId, closedAt: closedAt.toISOString() },
            },
          });
        }
        return closed;
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
        throw new CashError("El turno ya fue cerrado.", 409);
      }
      throw error;
    }
  },
  history(companyId: string, day?: string) {
    const start = day ? new Date(day + "T00:00:00-05:00") : undefined;
    const end = start ? new Date(start.getTime() + 86_400_000) : undefined;
    return prisma.cashSession.findMany({
      where: {
        companyId,
        ...(start && end
          ? { openedAt: { lt: end }, OR: [{ closedAt: null }, { closedAt: { gte: start } }] }
          : {}),
      },
      include: sessionInclude,
      orderBy: { openedAt: "desc" },
      ...(day ? {} : { take: 50 }),
    });
  },
};
