import { readAssignedRole } from "../auth/user-access-role.js";
import { randomUUID } from "node:crypto";
import { isDownloadedUser } from "../sync/user-directory.js";
import { Prisma, UserRole } from "@prisma/client";
import { prisma } from "../../lib/prisma.js";
import { passwordService } from "../auth/password.service.js";
import { PERMISSIONS } from "../auth/permissions.js";
import { permissionService } from "../auth/permission.service.js";

export const MANAGEABLE_ROLES = Object.values(UserRole) as UserRole[];
export type ManageableRole = UserRole;
type AccessRoleRow = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  permissions: string[];
};

const roleDescriptions: Record<UserRole, readonly string[]> = {
  ADMIN: ["Acceso administrativo completo", "Gestiona usuarios, roles y permisos"],
  MANAGER: ["Supervisa todos los módulos", "Consulta indicadores y operaciones"],
  SALES_PURCHASING: ["Registra ventas propias", "Gestiona clientes y opera caja"],
  ACCOUNTANT: ["Consulta compras, ventas y caja", "Exporta reportes operativos"],
  WAREHOUSE: ["Controla stock y movimientos", "Gestiona operaciones de almacén"],
};

export class UsersError extends Error {
  constructor(
    message: string,
    public readonly status = 400,
  ) {
    super(message);
  }
}

const safeSelect = {
  id: true,
  fullName: true,
  email: true,
  personalEmail: true,
  dni: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
  permissions: true,
  directPermissions: { select: { permission: { select: { code: true } } } },
} as const;

const toSystemUser = async (user: {
  id: string;
  role: UserRole;
  permissions: string[];
  directPermissions: Array<{ permission: { code: string } }>;
}) => ({
  ...user,
  additionalPermissions: permissionService.normalize(
    user.directPermissions.map(({ permission }) => permission.code),
  ),
  accessRole: await readAssignedRole(user.id),
  permissions: await permissionService.resolveEffectivePermissions(user),
});

async function validateAssignment(
  tx: Prisma.TransactionClient,
  companyId: string,
  baseRole: UserRole,
  accessRoleId?: string | null,
) {
  if (!accessRoleId) return;
  if (baseRole === UserRole.ADMIN)
    throw new UsersError("El perfil de administrador es un rol del sistema.");
  const found = await tx.$queryRaw<
    { id: string }[]
  >`SELECT "id" FROM "AccessRole" WHERE "id" = ${accessRoleId}::uuid AND "companyId" = ${companyId}::uuid AND "isActive"`;
  if (!found.length) throw new UsersError("El rol personalizado no está disponible.", 404);
}

async function assignRole(
  tx: Prisma.TransactionClient,
  userId: string,
  accessRoleId?: string | null,
) {
  if (accessRoleId === undefined) return;
  if (accessRoleId === null) {
    await tx.$executeRaw`DELETE FROM "UserAccessRole" WHERE "userId" = ${userId}::uuid`;
    return;
  }
  await tx.$executeRaw`INSERT INTO "UserAccessRole" ("userId", "accessRoleId") VALUES (${userId}::uuid, ${accessRoleId}::uuid) ON CONFLICT ("userId") DO UPDATE SET "accessRoleId" = EXCLUDED."accessRoleId"`;
}

