import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { authenticateUser, findPublicUser, ownerSetupRequired, registerOwner, registerUser, updatePublicUser } from "../services/authService.js";
import { ownerSetupDuration, resetRegisteredUsers } from "../services/workspaceResetService.js";
import { clearAuthCookie, clearOwnerSetupCookie, createAuthToken, OWNER_SETUP_COOKIE_NAME, setAuthCookie, setOwnerSetupCookie } from "../utils/authCookie.js";
import { HttpError } from "../utils/httpError.js";
import { loginSchema, ownerSetupSchema, profileSchema, resetWorkspaceSchema, signupSchema } from "../validation/authSchemas.js";

async function startSession(response: Response, userId: string, authVersion: number, remember: boolean) {
  const token = createAuthToken({ userId, version: authVersion }, remember);
  await prisma.loginEvent.create({ data: { userId }, select: { id: true } });
  setAuthCookie(response, token, remember);
}

export async function ownerSetupStatus(_request: Request, response: Response) {
  response.json({ required: await ownerSetupRequired() });
}

export async function setupOwner(request: Request, response: Response) {
  const input = ownerSetupSchema.parse({
    ...request.body,
    setupKey: request.get("X-Sidda-Owner-Setup-Key") ?? request.body?.setupKey,
  });
  const { profile: user, authVersion } = await registerOwner(input, request.cookies[OWNER_SETUP_COOKIE_NAME]);
  const token = createAuthToken({ userId: user.id, version: authVersion }, true);
  setAuthCookie(response, token, true);
  clearOwnerSetupCookie(response);
  response.status(201).json({ user });
}

export async function signup(request: Request, response: Response, next: NextFunction) {
  try {
    const input = signupSchema.parse(request.body);
    await registerUser(input);
    response.status(201).json({ message: "Account requested. You can log in after the owner or an administrator approves it." });
  } catch (error) {
    next(error);
  }
}

export async function login(request: Request, response: Response, next: NextFunction) {
  try {
    const input = loginSchema.parse(request.body);
    const { profile: user, authVersion } = await authenticateUser(input.email, input.password);
    await startSession(response, user.id, authVersion, input.remember);
    response.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function resetWorkspace(request: Request, response: Response) {
  const { password } = resetWorkspaceSchema.parse(request.body);
  const token = await resetRegisteredUsers(request.authUser!.id, password);
  setOwnerSetupCookie(response, token, ownerSetupDuration);
  clearAuthCookie(response);
  response.status(204).end();
}

export function logout(_request: Request, response: Response) {
  clearAuthCookie(response);
  response.json({ message: "Logged out successfully." });
}

export async function me(request: Request, response: Response, next: NextFunction) {
  try {
    const user = await findPublicUser(request.authUser!.id);
    if (!user) {
      clearAuthCookie(response);
      throw new HttpError(401, "Authentication required.");
    }
    response.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(request: Request, response: Response) {
  const details = profileSchema.parse(request.body);
  const user = await updatePublicUser(request.authUser!.id, details);
  response.setHeader("Cache-Control", "private, no-store");
  response.json({ user });
}
