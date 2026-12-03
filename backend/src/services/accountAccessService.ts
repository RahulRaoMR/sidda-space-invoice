import { createHash, randomBytes } from "node:crypto";
import { Prisma, type UserRole } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { workspaceAccount } from "../utils/internalAccount.js";
import { hashPassword } from "./authService.js";
import { lockWorkspaceAccess } from "./workspaceResetService.js";

const pendingMember = { role: "MEMBER", isActive: false, approvedAt: null, removedAt: null } as const;
const approvedAccount = { isActive: true, approvedAt: { not: null }, removedAt: null } as const;
const accountContact = { id: true, fullName: true, email: true, mobileNumber: true } as const;
const resetHash = (code: string) => createHash("sha256").update(code).digest("hex");
const invalidCode = () => new HttpError(400, "The reset code is invalid or expired. Ask an administrator for a new one.");

function generateCode() {
  const code = randomBytes(16).toString("hex");
  return { code, expiresAt: new Date(Date.now() + 30 * 60 * 1000) };
}

export async function createWorkspaceAccount(actorId: string, details: { fullName: string; email: string; mobileNumber: string; role: UserRole }) {
  // Only setting a password with the one-time code lets the new account sign in.
  const passwordHash = await hashPassword(randomBytes(32).toString("base64url"));
  const { code, expiresAt } = generateCode();
  try {
    await prisma.$transaction(async tx => {
      const access = await lockWorkspaceAccess(tx);
      const actor = await tx.user.findFirst({
        where: { id: actorId, role: "ADMIN", ...approvedAccount },
        select: { id: true },
      });
      if (access.ownerSetupTokenHash || !actor) throw new HttpError(403, "Administrator access is required.");
      await tx.user.create({
        data: {
          ...details, passwordHash, isActive: true, approvedAt: new Date(),
          passwordReset: { create: { tokenHash: resetHash(code), expiresAt } },
        },
        select: { id: true },
      });
    });
    return { code, expiresAt };
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new HttpError(409, "An account with this email already exists. Check New accounts for pending requests.");
    }
    throw error;
  }
}

export async function listAccessRequests() {
  const [signups, approved, resets] = await Promise.all([
    prisma.user.findMany({
      where: { ...pendingMember, ...workspaceAccount },
      select: { ...accountContact, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.user.findMany({
      where: { ...approvedAccount, ...workspaceAccount },
      select: { ...accountContact, role: true, isOwner: true },
      orderBy: [{ fullName: "asc" }, { id: "asc" }],
    }),
    prisma.passwordResetRequest.findMany({
      where: { usedAt: null, user: { ...approvedAccount, ...workspaceAccount } },
      select: {
        userId: true, requestedAt: true, expiresAt: true,
        user: { select: { fullName: true, email: true } },
      },
      orderBy: { requestedAt: "asc" },
    }),
  ]);
  return { signups, approved, resets };
}

export async function approveMember(id: string) {
  const result = await prisma.user.updateMany({
    where: { id, ...pendingMember },
    data: { isActive: true, approvedAt: new Date() },
  });
  if (!result.count) throw new HttpError(404, "This account is no longer awaiting approval.");
}

export async function removeWorkspaceAccount(id: string, actor: { id: string; isOwner: boolean }) {
  if (id === actor.id) throw new HttpError(403, "You cannot delete your own account.");

  const result = await prisma.user.updateMany({
    where: {
      id, removedAt: null, isOwner: false,
      ...(actor.isOwner ? {} : { role: "MEMBER" }),
    },
    data: { isActive: false, removedAt: new Date(), authVersion: { increment: 1 } },
  });
  if (!result.count) throw new HttpError(404, "This account cannot be deleted.");
}

export async function requestPasswordReset(email: string) {
  const user = await prisma.user.findFirst({ where: { email, ...approvedAccount }, select: { id: true } });
  if (!user) return;
  await prisma.$transaction([
    prisma.passwordResetRequest.createMany({ data: { userId: user.id }, skipDuplicates: true }),
    prisma.passwordResetRequest.updateMany({
      where: { userId: user.id, usedAt: { not: null } },
      data: { requestedAt: new Date(), tokenHash: null, expiresAt: null, usedAt: null },
    }),
  ]);
}

export async function issueResetCode(userId: string) {
  const { code, expiresAt } = generateCode();
  const result = await prisma.passwordResetRequest.updateMany({
    where: { userId, usedAt: null, user: approvedAccount },
    data: { tokenHash: resetHash(code), expiresAt },
  });
  if (!result.count) throw new HttpError(404, "No open password reset request was found.");
  return { code, expiresAt };
}

export async function resetPassword(email: string, code: string, password: string) {
  const tokenHash = resetHash(code);
  const request = await prisma.passwordResetRequest.findFirst({
    where: { tokenHash, expiresAt: { gt: new Date() }, usedAt: null, user: { email, ...approvedAccount } },
    select: { userId: true },
  });
  if (!request) throw invalidCode();

  const passwordHash = await hashPassword(password);
  await prisma.$transaction(async tx => {
    const now = new Date();
    const consumed = await tx.passwordResetRequest.updateMany({
      where: { userId: request.userId, tokenHash, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now, tokenHash: null },
    });
    if (!consumed.count) throw invalidCode();
    const changed = await tx.user.updateMany({
      where: { id: request.userId, email, ...approvedAccount },
      data: { passwordHash, authVersion: { increment: 1 } },
    });
    if (!changed.count) throw invalidCode();
  });
}
