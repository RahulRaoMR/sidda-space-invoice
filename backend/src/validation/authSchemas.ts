import { z } from "zod";

const email = z.string().trim().email("Enter a valid email address.").transform((value) => value.toLowerCase());
const password = z.string().min(8, "Password must be at least 8 characters.").max(128)
  .refine(value => Buffer.byteLength(value, "utf8") <= 72, "Password must be at most 72 bytes.");
const mobileNumber = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid mobile number."));

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required.").max(100),
  email,
  mobileNumber,
  password,
});

export const ownerSetupSchema = signupSchema.extend({
  setupKey: z.string().trim().max(256).optional().default(""),
});

export const profileSchema = signupSchema.pick({ fullName: true, mobileNumber: true });
export const organizationSchema = z.object({
  name: z.string().trim().min(1, "Company name is required.").max(120),
  address: z.string().trim().max(1000),
  email: z.string().trim().max(254).refine(value => !value || z.email().safeParse(value).success, "Enter a valid business email."),
  phone: z.string().trim().max(40),
  gstin: z.string().trim().max(40),
  msme: z.string().trim().max(64),
  website: z.string().trim().max(300),
  version: z.number().int().nonnegative(),
});
export const createWorkspaceAccountSchema = signupSchema.omit({ password: true }).extend({
  role: z.enum(["MEMBER", "ADMIN"]),
});
export const requestResetSchema = z.object({ email });
export const resetPasswordSchema = z.object({
  email,
  code: z.string().trim().regex(/^[0-9a-f]{32}$/i, "Enter the 32-character reset code from your administrator.").transform(value => value.toLowerCase()),
  password,
});

export const resetWorkspaceSchema = z.object({
  password: z.string().min(1, "Enter your current password.").max(128),
  confirmation: z.literal("RESET", "Type RESET to confirm."),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(128),
  remember: z.boolean().optional().default(false),
});
