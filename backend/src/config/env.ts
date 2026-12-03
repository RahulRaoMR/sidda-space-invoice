import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({
  path: ["../../../.env.local", "../../../.env", "../../.env"]
    .map(path => fileURLToPath(new URL(path, import.meta.url))),
  quiet: true,
});

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required."),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters."),
  OWNER_SETUP_KEY: z.string().trim().min(32, "OWNER_SETUP_KEY must be at least 32 characters.").max(256).optional(),
  PORT: z.coerce.number().int().positive().default(4000),
  CLIENT_URL: z.string().url().default("http://127.0.0.1:5173"),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid server environment:", result.error.flatten().fieldErrors);
  throw new Error("Server environment configuration is invalid.");
}

export const env = result.data;
