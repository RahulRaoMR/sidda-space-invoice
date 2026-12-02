import type { NextFunction, Request, Response } from "express";
import { AUTH_COOKIE_NAME, verifyAuthToken } from "../utils/authCookie.js";

export function authenticate(request: Request, response: Response, next: NextFunction) {
  const token = request.cookies[AUTH_COOKIE_NAME] as string | undefined;

  if (!token) {
    response.status(401).json({ message: "Authentication required." });
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    request.authUser = { id: payload.userId, role: payload.role as "ADMIN" };
    next();
  } catch {
    response.status(401).json({ message: "Your session has expired. Please log in again." });
  }
}
