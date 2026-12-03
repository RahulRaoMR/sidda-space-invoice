import type { Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = "siddaspace_auth";
const DAY_IN_MS = 24 * 60 * 60 * 1000;

type TokenPayload = {
  userId: string;
  role: string;
};

export function createAuthToken(payload: TokenPayload, remember: boolean) {
  return jwt.sign(payload, env.JWT_SECRET, { expiresIn: remember ? "30d" : "1d" });
}

export function setAuthCookie(response: Response, token: string, remember: boolean) {
  response.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
    ...(remember ? { maxAge: 30 * DAY_IN_MS } : {}),
  });
}

export function clearAuthCookie(response: Response) {
  response.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/",
  });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, env.JWT_SECRET) as jwt.JwtPayload & TokenPayload;
}
