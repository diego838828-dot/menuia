export const formatBRL = (cents: number) => (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "12,50" | "12.50" | "1.234,56" → 1250. Retorna null se vazio e NaN-safe. */
export function parsePriceToCents(input: string): number | null | "invalid" {
  const t = input.trim().replace(/[R$\s]/g, "");
  if (!t) return null;
  const normalized = t.includes(",") ? t.replace(/\./g, "").replace(",", ".") : t;
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return "invalid";
  return Math.round(n * 100);
}
