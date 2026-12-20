import { beforeAll, describe, expect, it, vi } from "vitest";
import { aiInputSchema, aiOutputSchema } from "@/lib/validation/schemas";

let reply = "";
vi.mock("openai", () => ({
  default: class { chat = { completions: { create: async () => ({ choices: [{ message: { content: reply } }] }) } }; },
}));

let generateMenu: typeof import("@/services/ai").generateMenu;
beforeAll(async () => {
  process.env.OPENAI_API_KEY = "x"; process.env.OPENAI_MODEL = "m";
  generateMenu = (await import("@/services/ai")).generateMenu;
});

const input = aiInputSchema.parse({
  restaurantName: "Cantina", establishmentType: "Pizzaria", cuisineType: "Italiana", style: "Familiar",
  dishes: [{ name: "Margherita", ingredients: "tomate, mussarela", priceCents: 4500 }, { name: "Calabresa" }],
});

describe("generateMenu", () => {
  it("preço informado prevalece e preço da IA vira sugestão", async () => {
    reply = JSON.stringify({ tagline: "Sabor de verdade", intro: "Bem-vindo", categories: [{ name: "Pizzas", products: [
      { name: "Margherita", description: "Clássica", priceCents: 9999, priceIsSuggestion: true },
      { name: "Calabresa", description: "Com cebola", priceCents: 4200, priceIsSuggestion: false },
    ] }] });
    const out = await generateMenu(input);
    const [m, c] = out.categories[0].products;
    expect(m.priceCents).toBe(4500); expect(m.priceIsSuggestion).toBe(false);
    expect(c.priceCents).toBe(4200); expect(c.priceIsSuggestion).toBe(true);
  });
  it("sanitiza HTML devolvido pela IA", async () => {
    reply = JSON.stringify({ tagline: "<script>x</script>Oi", intro: "ok", categories: [{ name: "A", products: [{ name: "P<b>1</b>", description: "d", priceCents: null, priceIsSuggestion: false }] }] });
    const out = await generateMenu(input);
    expect(out.tagline).toBe("Oi"); expect(out.categories[0].products[0].name).toBe("P1");
  });
  it("rejeita JSON inválido e formato fora do esquema", async () => {
    reply = "isto não é json";
    await expect(generateMenu(input)).rejects.toThrow();
    reply = JSON.stringify({ tagline: "x", intro: "y", categories: [] });
    await expect(generateMenu(input)).rejects.toThrow();
  });
});

describe("schemas", () => {
  it("exige ao menos um prato", () => {
    expect(aiInputSchema.safeParse({ restaurantName: "A1", establishmentType: "bar", cuisineType: "br", style: "ok", dishes: [] }).success).toBe(false);
  });
  it("não aceita preço negativo na saída", () => {
    expect(aiOutputSchema.safeParse({ tagline: "", intro: "", categories: [{ name: "a", products: [{ name: "b", description: "", priceCents: -1, priceIsSuggestion: false }] }] }).success).toBe(false);
  });
});
