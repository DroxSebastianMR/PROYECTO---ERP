import { readAssignedRole } from "../auth/user-access-role.js";
import { permissionService } from "../auth/permission.service.js";
import { prisma } from "../../lib/prisma.js";
import { authRepository } from "../auth/auth.repository.js";
import { passwordService } from "../auth/password.service.js";
import { distributedRoles, type deviceLogin } from "./user-directory.schema.js";
import type { z } from "zod";

export async function listDeviceUsers(companyId: string, includePolicies: boolean) {
  const users = await prisma.user.findMany({
    where: { companyId, role: { in: [...distributedRoles] } },
    select: {
      id: true,
      email: true,
      fullName: true,
      role: true,
      isActive: true,
      passwordChangedAt: true,
      permissions: true,
    },
    orderBy: { id: "asc" },
  });
  const profiles = await Promise.all(
    users.map(async ({ permissions, ...user }) => {
      if (includePolicies)
        return {
          ...user,
          permissionCodes: await permissionService.resolveEffectivePermissions({
            ...user,
            permissions,
          }),
        };
      const assigned = await readAssignedRole(user.id);
      return assigned ? { ...user, isActive: false } : user;
    }),
  );
  return { companyId, users: profiles };
}

export async function verifyDeviceUser(companyId: string, input: z.infer<typeof deviceLogin>) {
  const user = await authRepository.findUserByEmail(input.email);
  if (
    !user ||
    user.companyId !== companyId ||
    user.id !== input.id ||
    !user.isActive ||
    !distributedRoles.some((role) => user.role === role) ||
    (user.lockedUntil && user.lockedUntil > new Date())
  )
    return null;

  if (!(await passwordService.verify(input.password, user.passwordHash))) {
    await authRepository.registerFailure(user.email, user.id);
    return null;
  }
  await authRepository.registerSuccess(user.id, user.email, undefined, undefined);
  return { id: user.id, companyId, passwordChangedAt: user.passwordChangedAt };
}
