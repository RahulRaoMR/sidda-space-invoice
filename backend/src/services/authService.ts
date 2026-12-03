import { createHash, timingSafeEqual } from "node:crypto";
import bcrypt from "bcrypt";
import { Prisma, type UserRole } from "@prisma/client";
import { env } from "../config/env.js";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";
import { isInternalAccount } from "../utils/internalAccount.js";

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

export async function ownerSetupRequired() {
  const administrator = await prisma.user.findFirst({
    where: { OR: [{ isOwner: true }, { role: "ADMIN", approvedAt: { not: null } }] },
    select: { id: true },
  });
  return !administrator;
}

export async function registerOwner({ setupKey, password, ...details }: AccountCredentials & { setupKey: string }) {
  if (!env.OWNER_SETUP_KEY) {
    throw new HttpError(503, "Owner setup is unavailable. Set the owner setup key on the server.");
  }

  const digest = (key: string) => createHash("sha256").update(key).digest();
  if (!timingSafeEqual(digest(setupKey), digest(env.OWNER_SETUP_KEY))) {
    throw new HttpError(403, "Owner setup must be completed from the private local workspace.");
  }
  if (!(await ownerSetupRequired())) {
    throw new HttpError(409, "Owner setup is already complete. Sign in with your account.");
  }

  const passwordHash = await hashPassword(password);
  const account = {
    ...details, passwordHash, role: "ADMIN" as const, isOwner: true, isActive: true, approvedAt: new Date(),
  };
  const select = { ...publicUserSelect, authVersion: true };
  try {
    const existing = await prisma.user.findUnique({ where: { email: details.email }, select: { id: true } });
    const { authVersion, ...profile } = existing
      ? await prisma.user.update({
          where: { id: existing.id, role: "MEMBER", isActive: false, approvedAt: null, removedAt: null },
          data: { ...account, authVersion: { increment: 1 } },
          select,
        })
      : await prisma.user.create({ data: account, select });
    return { profile: displayProfile(profile), authVersion };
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
  const existingUser = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });

  if (existingUser) {
    throw new HttpError(409, "An account with this email already exists.");
  }

  const passwordHash = await hashPassword(input.password);

  try {
    return await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        mobileNumber: input.mobileNumber,
        passwordHash,
        role: "MEMBER",
      },
      select: publicUserSelect,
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
