import express, { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middleware/authenticate.js";
import { changeStatus, convertQuotation, createQuotation, editQuotation, listDocuments } from "../services/documentService.js";
import { quoteSchema, statusSchema } from "../validation/documentSchemas.js";

export const documentRouter = Router();
documentRouter.use(authenticate);
documentRouter.use(express.json({ limit: "12mb" }));
documentRouter.use((_request, response, next) => {
  response.setHeader("Cache-Control", "private, no-store");
  next();
});

documentRouter.get("/", async (request, response) => {
  response.json({ documents: await listDocuments(request.authUser!.id) });
});

documentRouter.post("/", async (request, response) => {
  const document = await createQuotation(request.authUser!.id, quoteSchema.parse(request.body));
  response.status(201).json({ document });
});

documentRouter.put("/:id", async (request, response) => {
  const id = z.uuid().parse(request.params.id);
  const document = await editQuotation(request.authUser!.id, id, quoteSchema.parse(request.body));
  response.json({ document });
});

documentRouter.post("/:id/convert", async (request, response) => {
  const id = z.uuid().parse(request.params.id);
  response.json({ document: await convertQuotation(request.authUser!.id, id) });
});

documentRouter.patch("/:id/status", async (request, response) => {
  const id = z.uuid().parse(request.params.id);
  const { status } = statusSchema.parse(request.body);
  response.json({ document: await changeStatus(request.authUser!.id, id, status) });
});

