import { describe, expect, it } from "vitest";
import { parsePriceToCents, formatBRL } from "@/lib/money";
import { safeNext } from "@/lib/safe-redirect";
import { readableOn } from "@/lib/color";
import { cleanText } from "@/lib/sanitize";

describe("parsePriceToCents", () => {
  it("aceita formatos brasileiros e ponto decimal", () => {
    expect(parsePriceToCents("25,90")).toBe(2590);
    expect(parsePriceToCents("1.234,56")).toBe(123456);
    expect(parsePriceToCents("R$ 12")).toBe(1200);
    expect(parsePriceToCents("12.5")).toBe(1250);
  });
  it("vazio vira null e inválido é rejeitado", () => {
    expect(parsePriceToCents("  ")).toBeNull();
    expect(parsePriceToCents("abc")).toBe("invalid");
    expect(parsePriceToCents("-5")).toBe("invalid");
    expect(parsePriceToCents("999999")).toBe("invalid");
  });
  it("formata em reais", () => { expect(formatBRL(2590)).toContain("25,90"); });
});

describe("safeNext", () => {
  it("bloqueia open redirect", () => {
    expect(safeNext("https://evil.com")).toBe("/dashboard");
    expect(safeNext("//evil.com")).toBe("/dashboard");
    expect(safeNext("/\\evil.com")).toBe("/dashboard");
    expect(safeNext(null)).toBe("/dashboard");
  });
  it("aceita caminhos internos", () => { expect(safeNext("/dashboard/cardapios")).toBe("/dashboard/cardapios"); });
});

describe("readableOn", () => {
  it("escolhe contraste legível", () => {
    expect(readableOn("#ffffff")).toBe("#12170d");
    expect(readableOn("#84cc16")).toBe("#12170d");
    expect(readableOn("#111111")).toBe("#ffffff");
  });
});

describe("isOwnImageUrl", () => {
  it("aceita só imagens da pasta do próprio usuário", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://x.supabase.co";
    const { vi } = await import("vitest");
    vi.resetModules();
    const { isOwnImageUrl } = await import("@/lib/storage");
    const base = "https://x.supabase.co/storage/v1/object/public/menu-images";
    expect(isOwnImageUrl(null, "u1")).toBe(true);
    expect(isOwnImageUrl(`${base}/u1/a.png`, "u1")).toBe(true);
    expect(isOwnImageUrl(`${base}/u2/a.png`, "u1")).toBe(false);
    expect(isOwnImageUrl("https://evil.com/a.png", "u1")).toBe(false);
  });
});

describe("cleanText", () => {
  it("remove HTML e scripts", () => {
    expect(cleanText("<script>alert(1)</script>Pizza <b>Margherita</b>")).toBe("Pizza Margherita");
    expect(cleanText('<img src=x onerror="alert(1)">Oi')).toBe("Oi");
  });
});
