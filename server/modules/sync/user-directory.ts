import { Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../../lib/prisma.js";
import { passwordService } from "../auth/password.service.js";
import { userDirectory } from "./user-directory.schema.js";

const unenrolled = "!cloud-enrollment-required";
const verification = z.object({
  id: z.uuid(),
  companyId: z.uuid(),
  passwordChangedAt: z.iso.datetime(),
});

export async function applyUserDirectory(raw: unknown) {
  const { companyId, users } = userDirectory.parse(raw);
  await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtext(${"cloud-users:" + companyId}))::text`;
      const company = await tx.company.findUnique({
        where: { id: companyId },
        select: { id: true },
      });
      if (!company) throw new Error("La empresa de Cloud no existe en Local.");

      const replicas = await tx.$queryRaw<
        Array<{ userId: string; permissionCodes: string[] | null }>
      >`
      SELECT "userId", "permissionCodes" FROM "CloudUserReplica" WHERE "companyId" = ${companyId}::uuid
    `;
      const managed = new Map(
        replicas.map(({ userId, permissionCodes }) => [userId, permissionCodes]),
      );
      const received = new Set(users.map(({ id }) => id));

      for (const profile of users) {
        const { id, email, fullName, role, isActive } = profile;
        const passwordChangedAt = new Date(profile.passwordChangedAt);
        if (!managed.has(id)) {
          const created = await tx.user.createMany({
            data: {
              id,
              companyId,
              email,
              fullName,
              role,
              isActive,
              passwordChangedAt,
              passwordHash: unenrolled,
            },
            skipDuplicates: true,
          });
          if (created.count)
            await tx.$executeRaw`
          INSERT INTO "CloudUserReplica" ("userId", "companyId", "permissionCodes") VALUES (${id}::uuid, ${companyId}::uuid, ${profile.permissionCodes ?? null}::text[])
        `;
          else console.warn({ code: "SYNC_USER_IDENTITY_CONFLICT", userId: id });
          continue;
        }
        const existing = await tx.user.findUniqueOrThrow({ where: { id } });
        const conflictingEmail =
          existing.email === email ? undefined : await tx.user.findUnique({ where: { email } });
        const policyChanged =
          profile.permissionCodes !== undefined &&
          (managed.get(id) == null ||
            JSON.stringify([...profile.permissionCodes].sort()) !==
              JSON.stringify([...(managed.get(id) ?? [])].sort()));
        if (policyChanged)
          await tx.$executeRaw`UPDATE "CloudUserReplica" SET "permissionCodes" = ${profile.permissionCodes ?? null}::text[] WHERE "userId" = ${id}::uuid`;
        const reset =
          !isActive ||
          Boolean(conflictingEmail) ||
          existing.passwordChangedAt.getTime() !== passwordChangedAt.getTime();
        if (
          !reset &&
          !policyChanged &&
          existing.fullName === fullName &&
          existing.email === email &&
          existing.role === role &&
          existing.isActive === isActive
        )
          continue;
        if (reset || policyChanged || existing.role !== role)
          await tx.authSession.updateMany({
            where: { userId: id, revokedAt: null },
            data: { revokedAt: new Date() },
          });
        await tx.user.updateMany({
          where: { id, companyId },
          data: {
            email: conflictingEmail ? existing.email : email,
            fullName,
            role,
            isActive: isActive && !conflictingEmail,
            passwordChangedAt,
            ...(reset ? { passwordHash: unenrolled } : {}),
          },
        });
      }

      const removed = [...managed.keys()].filter((id) => !received.has(id));
      if (removed.length) {
        await tx.authSession.updateMany({
          where: { userId: { in: removed }, revokedAt: null },
          data: { revokedAt: new Date() },
        });
        await tx.user.updateMany({
          where: { companyId, id: { in: removed }, isActive: true },
          data: { isActive: false, passwordHash: unenrolled },
        });
      }
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, timeout: 20_000 },
  );
}

export async function verifyDownloadedUser(
  user: {
    id: string;
    companyId: string;
    email: string;
    passwordHash: string;
    passwordChangedAt: Date;
  },
  password: string,
) {
  if (user.passwordHash !== unenrolled) return passwordService.verify(password, user.passwordHash);

  try {
    const target = new URL(process.env.CLOUD_SYNC_URL ?? "");
    const key = process.env.CLOUD_SYNC_API_KEY?.trim();
    if (
      !key ||
      target.username ||
      target.password ||
      (target.protocol !== "https:" &&
        !(
          target.protocol === "http:" &&
          ["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)
        ))
    )
      return false;
    const response = await fetch(target, {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ type: "verify_local_user", id: user.id, email: user.email, password }),
      signal: AbortSignal.timeout(5_000),
      redirect: "error",
    });
    if (!response.ok) return false;
    const match = verification.safeParse(await response.json());
    if (
      !match.success ||
      match.data.id !== user.id ||
      match.data.companyId !== user.companyId ||
      new Date(match.data.passwordChangedAt).getTime() !== user.passwordChangedAt.getTime()
    )
      return false;

    const updated = await prisma.user.updateMany({
      where: {
        id: user.id,
        companyId: user.companyId,
        isActive: true,
        passwordHash: unenrolled,
        passwordChangedAt: user.passwordChangedAt,
      },
      data: { passwordHash: await passwordService.hash(password) },
    });
    return updated.count === 1;
  } catch {
    return false;
  }
}

export async function isDownloadedUser(userId: string) {
  const rows = await prisma.$queryRaw<Array<{ found: boolean }>>`
    SELECT EXISTS (SELECT 1 FROM "CloudUserReplica" WHERE "userId" = ${userId}::uuid) AS found
  `;
  return rows[0].found;
}
