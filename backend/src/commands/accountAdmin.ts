import { randomBytes } from "node:crypto";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import "../config/env.js";
import { prisma } from "../config/prisma.js";
import { issueResetCode, requestPasswordReset } from "../services/accountAccessService.js";
import { hashPassword, ownerSetupRequired } from "../services/authService.js";
import { requestResetSchema, signupSchema } from "../validation/authSchemas.js";

async function runAccountAdminCommand() {
  const [command, emailValue, fullName, mobileNumber] = process.argv.slice(2);
  if (command === "create" || command === "prepare-owner") {
    const isOwner = command === "prepare-owner";
    if (isOwner && !(await ownerSetupRequired())) {
      throw new Error("The workspace is already set up. Sign in with the existing owner or administrator account.");
    }

    const password = randomBytes(24).toString("base64url");
    const { password: initialPassword, ...profile } = signupSchema.parse({
      email: emailValue, fullName, mobileNumber, password,
    });
    const passwordHash = await hashPassword(initialPassword);
    const data = {
      ...profile, passwordHash, role: "ADMIN" as const, isOwner, isActive: !isOwner,
      approvedAt: isOwner ? null : new Date(),
    };
    const existing = isOwner && await prisma.user.findUnique({
      where: { email: profile.email },
      select: { id: true, authVersion: true },
    });
    if (existing) {
      const updated = await prisma.user.updateMany({
        where: {
          ...existing, isActive: false, approvedAt: null, removedAt: null, OR: [{ role: "MEMBER" }, { isOwner: true }],
        },
        data: { ...data, authVersion: { increment: 1 } },
      });
      if (!updated.count) throw new Error("This account cannot be prepared as the owner.");
    } else {
      await prisma.user.create({ data, select: { id: true } });
    }
    console.log(isOwner ? "Owner account ready. Sign in on the Owner Login page." : "Administrator created. Sign in with the email and initial password.");
    console.log("Initial password:", initialPassword);
    return;
  }

  const { email } = requestResetSchema.parse({ email: emailValue });
  const user = await prisma.user.findUnique({ where: { email, removedAt: null }, select: { id: true, role: true, isActive: true, approvedAt: true } });
  if (!user) throw new Error("Create the account before running this command.");

  if (command === "grant") {
    await prisma.user.update({
      where: { id: user.id, removedAt: null },
      data: { role: "ADMIN", isActive: true, approvedAt: user.approvedAt ?? new Date() },
    });
    console.log("Account approved as a workspace administrator.");
  } else if (command === "reset" && user.role === "ADMIN" && user.isActive && user.approvedAt) {
    await requestPasswordReset(email);
    const { code, expiresAt } = await issueResetCode(user.id);
    console.log("One-time reset code:", code);
    console.log("Expires at:", expiresAt.toISOString());
  } else {
    throw new Error("The reset command requires an existing, approved administrator account.");
  }
}

try {
  await runAccountAdminCommand();
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    console.error(process.argv[2] === "prepare-owner"
      ? "The workspace already has a prepared owner account."
      : "An account with this email already exists. Use auth:make-admin after verifying the existing account belongs to the administrator.");
  } else if (error instanceof ZodError) {
    console.error(error.issues[0]?.message ?? "Check the account details.");
  } else {
    console.error(error instanceof Error && error.constructor === Error ? error.message : "Could not complete the administrator command. Check the email and database setup.");
  }
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
