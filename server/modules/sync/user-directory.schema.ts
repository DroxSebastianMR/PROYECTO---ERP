import { z } from "zod";

export const distributedRoles = ["SALES_PURCHASING", "WAREHOUSE"] as const;

export const userDirectory = z.object({
  companyId: z.uuid(),
  users: z.array(
    z.strictObject({
      id: z.uuid(),
      email: z.email(),
      fullName: z.string().min(1),
      role: z.enum(distributedRoles),
      isActive: z.boolean(),
      passwordChangedAt: z.iso.datetime(),
      permissionCodes: z.array(z.string()).max(250).optional(),
    }),
  ),
});

export const deviceLogin = z.strictObject({
  type: z.literal("verify_local_user"),
  id: z.uuid(),
  email: z.email().max(254),
  password: z.string().min(8).max(128),
});
