import DOMPurify from "isomorphic-dompurify";

/** Remove qualquer HTML/script de texto vindo de usuário ou da IA. */
export function cleanText(input: string): string {
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] }).trim();
}
