import type { NextFunction, Request, Response } from "express";
import { authenticateUser, findPublicUser, registerUser, updatePublicUser } from "../services/authService.js";
import { clearAuthCookie, createAuthToken, setAuthCookie } from "../utils/authCookie.js";
import { HttpError } from "../utils/httpError.js";
import { loginSchema, profileSchema, signupSchema } from "../validation/authSchemas.js";

export async function signup(request: Request, response: Response, next: NextFunction) {
  try {
    const input = signupSchema.parse(request.body);
    await registerUser(input);
    response.status(201).json({ message: "Account created successfully." });
  } catch (error) {
    next(error);
  }
}

export async function login(request: Request, response: Response, next: NextFunction) {
  try {
    const input = loginSchema.parse(request.body);
    const user = await authenticateUser(input.email, input.password);
    const token = createAuthToken({ userId: user.id, role: user.role }, input.remember);
    setAuthCookie(response, token, input.remember);
    response.json({ user });
  } catch (error) {
    next(error);
  }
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
