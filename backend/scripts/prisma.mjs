import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

dotenv.config({
  path: ["../../.env.local", "../../.env", "../.env"]
    .map(path => fileURLToPath(new URL(path, import.meta.url))),
  quiet: true,
});

const args = process.argv.slice(2);
const environment = { ...process.env };
if (args[0] === "migrate" && environment.DATABASE_URL) {
  let pooled, direct;
  try {
    pooled = new URL(environment.DATABASE_URL);
    direct = new URL(environment.DATABASE_URL_UNPOOLED || pooled);
  } catch {
    throw new Error("DATABASE_URL and DATABASE_URL_UNPOOLED must be valid PostgreSQL connection URLs.");
  }
  const host = pooled.hostname.replace(/-pooler(?=\.)/i, "");
  if (!environment.DATABASE_URL_UNPOOLED && pooled.hostname.endsWith(".neon.tech")) {
    direct.hostname = host;
  }
  if (direct.hostname !== host || direct.pathname !== pooled.pathname ||
      direct.port !== pooled.port ||
      (direct.searchParams.get("schema") || "public") !== (pooled.searchParams.get("schema") || "public")) {
    throw new Error("Set DATABASE_URL_UNPOOLED to the direct connection for the same database and schema as DATABASE_URL.");
  }
  environment.DATABASE_URL = direct.toString();
}

const require = createRequire(import.meta.url);
const manifest = require.resolve("prisma/package.json");
const cli = resolve(dirname(manifest), require(manifest).bin.prisma);
const schema = fileURLToPath(new URL("../prisma/schema.prisma", import.meta.url));
const result = spawnSync(process.execPath, [cli, ...args, "--schema", schema], {
  env: environment,
  stdio: "inherit",
});
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
