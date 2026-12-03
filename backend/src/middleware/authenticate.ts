import type { NextFunction, Request, Response } from "express";
import { prisma } from "../config/prisma.js";
import { AUTH_COOKIE_NAME, clearAuthCookie, verifyAuthToken } from "../utils/authCookie.js";

export async function authenticate(request: Request, response: Response, next: NextFunction) {
  const token = request.cookies[AUTH_COOKIE_NAME] as string | undefined;

  if (!token) {
    response.status(401).json({ message: "Authentication required." });
    return;
  }

  const session = verifiedSession(token);
  const user = session?.userId && await prisma.user.findFirst({
    where: { id: session.userId, isActive: true, approvedAt: { not: null }, removedAt: null, authVersion: session.version ?? 0 },
    select: { id: true, role: true, isOwner: true },
  });
  if (!user) {
    clearAuthCookie(response);
    response.status(401).json({ message: "Your session has expired. Please log in again." });
    return;
  }
  request.authUser = user;
  next();
}

function verifiedSession(token: string) {
  try { return verifyAuthToken(token); }
  catch { return null; }
}

export function requireAdmin(request: Request, response: Response, next: NextFunction) {
  if (request.authUser?.role !== "ADMIN") {
    response.status(403).json({ message: "Administrator access is required." });
    return;
  }
  next();
}
