import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const loopbackAddresses = ["127.0.0.1", "::1", "::ffff:127.0.0.1"];
const { parsed } = dotenv.config({
  path: [".env.local", ".env", "backend/.env"].map(path => fileURLToPath(new URL(path, import.meta.url))),
  processEnv: {},
  quiet: true,
});
const ownerSetupKey = (process.env.OWNER_SETUP_KEY ?? parsed?.OWNER_SETUP_KEY)?.trim();

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api/local-developer-login": {
        target: "http://127.0.0.1:5174",
        rewrite: () => "/api/auth/login",
        bypass: request => loopbackAddresses.includes(request.socket.remoteAddress ?? "") ? undefined : false,
      },
      "/api": {
        target: "http://127.0.0.1:4000",
        configure: proxy => {
          proxy.on("proxyReq", (forward, request) => {
            const origin = request.headers.origin ?? "";
            // Only the private, same-origin development page can submit without typing the key.
            if (ownerSetupKey && request.method === "POST" && request.url === "/api/auth/owner-setup"
              && loopbackAddresses.includes(request.socket.remoteAddress ?? "")
              && /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin)
              && origin === `http://${request.headers.host}`) {
              forward.setHeader("X-Sidda-Owner-Setup-Key", ownerSetupKey);
            }
          });
        },
      },
    },
  },
});
