import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcrypt";
import type { Prisma, WorkspaceAccess } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { workspaceAccount } from "../utils/internalAccount.js";

export const ownerSetupDuration = 30 * 60 * 1000;
export const hashSetupToken = (token: string) => createHash("sha256").update(token).digest("hex");

export async function lockWorkspaceAccess(tx: Prisma.TransactionClient) {
  const [access] = await tx.$queryRaw<WorkspaceAccess[]>`SELECT * FROM "workspace_access" WHERE "id" = 1 FOR UPDATE`;
  if (!access) throw new Error("Workspace access settings are missing.");
  return access;
}

export async function resetRegisteredUsers(ownerId: string, password: string) {
  return prisma.$transaction(async tx => {
    const access = await lockWorkspaceAccess(tx);
    const owner = await tx.user.findFirst({
      where: { id: ownerId, isOwner: true, isActive: true, removedAt: null, approvedAt: { not: null }, ...workspaceAccount },
      select: { passwordHash: true },
    });
    if (!owner) throw new HttpError(403, "Only the workspace owner can reset registered users.");
    if (!(await bcrypt.compare(password, owner.passwordHash))) {
      throw new HttpError(403, "The current password is incorrect.");
    }

    const token = randomBytes(32).toString("hex");
    // Document ownership and login events are detached by the foreign keys. Account reset codes are deleted.
    const localTest = env.NODE_ENV === "development" && process.env.SIDDA_LOCAL_DEVELOPER === "1";
    await tx.user.deleteMany({ where: localTest ? workspaceAccount : {} });
    await tx.workspaceAccess.update({
      where: { id: access.id },
      data: { ownerSetupTokenHash: hashSetupToken(token), ownerSetupExpiresAt: new Date(Date.now() + ownerSetupDuration) },
    });
    return token;
  });
}
