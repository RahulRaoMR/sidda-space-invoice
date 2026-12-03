import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcrypt";
import { Prisma, type UserRole } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { isInternalAccount } from "../utils/internalAccount.js";
import { hashSetupToken, lockWorkspaceAccess } from "./workspaceResetService.js";

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: UserRole;
  isOwner: boolean;
  isInternal?: boolean;
};

const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  mobileNumber: true,
  role: true,
  isOwner: true,
} satisfies Prisma.UserSelect;

function displayProfile(profile: PublicUser): PublicUser {
  if (isInternalAccount(profile.email)) {
    return { ...profile, fullName: "Account", email: "", mobileNumber: "", isInternal: true };
  }
  return profile;
}

type AccountCredentials = {
  fullName: string;
  email: string;
  mobileNumber: string;
  password: string;
};

function findWorkspaceAdministrator(db: Prisma.TransactionClient) {
  return db.user.findFirst({
    where: { OR: [{ isOwner: true }, { role: "ADMIN", approvedAt: { not: null } }] },
    select: { id: true },
  });
}

export async function ownerSetupRequired() {
  const access = await prisma.workspaceAccess.findUniqueOrThrow({ where: { id: 1 } });
  return !!access.ownerSetupTokenHash || !(await findWorkspaceAdministrator(prisma));
}

export async function registerOwner(
  { setupKey, password, ...details }: AccountCredentials & { setupKey: string },
  setupToken: unknown,
) {
  const digest = (key: string) => createHash("sha256").update(key).digest();
  const hasSetupKey = !!env.OWNER_SETUP_KEY && timingSafeEqual(digest(setupKey), digest(env.OWNER_SETUP_KEY));
  const tokenHash = typeof setupToken === "string" && /^[a-f0-9]{64}$/.test(setupToken) ? hashSetupToken(setupToken) : null;
  const setupUnavailable = () => new HttpError(403, "Complete owner setup in the browser that reset the workspace or through the private local workspace.");
  if (!hasSetupKey && !tokenHash) throw setupUnavailable();
  const passwordHash = await hashPassword(password);
  const account = {
    ...details, passwordHash, role: "ADMIN" as const, isOwner: true, isActive: true, approvedAt: new Date(),
  };
  const select = { ...publicUserSelect, authVersion: true };
  try {
    return await prisma.$transaction(async tx => {
      const access = await lockWorkspaceAccess(tx);
      const validReset = tokenHash !== null && tokenHash === access.ownerSetupTokenHash &&
        access.ownerSetupExpiresAt !== null && access.ownerSetupExpiresAt > new Date();
      if (!hasSetupKey && !validReset) throw setupUnavailable();
      if (!access.ownerSetupTokenHash && await findWorkspaceAdministrator(tx)) {
        throw new HttpError(409, "Owner setup is already complete. Sign in with your account.");
      }

      const existing = await tx.user.findUnique({ where: { email: details.email }, select: { id: true } });
      const { authVersion, ...profile } = existing
        ? await tx.user.update({
            where: { id: existing.id, role: "MEMBER", isActive: false, approvedAt: null, removedAt: null },
            data: { ...account, authVersion: { increment: 1 } },
            select,
          })
        : await tx.user.create({ data: account, select });
      await tx.salesDocument.updateMany({ where: { ownerId: null }, data: { ownerId: profile.id } });
      await tx.loginEvent.create({ data: { userId: profile.id }, select: { id: true } });
      if (access.ownerSetupTokenHash) {
        await tx.workspaceAccess.update({
          where: { id: access.id },
          data: { ownerSetupTokenHash: null, ownerSetupExpiresAt: null },
        });
      }
      return { profile: displayProfile(profile), authVersion };
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002" && !(await ownerSetupRequired())) {
        throw new HttpError(409, "Owner setup is already complete. Sign in with your account.");
      }
      if (error.code === "P2002" || error.code === "P2025") {
        throw new HttpError(409, "This email already belongs to an account. Contact the workspace operator.");
      }
    }
    throw error;
  }
}

export async function registerUser(input: AccountCredentials) {
  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.$transaction(async tx => {
      const access = await lockWorkspaceAccess(tx);
      if (access.ownerSetupTokenHash || !(await findWorkspaceAdministrator(tx))) {
        throw new HttpError(409, "The workspace owner must finish setup before new accounts can be requested.");
      }
      return tx.user.create({
        data: {
          fullName: input.fullName,
          email: input.email,
          mobileNumber: input.mobileNumber,
          passwordHash,
          role: "MEMBER",
        },
        select: publicUserSelect,
      });
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      throw new HttpError(409, "An account with this email already exists.");
    }
    throw error;
  }
}

export async function authenticateUser(email: string, password: string) {
  const user = await prisma.user.findUnique({
    where: { email, removedAt: null },
    select: { ...publicUserSelect, approvedAt: true, isActive: true, passwordHash: true, authVersion: true },
  });

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }

  if (!user.approvedAt && user.role === "MEMBER") {
    throw new HttpError(403, "Your account is waiting for approval from the owner or an administrator.");
  }
  if (!user.isActive || !user.approvedAt) throw new HttpError(401, "Invalid email or password.");
  const { passwordHash: _hash, approvedAt: _approved, isActive: _active, authVersion, ...profile } = user;
  return { profile: displayProfile(profile), authVersion };
}

export async function findPublicUser(userId: string): Promise<PublicUser | null> {
  const profile = await prisma.user.findFirst({
    where: { id: userId, isActive: true, approvedAt: { not: null }, removedAt: null },
    select: publicUserSelect,
  });
  return profile ? displayProfile(profile) : null;
}

export async function updatePublicUser(userId: string, details: { fullName: string; mobileNumber: string }) {
  try {
    const profile = await prisma.user.update({
      where: { id: userId, isActive: true, approvedAt: { not: null }, removedAt: null },
      data: { fullName: details.fullName, mobileNumber: details.mobileNumber },
      select: publicUserSelect,
    });
    return displayProfile(profile);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(401, "Authentication required.");
    }
    throw error;
  }
}
