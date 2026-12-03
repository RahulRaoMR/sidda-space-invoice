import { z } from "zod";

const email = z.string().trim().email("Enter a valid email address.").transform((value) => value.toLowerCase());
const mobileNumber = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s()-]/g, ""))
  .pipe(z.string().regex(/^[6-9]\d{9}$/, "Enter a valid mobile number."));

export const signupSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required.").max(100),
  email,
  mobileNumber,
  password: z.string().min(8, "Password must be at least 8 characters.").max(128),
});

export const profileSchema = signupSchema.pick({ fullName: true, mobileNumber: true });

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Password is required.").max(128),
  remember: z.boolean().optional().default(false),
});
