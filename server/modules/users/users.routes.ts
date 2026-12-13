import { Router } from "express";
import type { NextFunction, Response } from "express";
import { UserRole } from "@prisma/client";
import { z } from "zod";
import type { AuthenticatedRequest } from "../auth/auth.middleware.js";
import { UsersError, usersService } from "./users.service.js";
import { prisma } from "../../lib/prisma.js";
import { PERMISSIONS } from "../auth/permissions.js";

const router = Router();
const idSchema = z.string().uuid();
const roleSchema = z.nativeEnum(UserRole);
const createSchema = z.object({
  fullName: z.string().trim().min(3).max(120),
  email: z.string().trim().email().max(160),
  personalEmail: z.string().trim().email().max(160).optional(),
  dni: z
    .string()
    .trim()
    .regex(/^\d{8}$/, "El DNI debe tener 8 dígitos.")
    .optional(),
  password: z.string().min(8).max(100),
  role: roleSchema,
  accessRoleId: idSchema.optional(),
  permissions: z
    .array(
      z
        .string()
        .refine(
          (permission) => PERMISSIONS.includes(permission as (typeof PERMISSIONS)[number]),
          "Permiso no válido.",
        ),
    )
    .optional(),
});
const updateSchema = z
  .object({
    fullName: z.string().trim().min(3).max(120).optional(),
    personalEmail: z.string().trim().email().max(160).nullable().optional(),
    dni: z
      .string()
      .trim()
      .regex(/^\d{8}$/, "El DNI debe tener 8 dígitos.")
      .nullable()
      .optional(),
    role: roleSchema.optional(),
    accessRoleId: idSchema.nullable().optional(),
    isActive: z.boolean().optional(),
    permissions: z
      .array(
        z
          .string()
          .refine(
            (permission) => PERMISSIONS.includes(permission as (typeof PERMISSIONS)[number]),
            "Permiso no válido.",
          ),
      )
      .optional(),
  })
  .refine((value) => Object.keys(value).length > 0, "Indica al menos un cambio.");

const requireAccessAdmin = async (
  request: AuthenticatedRequest,
  response: Response,
  next: NextFunction,
) => {
  const auth = request.auth;
  try {
    if (
      auth?.role === UserRole.ADMIN &&
      (await prisma.user.findFirst({
        where: { id: auth.sub, companyId: auth.companyId, role: UserRole.ADMIN, isActive: true },
        select: { id: true },
      }))
    ) {
      return next();
    }
    response.status(403).json({ message: "Solo administración puede modificar usuarios y roles." });
  } catch (error) {
    next(error);
  }
};

const sendError = (error: unknown, response: Response, next: NextFunction) => {
  if (error instanceof z.ZodError)
    return response
      .status(400)
      .json({ message: "Datos de usuario inválidos.", details: error.flatten() });
  if (error instanceof UsersError)
    return response.status(error.status).json({ message: error.message });
  if ((error as { code?: string }).code === "P2002")
    return response.status(409).json({ message: "Ya existe un usuario con este correo o DNI." });
  next(error);
};

router.get("/roles", async (request, response, next) => {
  try {
    response.json(await usersService.roles());
  } catch (error) {
    sendError(error, response, next);
  }
});
router.get("/permissions", async (request, response, next) => {
  try {
    response.json(usersService.permissions());
  } catch (error) {
    sendError(error, response, next);
  }
});
router.put("/roles/:role/permissions", requireAccessAdmin, (_request, response) => {
  response.status(405).json({ message: "Crea un rol personalizado para modificar accesos." });
});
router.get("/access-roles", async (request, response, next) => {
  try {
    response.json(
      await usersService.listAccessRoles((request as AuthenticatedRequest).auth!.companyId),
    );
  } catch (error) {
    sendError(error, response, next);
  }
});
router.post("/access-roles", requireAccessAdmin, async (request, response, next) => {
  try {
    const body = z
      .object({
        name: z.string().trim().min(3).max(80),
        description: z.string().trim().max(220).optional(),
        permissions: z.array(
          z
            .string()
            .refine(
              (permission) => PERMISSIONS.includes(permission as (typeof PERMISSIONS)[number]),
              "Permiso no válido.",
            ),
        ),
      })
      .parse(request.body);
    response
      .status(201)
      .json(
        await usersService.createAccessRole(
          (request as AuthenticatedRequest).auth!.companyId,
          body,
        ),
      );
  } catch (error) {
    sendError(error, response, next);
  }
});
router.get("/", async (request, response, next) => {
  try {
    const auth = request as AuthenticatedRequest;
    response.json(await usersService.list(auth.auth!.companyId));
  } catch (error) {
    sendError(error, response, next);
  }
});
router.post("/", requireAccessAdmin, async (request, response, next) => {
  try {
    const auth = request as AuthenticatedRequest;
    response
      .status(201)
      .json(await usersService.create(auth.auth!.companyId, createSchema.parse(request.body)));
  } catch (error) {
    sendError(error, response, next);
  }
});
router.patch("/:id", requireAccessAdmin, async (request, response, next) => {
  try {
    const auth = request as AuthenticatedRequest;
    response.json(
      await usersService.update(
        auth.auth!.companyId,
        auth.auth!.sub,
        idSchema.parse(request.params.id),
        updateSchema.parse(request.body),
      ),
    );
  } catch (error) {
    sendError(error, response, next);
  }
});

export const usersRouter = router;
