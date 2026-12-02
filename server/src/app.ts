import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { documentRouter } from "./routes/documentRoutes.js";
import { authRouter } from "./routes/authRoutes.js";

export const app = express();

app.disable("x-powered-by");
app.use(cors({ origin: env.CLIENT_URL, credentials: true }));

app.use(cookieParser());

app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/api/documents", documentRouter);
app.use("/api/auth", express.json({ limit: "20kb" }), authRouter);

app.use((_request, response) => {
  response.status(404).json({ message: "Route not found." });
});

app.use(errorHandler);
