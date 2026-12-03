import type { Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const AUTH_COOKIE_NAME = env.NODE_ENV === "development" && process.env.SIDDA_LOCAL_DEVELOPER === "1"
  ? "siddaspace_dev_auth"
  : "siddaspace_auth";
const DAY_IN_MS = 24 * 60 * 60 * 1000;
export const OWNER_SETUP_COOKIE_NAME = AUTH_COOKIE_NAME + "_owner_setup";
const ownerSetupCookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: env.NODE_ENV === "production",
  path: "/api/auth/owner-setup",
} as const;

export function setOwnerSetupCookie(response: Response, token: string, maxAge: number) {
  response.cookie(OWNER_SETUP_COOKIE_NAME, token, { ...ownerSetupCookie, maxAge });
}

export function clearOwnerSetupCookie(response: Response) {
  response.clearCookie(OWNER_SETUP_COOKIE_NAME, ownerSetupCookie);
}

type TokenPayload = {
  userId: string;
  version: number;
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
  return jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] }) as jwt.JwtPayload & Partial<TokenPayload>;
}