export const usersService = {
  async list(companyId: string) {
    const users = await prisma.user.findMany({
      where: { companyId },
      select: safeSelect,
      orderBy: [{ isActive: "desc" }, { fullName: "asc" }],
    });
    return Promise.all(users.map(toSystemUser));
  },

  async create(
    companyId: string,
    input: {
      fullName: string;
      email: string;
      personalEmail?: string;
      dni?: string;
      password: string;
      role: UserRole;
      permissions?: string[];
      accessRoleId?: string;
    },
  ) {
    const email = input.email.trim().toLowerCase();
    const personalEmail = input.personalEmail?.trim().toLowerCase() || null;
    const dni = input.dni?.trim() || null;
    const existing = await prisma.user.findFirst({
      where: {
        OR: [{ email }, ...(personalEmail ? [{ personalEmail }] : []), ...(dni ? [{ dni }] : [])],
      },
      select: { id: true },
    });
    if (existing) throw new UsersError("Ya existe un usuario con este correo o DNI.", 409);

    const passwordHash = await passwordService.hash(input.password);
    const user = await prisma.$transaction(async (tx) => {
      await validateAssignment(tx, companyId, input.role, input.accessRoleId);
      const created = await tx.user.create({
        data: {
          companyId,
          fullName: input.fullName.trim(),
          email,
          personalEmail,
          dni,
          passwordHash,
          role: input.role,
        },
        select: safeSelect,
      });
      await assignRole(tx, created.id, input.accessRoleId);
      await permissionService.replaceUserAdditionalPermissions(
        created.id,
        input.permissions ?? [],
        tx,
      );
      return created;
    });
    return toSystemUser({
      ...user,
      directPermissions: (input.permissions ?? []).map((code) => ({ permission: { code } })),
    });
  },

  async update(
    companyId: string,
    actorId: string,
    id: string,
    input: {
      fullName?: string;
      personalEmail?: string | null;
      dni?: string | null;
      role?: UserRole;
      isActive?: boolean;
      permissions?: string[];
      accessRoleId?: string | null;
    },
  ) {
    const user = await prisma.user.findFirst({
      where: { id, companyId },
      select: { id: true, role: true, isActive: true },
    });
    if (!user) throw new UsersError("Usuario no encontrado.", 404);
    if (await isDownloadedUser(id))
      throw new UsersError("Este usuario se administra en Cloud.", 409);
    if (
      id === actorId &&
      (input.isActive === false || (input.role && input.role !== UserRole.ADMIN))
    ) {
      throw new UsersError("No puedes desactivar ni quitar tu propio rol de administrador.", 409);
    }
    const removesAdmin =
      user.role === UserRole.ADMIN &&
      (input.isActive === false || (input.role && input.role !== UserRole.ADMIN));
    if (removesAdmin) {
      const admins = await prisma.user.count({
        where: { companyId, role: UserRole.ADMIN, isActive: true },
      });
      if (admins <= 1)
        throw new UsersError("Debe mantenerse al menos un administrador activo.", 409);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const targetRole = input.role ?? user.role;
      await validateAssignment(tx, companyId, targetRole, input.accessRoleId);
      const record = await tx.user.update({
        where: { id },
        data: {
          ...(input.fullName !== undefined ? { fullName: input.fullName.trim() } : {}),
          ...(input.personalEmail !== undefined
            ? { personalEmail: input.personalEmail?.trim().toLowerCase() || null }
            : {}),
          ...(input.dni !== undefined ? { dni: input.dni?.trim() || null } : {}),
          ...(input.role ? { role: input.role } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        },
        select: safeSelect,
      });
      await assignRole(tx, id, targetRole === UserRole.ADMIN ? null : input.accessRoleId);
      if (input.permissions !== undefined)
        await permissionService.replaceUserAdditionalPermissions(id, input.permissions, tx);
      return record;
    });
    const directPermissions =
      input.permissions === undefined
        ? updated.directPermissions
        : input.permissions.map((code) => ({ permission: { code } }));
    return toSystemUser({ ...updated, directPermissions });
  },

  async roles() {
    return Promise.all(
      MANAGEABLE_ROLES.map(async (role) => ({
        role,
        permissions: await permissionService.listRolePermissions(role),
        description: roleDescriptions[role],
      })),
    );
  },

  permissions() {
    return PERMISSIONS;
  },

  async updateRolePermissions(role: UserRole, permissions: string[]) {
    await permissionService.replaceRolePermissions(role, permissions);
    return {
      role,
      permissions: await permissionService.listRolePermissions(role),
      description: roleDescriptions[role],
    };
  },

  async listAccessRoles(companyId: string) {
    const roles = await prisma.$queryRaw<
      AccessRoleRow[]
    >`SELECT r."id", r."code", r."name", r."description", r."isActive", r."createdAt", r."updatedAt", COALESCE(array_agg(p."code") FILTER (WHERE p."code" IS NOT NULL), ARRAY[]::text[]) AS "permissions" FROM "AccessRole" r LEFT JOIN "AccessRolePermission" rp ON rp."accessRoleId" = r."id" LEFT JOIN "PermissionDefinition" p ON p."id" = rp."permissionId" WHERE r."companyId" = ${companyId}::uuid GROUP BY r."id" ORDER BY r."name" ASC`;
    return roles.map((role) => ({
      ...role,
      permissions: permissionService.normalize(role.permissions),
    }));
  },

  async createAccessRole(
    companyId: string,
    input: { name: string; description?: string; permissions: string[] },
  ) {
    const permissions = permissionService.normalize(input.permissions);
    const definitions = await prisma.permissionDefinition.findMany({
      where: { code: { in: permissions }, isActive: true },
      select: { id: true },
    });
    if (definitions.length !== permissions.length)
      throw new UsersError("Uno o más permisos no están habilitados.", 422);
    return prisma.$transaction(async (transaction) => {
      await transaction.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${"roles:" + companyId}))::text`;
      const duplicate = await transaction.$queryRaw<
        { id: string }[]
      >`SELECT "id" FROM "AccessRole" WHERE "companyId" = ${companyId}::uuid AND lower("name") = lower(${input.name.trim()})`;
      if (duplicate.length) throw new UsersError("Ya existe un rol con ese nombre.", 409);
      const code = "ROL-" + randomUUID().slice(0, 8).toUpperCase();
      const [role] = await transaction.$queryRaw<
        Array<Omit<AccessRoleRow, "permissions">>
      >`INSERT INTO "AccessRole" ("companyId", "code", "name", "description") VALUES (${companyId}::uuid, ${code}, ${input.name.trim()}, ${input.description?.trim() || null}) RETURNING "id", "code", "name", "description", "isActive", "createdAt", "updatedAt"`;
      if (definitions.length)
        await transaction.$executeRaw`INSERT INTO "AccessRolePermission" ("accessRoleId", "permissionId") VALUES ${Prisma.join(definitions.map(({ id }) => Prisma.sql`(${role.id}::uuid, ${id}::uuid)`))}`;
      return { ...role, permissions };
    });
  },
};
