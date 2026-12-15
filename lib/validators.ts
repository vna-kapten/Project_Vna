import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8)
});

export const setupSchema = z.object({
  ratio: z.enum(["4:5", "16:9"]),
  mode: z.enum(["normal", "underwater", "anti_silau", "astro"]),
  lens: z.enum(["ultrawide", "wide", "tele_2x"])
});

export const photoUploadSchema = z.object({
  dataUrl: z.string().regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/).max(28_000_000),
  ratio: z.enum(["4:5", "16:9"]),
  sessionId: z.string().uuid().optional(),
  slotNumber: z.number().int().min(1).max(6).optional(),
  capturedAt: z.string().datetime().optional(),
  filterApplied: z.string().max(40).optional(),
  iso: z.number().int().min(50).max(6400).optional(),
  lens: z.string().max(40).optional(),
  mode: z.enum(["normal", "underwater", "anti_silau", "astro"]).optional(),
  width: z.number().int().positive().max(12000).optional(),
  height: z.number().int().positive().max(12000).optional(),
  metadata: z.record(z.string()).optional()
});

export const createUserSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().email().max(255),
  password: z.string().min(12).max(128),
  role: z.enum(["admin", "fotografer"])
});
