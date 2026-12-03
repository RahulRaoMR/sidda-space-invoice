import bcrypt from "bcrypt";
import { Prisma } from "@prisma/client";
import { prisma } from "../config/prisma.js";
import { HttpError } from "../utils/httpError.js";

const PASSWORD_SALT_ROUNDS = 12;

export type PublicUser = {
  id: string;
  fullName: string;
  email: string;
  mobileNumber: string;
  role: string;
};

const publicUserSelect = {
  id: true,
  fullName: true,
  email: true,
  mobileNumber: true,
  role: true,
} satisfies Prisma.UserSelect;

export async function registerUser(input: {
  fullName: string;
  email: string;
  mobileNumber: string;
  password: string;
}) {
  const existingUser = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } });

  if (existingUser) {
    throw new HttpError(409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);

  try {
    return await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        mobileNumber: input.mobileNumber,
        passwordHash,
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
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, "Invalid email or password.");
  }

  const { passwordHash: _passwordHash, isActive: _isActive, createdAt: _createdAt, updatedAt: _updatedAt, ...publicUser } = user;
  return publicUser;
}

export async function findPublicUser(userId: string): Promise<PublicUser | null> {
  return prisma.user.findFirst({
    where: { id: userId, isActive: true },
    select: publicUserSelect,
  });
}

export async function updatePublicUser(userId: string, details: { fullName: string; mobileNumber: string }) {
  try {
    return await prisma.user.update({
      where: { id: userId, isActive: true },
      data: { fullName: details.fullName, mobileNumber: details.mobileNumber },
      select: publicUserSelect,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(401, "Authentication required.");
    }
    throw error;
  }
}
