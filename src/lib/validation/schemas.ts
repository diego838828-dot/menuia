import { z } from "zod";

export const slugSchema = z.string().trim().toLowerCase()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use letras minúsculas, números e hífens")
  .min(3, "Mínimo de 3 caracteres").max(60);

export const loginSchema = z.object({
  email: z.string().trim().email("E-mail inválido"),
  password: z.string().min(8, "Mínimo de 8 caracteres"),
});

export const signupSchema = loginSchema.extend({
  fullName: z.string().trim().min(2, "Informe seu nome").max(100),
});

export const resetSchema = z.object({ email: z.string().trim().email("E-mail inválido") });

export const restaurantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: slugSchema,
  establishmentType: z.string().trim().max(60).optional().or(z.literal("")),
  cuisineType: z.string().trim().max(60).optional().or(z.literal("")),
  description: z.string().trim().max(600).optional().or(z.literal("")),
  whatsapp: z.string().trim().regex(/^[0-9]{10,15}$/, "Somente números com DDI e DDD, ex.: 5511999998888").optional().or(z.literal("")),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#84cc16"),
});

export const menuSchema = z.object({
  restaurantId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(400).optional().or(z.literal("")),
});

export const categorySchema = z.object({
  menuId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});

export const productSchema = z.object({
  menuId: z.string().uuid(),
  categoryId: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  priceCents: z.number().int().min(0).nullable(),
  isAvailable: z.boolean().default(true),
});

/** Entrada do gerador de IA */
export const aiInputSchema = z.object({
  restaurantId: z.string().uuid().optional(),
  restaurantName: z.string().trim().min(2).max(120),
  establishmentType: z.string().trim().min(2).max(60),
  cuisineType: z.string().trim().min(2).max(60),
  style: z.string().trim().min(2).max(80),
  dishes: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    ingredients: z.string().trim().max(400).optional().or(z.literal("")),
    priceCents: z.number().int().min(0).nullable().optional(),
  })).min(1, "Informe ao menos um prato").max(40),
});

/** Saída da IA: validada no servidor antes de qualquer uso */
export const aiOutputSchema = z.object({
  tagline: z.string().max(160),
  intro: z.string().max(500),
  categories: z.array(z.object({
    name: z.string().min(1).max(80),
    products: z.array(z.object({
      name: z.string().min(1).max(120),
      description: z.string().max(500),
      priceCents: z.number().int().min(0).nullable(),
      priceIsSuggestion: z.boolean(),
    })).min(1),
  })).min(1).max(15),
});

export type AiInput = z.infer<typeof aiInputSchema>;
export type AiOutput = z.infer<typeof aiOutputSchema>;
