import { Prisma } from "@prisma/client";
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { z } from "zod";
import { login, logout, me, ownerSetupStatus, resetWorkspace, setupOwner, signup, updateProfile } from "../controllers/authController.js";
import { authenticate, requireAdmin } from "../middleware/authenticate.js";
import { prisma } from "../config/prisma.js";
import { approveMember, createWorkspaceAccount, issueResetCode, listAccessRequests, removeWorkspaceAccount, requestPasswordReset, resetPassword } from "../services/accountAccessService.js";
import { HttpError } from "../utils/httpError.js";
import { workspaceAccount } from "../utils/internalAccount.js";
import { createWorkspaceAccountSchema, organizationSchema, requestResetSchema, resetPasswordSchema } from "../validation/authSchemas.js";

const organizationFields = {
  name: true, address: true, email: true, phone: true, gstin: true, msme: true, website: true, version: true,
} satisfies Prisma.OrganizationDetailsSelect;

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

export const authRouter = Router();
authRouter.use((_request, response, next) => {
  response.setHeader("Cache-Control", "private, no-store");
  next();
});

authRouter.get("/owner-setup", ownerSetupStatus);
authRouter.post("/owner-setup", authLimiter, setupOwner);
authRouter.post("/signup", authLimiter, signup);
authRouter.post("/login", authLimiter, login);
authRouter.post("/logout", logout);
authRouter.get("/me", authenticate, me);
authRouter.patch("/me", authenticate, updateProfile);
authRouter.post("/access/reset-users", authenticate, authLimiter, resetWorkspace);

authRouter.get("/login-history", authenticate, requireAdmin, async (request, response) => {
  const before = z.coerce.number().int().min(1).max(2_147_483_647).optional().parse(request.query.before);
  const pageSize = 20;
  const entries = await prisma.loginEvent.findMany({
    where: { OR: [{ userId: null }, { user: workspaceAccount }] },
    ...(before === undefined ? {} : { cursor: { id: before }, skip: 1 }),
    orderBy: [{ signedInAt: "desc" }, { id: "desc" }],
    take: pageSize + 1,
    select: { id: true, signedInAt: true, user: { select: { fullName: true, email: true } } },
  });
  const events = entries.slice(0, pageSize);
  response.json({ events, nextCursor: entries.length > pageSize ? events.at(-1)?.id ?? null : null });
});

authRouter.get("/organization", authenticate, async (_request, response) => {
  const organization = await prisma.organizationDetails.findUniqueOrThrow({
    where: { id: 1 }, select: organizationFields,
  });
  response.json({ organization });
});

authRouter.put("/organization", authenticate, requireAdmin, async (request, response) => {
  const { version, ...details } = organizationSchema.parse(request.body);
  try {
    const organization = await prisma.organizationDetails.update({
      where: { id: 1, version },
      data: { ...details, version: { increment: 1 } },
      select: organizationFields,
    });
    response.json({ organization });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") {
      throw new HttpError(409, "Someone else updated the organization details. Reload the page before saving again.");
    }
    throw error;
  }
});

authRouter.post("/password/request", authLimiter, async (request, response) => {
  await requestPasswordReset(requestResetSchema.parse(request.body).email);
  response.json({ message: "If the account can be recovered, your administrator will see the request." });
});
authRouter.post("/password/reset", authLimiter, async (request, response) => {
  const { email, code, password } = resetPasswordSchema.parse(request.body);
  await resetPassword(email, code, password);
  response.json({ message: "Password updated. Log in with your new password." });
});

authRouter.get("/access", authenticate, requireAdmin, async (_request, response) => {
  response.json(await listAccessRequests());
});
authRouter.post("/access/accounts", authenticate, requireAdmin, async (request, response) => {
  const details = createWorkspaceAccountSchema.parse(request.body);
  response.status(201).json(await createWorkspaceAccount(request.authUser!.id, details));
});
authRouter.delete("/access/accounts/:id", authenticate, requireAdmin, async (request, response) => {
  await removeWorkspaceAccount(z.uuid().parse(request.params.id), request.authUser!);
  response.status(204).end();
});
authRouter.post("/access/signups/:id/approve", authenticate, requireAdmin, async (request, response) => {
  await approveMember(z.uuid().parse(request.params.id));
  response.status(204).end();
});
authRouter.post("/access/resets/:id/issue", authenticate, requireAdmin, async (request, response) => {
  response.json(await issueResetCode(z.uuid().parse(request.params.id)));
});
