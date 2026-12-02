import { Prisma } from "@prisma/client";
import type { ErrorRequestHandler } from "express";
import { ZodError } from "zod";
import { HttpError } from "../utils/httpError.js";

export const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  if (error instanceof HttpError) {
    response.status(error.statusCode).json({ message: error.message });
    return;
  }

  if (error instanceof ZodError) {
    response.status(400).json({
      message: error.issues[0]?.message ?? "Please check the information you entered.",
    });
    return;
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    console.error("Database connection failed:", error.message);
    response.status(503).json({ message: "The service is temporarily unavailable. Please try again shortly." });
    return;
  }

  console.error("Unhandled server error:", error);
  response.status(500).json({ message: "Something went wrong. Please try again." });
};
