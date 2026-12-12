import "dotenv/config";
import { readFile } from "node:fs/promises";
import { MovementType, PrismaClient, TaxTreatment, UserRole } from "@prisma/client";
import { passwordService } from "../server/modules/auth/password.service.js";

type InventorySeedItem = {
  sku: string;
  name: string;
  category: string;
  presentation: string | null;
  stock: number;
  salePrice: number;
  purchasePrice: number | null;
  sourceRows: number[];
};

const prisma = new PrismaClient();
const required = [
  "SEED_COMPANY_NAME",
  "SEED_COMPANY_TAX_ID",
  "SEED_ADMIN_EMAIL",
  "SEED_ADMIN_PASSWORD",
] as const;
for (const key of required)
  if (!process.env[key]) throw new Error(`${key} is required to run the seed.`);

const IMPORT_DOCUMENT = "Inventario_Nortiva (2).xlsx";
const IMPORT_REASON = "Carga masiva de saldo actual desde Excel";
const OBSOLETE_SKUS = [
  "P001",
  "P014",
  "P038",
  "P040",
  "P050",
  "P058",
  "P060",
  "P064",
  "P115",
  "P126",
  "P127",
  "P129",
  "P130",
  "NRT-0141",
];

const loadInventory = async () => {
  const file = new URL("./data/nortiva-inventory.json", import.meta.url);
  return JSON.parse(await readFile(file, "utf8")) as InventorySeedItem[];
};

const run = async () => {
  const inventory = await loadInventory();
  if (inventory.length === 0) throw new Error("El catálogo de inventario está vacío.");

  const company = await prisma.company.upsert({
    where: { taxId: process.env.SEED_COMPANY_TAX_ID! },
    update: { name: process.env.SEED_COMPANY_NAME! },
    create: { name: process.env.SEED_COMPANY_NAME!, taxId: process.env.SEED_COMPANY_TAX_ID },
  });

  // Never overwrite an existing user's name, role or password. The bootstrap
  // account is created only on a completely new installation.
  const email = process.env.SEED_ADMIN_EMAIL!.trim().toLowerCase();
  const existingAdmin = await prisma.user.findUnique({ where: { email } });
  if (!existingAdmin) {
    const passwordHash = await passwordService.hash(process.env.SEED_ADMIN_PASSWORD!);
    await prisma.user.create({
      data: {
        email,
        fullName: process.env.SEED_ADMIN_FULL_NAME?.trim() || "KELIM TUMBAJULCA BACA",
        passwordHash,
        companyId: company.id,
        role: UserRole.ADMIN,
        emailVerifiedAt: new Date(),
      },
    });
  }

  const result = await prisma.$transaction(
    async (tx) => {
      await tx.warehouse.updateMany({
        where: { companyId: company.id, isPrimary: true },
        data: { isPrimary: false },
      });
      const warehouse = await tx.warehouse.upsert({
        where: { companyId_code: { companyId: company.id, code: "ALM-PRINCIPAL" } },
        update: { name: "Almacén Principal", isPrimary: true, isActive: true },
        create: {
          companyId: company.id,
          name: "Almacén Principal",
          code: "ALM-PRINCIPAL",
          isPrimary: true,
          isActive: true,
        },
      });

      let removedProducts = 0;
      let deactivatedProducts = 0;
      const obsoleteProducts = await tx.product.findMany({
        where: { companyId: company.id, sku: { in: OBSOLETE_SKUS } },
        select: {
          id: true,
          sku: true,
          _count: { select: { saleItems: true, purchaseItems: true } },
        },
      });
      for (const product of obsoleteProducts) {
        if (product._count.saleItems > 0 || product._count.purchaseItems > 0) {
          await tx.product.update({
            where: { id: product.id },
            data: {
              isActive: false,
              description: "Registro general o duplicado, reemplazado por variantes específicas.",
            },
          });
          deactivatedProducts += 1;
          continue;
        }
        await tx.inventoryMovement.deleteMany({ where: { productId: product.id } });
        await tx.product.delete({ where: { id: product.id } });
        removedProducts += 1;
      }

      const categories = new Map<string, string>();
      for (const name of [...new Set(inventory.map((item) => item.category))]) {
        const category = await tx.productCategory.upsert({
          where: { companyId_name: { companyId: company.id, name } },
          update: { isActive: true },
          create: { companyId: company.id, name, isActive: true },
        });
        categories.set(name, category.id);
      }

      const inventoryAlreadyLoaded = Boolean(
        await tx.inventoryMovement.findFirst({
          where: { warehouseId: warehouse.id, documentRef: IMPORT_DOCUMENT },
          select: { id: true },
        }),
      );
      let activeProducts = 0;
      let totalStock = 0;

      for (const item of inventory) {
        const hasSalePrice = item.salePrice > 0;
        if (hasSalePrice) activeProducts += 1;
        totalStock += item.stock;
        const description = hasSalePrice
          ? `Importado de ${IMPORT_DOCUMENT}, fila(s) ${item.sourceRows.join(", ")}.`
          : `Precio de venta pendiente. Importado de ${IMPORT_DOCUMENT}, fila(s) ${item.sourceRows.join(", ")}.`;
        const product = await tx.product.upsert({
          where: { companyId_sku: { companyId: company.id, sku: item.sku } },
          update: {
            name: item.name,
            categoryId: categories.get(item.category),
            unit: "UND",
            presentation: item.presentation,
            purchasePrice: item.purchasePrice,
            salePrice: item.salePrice,
            taxTreatment: TaxTreatment.TAXED,
            isActive: hasSalePrice,
            description,
          },
          create: {
            companyId: company.id,
            sku: item.sku,
            name: item.name,
            categoryId: categories.get(item.category),
            unit: "UND",
            presentation: item.presentation,
            purchasePrice: item.purchasePrice,
            salePrice: item.salePrice,
            taxTreatment: TaxTreatment.TAXED,
            isActive: hasSalePrice,
            description,
          },
        });

        if (!inventoryAlreadyLoaded) {
          await tx.inventoryStock.upsert({
            where: { productId_warehouseId: { productId: product.id, warehouseId: warehouse.id } },
            update: { quantity: item.stock, reserved: 0 },
            create: {
              productId: product.id,
              warehouseId: warehouse.id,
              quantity: item.stock,
              reserved: 0,
              minimum: 0,
            },
          });
          if (item.stock > 0) {
            await tx.inventoryMovement.create({
              data: {
                productId: product.id,
                warehouseId: warehouse.id,
                type: MovementType.INITIAL,
                quantity: item.stock,
                quantityIn: item.stock,
                quantityOut: 0,
                previousStock: 0,
                resultingStock: item.stock,
                documentRef: IMPORT_DOCUMENT,
                reason: IMPORT_REASON,
                reference: IMPORT_REASON,
              },
            });
          }
        }
      }

      return {
        warehouse: warehouse.name,
        products: inventory.length,
        activeProducts,
        pendingPrice: inventory.length - activeProducts,
        totalStock,
        stockImported: !inventoryAlreadyLoaded,
        removedProducts,
        deactivatedProducts,
      };
    },
    { maxWait: 10_000, timeout: 180_000 },
  );

  console.log(
    JSON.stringify({ company: company.name, adminPreserved: Boolean(existingAdmin), ...result }),
  );
};

run().finally(() => prisma.$disconnect());
