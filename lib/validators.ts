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
