import { Router } from "express";
import rateLimit from "express-rate-limit";
import { login, logout, me, signup, updateProfile } from "../controllers/authController.js";
import { authenticate } from "../middleware/authenticate.js";

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { message: "Too many attempts. Please wait a few minutes and try again." },
});

export const authRouter = Router();

authRouter.post("/signup", authLimiter, signup);
authRouter.post("/login", authLimiter, login);
authRouter.post("/logout", logout);
authRouter.get("/me", authenticate, me);
authRouter.patch("/me", authenticate, updateProfile);
